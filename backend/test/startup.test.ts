import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import type { Pool } from "pg";
import { startServer } from "../src/bootstrap.js";

const secret = "test-secret-change-this-to-at-least-32-chars";

test("startup checks PostgreSQL before listening and serves requests", async (t) => {
  let queried = false;
  const events: string[] = [];
  t.mock.method(process.stdout, "write", (chunk: string) => {
    if (typeof chunk === "string" && chunk.startsWith("{"))
      events.push(JSON.parse(chunk).message);
    return true;
  });
  const pool = {
    query: async () => {
      queried = true;
      return { rows: [] };
    },
  } as unknown as Pool;
  const app = express();
  app.get("/livez", (_req, res) => res.sendStatus(200));
  const server = await startServer(app, pool, 0);
  try {
    assert.equal(queried, true);
    assert.deepEqual(events.slice(-2), ["startup_check", "server_started"]);
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    assert.equal(
      (await fetch(`http://127.0.0.1:${address.port}/livez`)).status,
      200,
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

function start(overrides: Record<string, string>) {
  const child = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
    env: {
      ...process.env,
      JWT_SECRET: secret,
      NEW_RELIC_LICENSE_KEY: "",
      OBSERVABILITY_LOGGING_FORMAT: "json",
      ...overrides,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk: Buffer) => {
    output += chunk;
  });
  child.stderr.on("data", (chunk: Buffer) => {
    output += chunk;
  });
  return { child, output: () => output };
}

test("invalid environment fails before opening HTTP", async () => {
  const run = start({ JWT_SECRET: "short" });
  const [code] = await once(run.child, "exit");
  assert.equal(code, 1);
  assert.match(run.output(), /"dependency":"environment"/);
  assert.doesNotMatch(run.output(), /server_started/);
});

test("missing NODE_ENV, unsafe secrets or long JWT expiry fail before opening HTTP", async () => {
  const cases: Record<string, string>[] = [
    { NODE_ENV: "" },
    { JWT_EXPIRES_IN: "100y" },
    { JWT_EXPIRES_IN: "13h" },
    { JWT_SECRET: "replace-with-at-least-32-random-characters" },
    { NODE_ENV: "production", DATABASE_URL: "" },
  ];
  for (const overrides of cases) {
    const run = start(overrides);
    const [code] = await once(run.child, "exit");
    assert.equal(code, 1);
    assert.doesNotMatch(run.output(), /server_started/);
  }
});

test("unavailable PostgreSQL fails fast without server_started", async () => {
  const run = start({
    DATABASE_URL: "postgres://unused:unused@127.0.0.1:1/unused",
    DATABASE_CONNECTION_TIMEOUT_MS: "200",
  });
  const [code] = await once(run.child, "exit");
  assert.equal(code, 1);
  assert.match(run.output(), /"dependency":"postgresql".*"status":"failed"/);
  assert.doesNotMatch(run.output(), /server_started/);
});

test(
  "server_started follows successful checks and listener",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const reservation = createServer().listen(0);
    await once(reservation, "listening");
    const address = reservation.address();
    assert.ok(address && typeof address !== "string");
    await new Promise<void>((resolve) => reservation.close(() => resolve()));
    const run = start({
      DATABASE_URL: process.env.TEST_DATABASE_URL!,
      PORT: String(address.port),
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(run.output())), 5000);
        run.child.stdout.on("data", () => {
          if (run.output().includes("server_started")) {
            clearTimeout(timer);
            resolve();
          }
        });
        run.child.once("exit", () => {
          clearTimeout(timer);
          reject(new Error(run.output()));
        });
      });
      const events = run
        .output()
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line));
      assert.ok(
        events.findIndex(
          (entry) =>
            entry.message === "startup_check" &&
            entry.dependency === "postgresql" &&
            entry.status === "ok",
        ) < events.findIndex((entry) => entry.message === "server_started"),
      );
      assert.equal(
        (await fetch(`http://127.0.0.1:${address.port}/readyz`)).status,
        200,
      );
    } finally {
      run.child.kill("SIGTERM");
      await once(run.child, "exit");
    }
  },
);
