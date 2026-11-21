import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import type { Pool } from "pg";
import { createApp } from "../src/app.js";

test("OpenAPI y Swagger UI sirven el mismo contrato", async () => {
  const server = createServer(createApp({} as Pool));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}`;
    const contract = await fetch(`${base}/openapi.json`);
    assert.equal(contract.status, 200);
    const spec = (await contract.json()) as {
      paths: Record<string, Record<string, unknown>>;
    };
    assert.ok(spec.paths["/api/products/{id}"]?.delete);
    assert.ok(spec.paths["/api/users/{id}/role"]?.patch);

    const ui = await fetch(`${base}/api/docs/`);
    assert.equal(ui.status, 200);
    assert.match(await ui.text(), /Swagger UI/);
    const initializer = await fetch(`${base}/api/docs/swagger-ui-init.js`);
    assert.equal(initializer.status, 200);
    assert.match(await initializer.text(), /\/openapi\.json/);
  } finally {
    server.close();
  }
});
