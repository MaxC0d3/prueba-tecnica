import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import type { Pool } from "pg";
import { createApp } from "../src/app.js";

const pool = { query: async () => ({ rows: [] }) } as unknown as Pool;

async function withApp(run: (base: string) => Promise<void>, database = pool) {
  const server = createServer(createApp(database));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("global limit blocks the 21st request in five seconds", async () => {
  await withApp(async (base) => {
    const allowed = await Promise.all(
      Array.from({ length: 20 }, () => fetch(`${base}/healthz`)),
    );
    assert.ok(allowed.every((response) => response.status === 200));
    const blocked = await fetch(`${base}/healthz`);
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.has("retry-after"));
    const body = await blocked.json();
    assert.match(body.requestId, /^[0-9a-f-]{36}$/);
    assert.equal(blocked.headers.get("x-request-id"), body.requestId);
  });
});

test("request IDs are server generated and present in error responses", async () => {
  await withApp(async (base) => {
    const response = await fetch(`${base}/missing?token=secret`, {
      headers: { "x-request-id": "client-supplied" },
    });
    assert.equal(response.status, 404);
    const body = await response.json();
    assert.match(body.requestId, /^[0-9a-f-]{36}$/);
    assert.notEqual(body.requestId, "client-supplied");
    assert.equal(response.headers.get("x-request-id"), body.requestId);
  });
});

test("health failure carries a request ID", async () => {
  const unavailable = { query: async () => { throw new Error("database unavailable"); } } as unknown as Pool;
  await withApp(async (base) => {
    const response = await fetch(`${base}/healthz`);
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.requestId, response.headers.get("x-request-id"));
  }, unavailable);
});

test("registration limit blocks the sixth request from one IP", async () => {
  await withApp(async (base) => {
    const register = () =>
      fetch(`${base}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
    for (let attempt = 0; attempt < 5; attempt++)
      assert.equal((await register()).status, 400);
    assert.equal((await register()).status, 429);
  });
});

test("login limit groups email case and whitespace", async () => {
  await withApp(async (base) => {
    const login = (email: string) =>
      fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal((await login(" Tester@Example.com ")).status, 400);
    }
    assert.equal((await login("tester@example.com")).status, 429);
    assert.equal((await login("other@example.com")).status, 400);
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal((await login("not-an-email")).status, 400);
    }
    assert.equal((await login("another-invalid-email")).status, 429);
  });
});
