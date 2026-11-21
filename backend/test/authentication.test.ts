import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import jwt from "jsonwebtoken";
import type { Pool } from "pg";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";
import { JWT_CLAIMS } from "../src/modules/auth/auth.service.js";

test("database errors during authorization do not grant access", async () => {
  const pool = {
    query: async () => {
      throw new Error("database unavailable");
    },
  } as unknown as Pool;
  const server = createServer(createApp(pool));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const token = jwt.sign(
    { email: "admin@example.com", role: "admin" },
    config.JWT_SECRET,
    {
      ...JWT_CLAIMS,
      subject: "admin@example.com",
      jwtid: "d7b4538b-e9b3-4f9d-8c71-7f852e37e25a",
      expiresIn: "1h",
    },
  );

  try {
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/products`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    assert.equal(response.status, 500);
    assert.deepEqual(Object.keys(await response.json()).sort(), [
      "error",
      "requestId",
    ]);
    const logout = await fetch(
      `http://127.0.0.1:${address.port}/api/auth/logout`,
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
      },
    );
    assert.equal(logout.status, 500);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
