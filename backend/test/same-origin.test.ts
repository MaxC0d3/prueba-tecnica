import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import test from "node:test";
import type { Pool } from "pg";
import { createApp } from "../src/app.js";

const pool = { query: async () => ({ rows: [] }) } as unknown as Pool;

function post(port: number, headers: Record<string, string>) {
  return new Promise<number>((resolve, reject) => {
    const req = request(
      { port, method: "POST", path: "/api/auth/logout", headers },
      (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      },
    );
    req.on("error", reject);
    req.end();
  });
}

test("state-changing requests from other sites are rejected", async () => {
  const server = createServer(createApp(pool));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const { port } = address;
  const host = `127.0.0.1:${port}`;
  try {
    assert.equal(await post(port, { host }), 204);
    assert.equal(
      await post(port, {
        host,
        origin: `http://${host}`,
        "sec-fetch-site": "same-origin",
      }),
      204,
    );
    assert.equal(
      await post(port, {
        host,
        origin: "http://localhost:5173",
        "sec-fetch-site": "same-origin",
      }),
      204,
    );
    assert.equal(
      await post(port, {
        host,
        origin: "https://evil.example",
        "sec-fetch-site": "cross-site",
      }),
      403,
    );
    assert.equal(
      await post(port, { host, "sec-fetch-site": "cross-site" }),
      403,
    );
    assert.equal(
      await post(port, { host, "sec-fetch-site": "same-site" }),
      403,
    );
    assert.equal(
      await post(port, { host, origin: "https://evil.example" }),
      403,
    );
    assert.equal(await post(port, { host, origin: "null" }), 403);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
