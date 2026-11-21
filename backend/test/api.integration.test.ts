import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import jwt from "jsonwebtoken";
import pg from "pg";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";
import { createUser } from "../src/modules/users/users.service.js";
import { decodeCursor } from "../src/modules/products/product-cursor.js";
import { SESSION_COOKIE } from "../src/modules/auth/session-cookie.js";
import { JWT_CLAIMS } from "../src/modules/auth/auth.service.js";

const databaseUrl = process.env.TEST_DATABASE_URL;

function sessionCookie(response: Response) {
  const cookie = response.headers.get("set-cookie")?.split(";")[0];
  if (!cookie?.startsWith(`${SESSION_COOKIE}=`))
    throw new Error("cookie de sesión ausente");
  return cookie;
}

function sessionToken(cookie: string) {
  return decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1));
}

test(
  "API auth, RBAC, role update, product CRUD and cursor pagination",
  { skip: !databaseUrl },
  async () => {
    const pool = new pg.Pool({ connectionString: databaseUrl });
    const migrationPath = join(
      fileURLToPath(new URL(".", import.meta.url)),
      "..",
      "migrations",
      "001_init.sql",
    );
    await pool.query(await readFile(migrationPath, "utf8"));
    await pool.query(
      await readFile(
        join(
          fileURLToPath(new URL(".", import.meta.url)),
          "..",
          "migrations",
          "002_client_role.sql",
        ),
        "utf8",
      ),
    );
    await pool.query(
      await readFile(
        join(
          fileURLToPath(new URL(".", import.meta.url)),
          "..",
          "migrations",
          "003_idempotency.sql",
        ),
        "utf8",
      ),
    );
    await pool.query(
      await readFile(
        join(
          fileURLToPath(new URL(".", import.meta.url)),
          "..",
          "migrations",
          "004_auth_sessions.sql",
        ),
        "utf8",
      ),
    );
    await pool.query("TRUNCATE products, users, revoked_tokens CASCADE");
    const server = createServer(createApp(pool));
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}`;
    const request = (path: string, token?: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (init.body && !headers.has("content-type"))
        headers.set("content-type", "application/json");
      if (
        init.method &&
        ["POST", "PATCH", "DELETE"].includes(init.method) &&
        !headers.has("idempotency-key")
      )
        headers.set("idempotency-key", randomUUID());
      if (token?.startsWith(`${SESSION_COOKIE}=`)) headers.set("cookie", token);
      else if (token) headers.set("authorization", `Bearer ${token}`);
      return fetch(`${base}${path}`, { ...init, headers });
    };

    try {
      const admin = await createUser(pool, {
        name: "Admin",
        email: "admin@example.com",
        password: "Long-test-password1",
        role: "admin",
      });
      const login = await request("/api/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: "admin@example.com",
          password: "wrong-password",
        }),
      });
      assert.equal(login.status, 401);
      const adminLogin = await request("/api/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: "admin@example.com",
          password: "Long-test-password1",
        }),
      });
      assert.equal(adminLogin.status, 200);
      const adminCookie = sessionCookie(adminLogin);
      assert.match(adminLogin.headers.get("set-cookie") ?? "", /; HttpOnly/i);
      assert.match(adminLogin.headers.get("set-cookie") ?? "", /; Secure/i);
      const adminSession = (await adminLogin.json()) as {
        email: string;
        role: string;
      };
      const adminToken = sessionToken(adminCookie);
      assert.equal(adminSession.email, admin.email);
      assert.equal(adminSession.role, "admin");
      const restoredSession = await request("/api/auth/session", adminCookie);
      assert.deepEqual(await restoredSession.json(), {
        email: admin.email,
        role: "admin",
      });
      const adminClaims = jwt.verify(adminToken, config.JWT_SECRET);
      assert.ok(typeof adminClaims !== "string");
      assert.equal(adminClaims.role, "admin");
      const unauthorizedUsers = await request("/api/users");
      assert.equal(unauthorizedUsers.status, 401);
      const expiredToken = jwt.sign({ email: admin.email }, config.JWT_SECRET, {
        ...JWT_CLAIMS,
        subject: admin.email,
        expiresIn: -1,
      });
      assert.equal((await request("/api/products", expiredToken)).status, 401);
      const noRoleToken = jwt.sign({ email: admin.email }, config.JWT_SECRET, {
        ...JWT_CLAIMS,
        subject: admin.email,
      });
      const foreignAudienceToken = jwt.sign(
        { email: admin.email, role: "admin" },
        config.JWT_SECRET,
        { subject: admin.email },
      );
      assert.equal(
        (await request("/api/users", foreignAudienceToken)).status,
        401,
      );
      assert.equal((await request("/api/users", noRoleToken)).status, 401);
      const unknownToken = jwt.sign(
        { email: "missing@example.com", role: "admin" },
        config.JWT_SECRET,
        { ...JWT_CLAIMS, subject: "missing@example.com" },
      );
      assert.equal((await request("/api/products", unknownToken)).status, 401);
      const created = await request("/api/users", adminToken, {
        method: "POST",
        body: JSON.stringify({
          name: "Colab",
          email: "colab@example.com",
          password: "Long-test-password1",
          role: "collaborator",
        }),
      });
      assert.equal(created.status, 201);
      const user = (await created.json()) as { id: string; role: string };
      assert.equal(user.role, "collaborator");
      assert.equal("password" in user, false);
      assert.equal("salt" in user, false);
      const userListResponse = await request("/api/users", adminToken);
      assert.equal(userListResponse.status, 200);
      const userList = (await userListResponse.json()) as Array<
        Record<string, unknown>
      >;
      assert.ok(userList.some((listed) => listed.id === user.id));
      for (const listed of userList) {
        assert.equal("password" in listed, false);
        assert.equal("salt" in listed, false);
        assert.equal("hash" in listed, false);
      }
      const collaboratorLogin = await request("/api/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: "colab@example.com",
          password: "Long-test-password1",
        }),
      });
      const collaboratorToken = sessionToken(sessionCookie(collaboratorLogin));
      assert.equal(
        (await request("/api/users", collaboratorToken)).status,
        403,
      );
      assert.equal(
        (
          await request("/api/users", collaboratorToken, {
            method: "POST",
            body: JSON.stringify({
              name: "Otro",
              email: "otro@example.com",
              password: "Long-test-password1",
              role: "collaborator",
            }),
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await request(`/api/users/${user.id}/role`, collaboratorToken, {
            method: "PATCH",
            body: JSON.stringify({ role: "admin" }),
          })
        ).status,
        403,
      );

      const registration = await request("/api/auth/register", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: "client@example.com",
          password: "StrongPassword12!",
        }),
      });
      assert.equal(registration.status, 201);
      const clientCookie = sessionCookie(registration);
      const clientSession = (await registration.json()) as {
        email: string;
        role: string;
      };
      assert.equal(clientSession.role, "client");
      const clientToken = sessionToken(clientCookie);
      const clientClaims = jwt.verify(clientToken, config.JWT_SECRET);
      assert.ok(typeof clientClaims !== "string");
      assert.equal(clientClaims.role, "client");
      assert.equal((await request("/api/products", clientCookie)).status, 403);
      assert.equal((await request("/api/users", clientCookie)).status, 403);
      assert.equal(
        (
          await request("/api/auth/register", undefined, {
            method: "POST",
            body: JSON.stringify({
              email: "spoof@example.com",
              password: "StrongPassword12!",
              role: "admin",
            }),
          })
        ).status,
        400,
      );

      // Keep this broad scenario below the 20 requests per five-second production limit.
      await new Promise((resolve) => setTimeout(resolve, 5_100));

      const products = await Promise.all(
        [1, 2].map((n) =>
          request("/api/products", collaboratorToken, {
            method: "POST",
            body: JSON.stringify({
              name: `Producto ${n}`,
              description: "Test",
              price: n,
              quantity: 3,
              sku: n,
            }),
          }),
        ),
      );
      assert.deepEqual(
        products.map((response) => response.status),
        [201, 201],
      );
      assert.equal(
        (
          await request("/api/products", collaboratorToken, {
            method: "POST",
            body: JSON.stringify({
              name: "",
              description: "x",
              price: -1,
              quantity: -1,
              sku: 1,
            }),
          })
        ).status,
        400,
      );
      const firstPage = await request(
        "/api/products?quantity=3&limit=1",
        collaboratorToken,
      );
      const page = (await firstPage.json()) as {
        items: Array<{ id: string }>;
        nextCursor: string;
      };
      assert.equal(page.items.length, 1);
      assert.ok(page.nextCursor);
      const { rows: timestampRows } = await pool.query<{ precise: string }>(
        `SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS precise FROM products WHERE id = $1`,
        [page.items[0]!.id],
      );
      assert.equal(
        decodeCursor(page.nextCursor, 3).createdAt,
        timestampRows[0]!.precise,
      );
      const secondPage = await request(
        `/api/products?quantity=3&limit=1&cursor=${encodeURIComponent(page.nextCursor)}`,
        collaboratorToken,
      );
      const next = (await secondPage.json()) as {
        items: Array<{ id: string }>;
        nextCursor: string | null;
      };
      assert.equal(next.items.length, 1);
      assert.notEqual(next.items[0]?.id, page.items[0]?.id);
      const incompatible = await request(
        `/api/products?quantity=4&cursor=${encodeURIComponent(page.nextCursor)}`,
        collaboratorToken,
      );
      assert.equal(incompatible.status, 400);

      const product = (await products[0]!.json()) as { id: string };
      assert.equal(
        (
          await request(`/api/products/${product.id}`, collaboratorToken, {
            method: "PATCH",
            body: JSON.stringify({ quantity: -1 }),
          })
        ).status,
        400,
      );
      assert.equal(
        (
          (await (
            await request(`/api/products/${product.id}`, collaboratorToken)
          ).json()) as { quantity: number }
        ).quantity,
        3,
      );
      assert.equal(
        (
          await request(`/api/products/${product.id}`, collaboratorToken, {
            method: "PATCH",
            body: JSON.stringify({ description: "Actualizado" }),
          })
        ).status,
        200,
      );
      assert.equal(
        (await request("/api/products/not-a-uuid", collaboratorToken)).status,
        400,
      );
      assert.equal(
        (
          await request(`/api/products/${product.id}`, collaboratorToken, {
            method: "DELETE",
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await request(`/api/products/${product.id}`, adminToken, {
            method: "DELETE",
          })
        ).status,
        204,
      );
      assert.equal(
        (
          await request(`/api/users/${admin.id}/role`, adminToken, {
            method: "PATCH",
            body: JSON.stringify({ role: "collaborator" }),
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await request(`/api/users/${user.id}/role`, adminToken, {
            method: "PATCH",
            body: JSON.stringify({ role: "admin" }),
          })
        ).status,
        200,
      );
      assert.equal(
        (await request("/api/users", collaboratorToken)).status,
        200,
      );
      const promotedLogin = await request("/api/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: "colab@example.com",
          password: "Long-test-password1",
        }),
      });
      const promotedToken = sessionToken(sessionCookie(promotedLogin));
      assert.equal((await request("/api/users", promotedToken)).status, 200);
      assert.equal((await request("/api/products", undefined)).status, 401);
      assert.equal((await request("/healthz")).status, 200);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      await pool.query("TRUNCATE products, users, revoked_tokens CASCADE");
      await pool.end();
    }
  },
);

test(
  "JWT sessions are revocable, current roles and active state govern access",
  { skip: !databaseUrl },
  async () => {
    const pool = new pg.Pool({ connectionString: databaseUrl });
    const migrations = join(
      fileURLToPath(new URL(".", import.meta.url)),
      "..",
      "migrations",
    );
    for (const name of [
      "001_init.sql",
      "002_client_role.sql",
      "003_idempotency.sql",
      "004_auth_sessions.sql",
    ]) {
      await pool.query(await readFile(join(migrations, name), "utf8"));
    }
    await pool.query("TRUNCATE products, users, revoked_tokens CASCADE");
    const server = createServer(createApp(pool));
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}`;
    const request = (path: string, token?: string, init: RequestInit = {}) =>
      fetch(`${base}${path}`, {
        ...init,
        headers: {
          ...(init.body ? { "content-type": "application/json" } : {}),
          ...(init.method === "PATCH"
            ? { "idempotency-key": randomUUID() }
            : {}),
          ...(token?.startsWith(`${SESSION_COOKIE}=`)
            ? { cookie: token }
            : token
              ? { authorization: `Bearer ${token}` }
              : {}),
          ...init.headers,
        },
      });

    try {
      await createUser(pool, {
        name: "Admin",
        email: "session-admin@example.com",
        password: "Long-test-password1",
        role: "admin",
      });
      const worker = await createUser(pool, {
        name: "Worker",
        email: "session-worker@example.com",
        password: "Long-test-password1",
        role: "collaborator",
      });
      const login = await request("/api/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: "session-admin@example.com",
          password: "Long-test-password1",
        }),
      });
      const adminCookie = sessionCookie(login);
      const adminToken = sessionToken(adminCookie);
      const workerLogin = await request("/api/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({
          email: "session-worker@example.com",
          password: "Long-test-password1",
        }),
      });
      const workerToken = sessionToken(sessionCookie(workerLogin));

      assert.equal((await request("/api/users", workerToken)).status, 403);
      assert.equal(
        (
          await request(`/api/users/${worker.id}/role`, adminToken, {
            method: "PATCH",
            body: JSON.stringify({ role: "admin" }),
          })
        ).status,
        200,
      );
      assert.equal((await request("/api/users", workerToken)).status, 200);
      assert.equal(
        (
          await request(`/api/users/${worker.id}/role`, adminToken, {
            method: "PATCH",
            body: JSON.stringify({ role: "collaborator" }),
          })
        ).status,
        200,
      );
      assert.equal((await request("/api/users", workerToken)).status, 403);

      const logouts = await Promise.all([
        request("/api/auth/logout", adminCookie, { method: "POST" }),
        request("/api/auth/logout", adminCookie, { method: "POST" }),
      ]);
      assert.deepEqual(
        logouts.map((response) => response.status),
        [204, 204],
      );
      assert.equal((await request("/api/users", adminToken)).status, 401);
      const revoked = await pool.query<{ expires_at: Date }>(
        "SELECT expires_at FROM revoked_tokens WHERE jti = $1",
        [(jwt.decode(adminToken) as jwt.JwtPayload).jti],
      );
      assert.equal(revoked.rows.length, 1);
      assert.ok(revoked.rows[0]!.expires_at > new Date());

      await pool.query("UPDATE users SET is_active = false WHERE id = $1", [
        worker.id,
      ]);
      assert.equal((await request("/api/products", workerToken)).status, 401);
      assert.equal(
        (
          await request("/api/auth/login", undefined, {
            method: "POST",
            body: JSON.stringify({
              email: "session-worker@example.com",
              password: "Long-test-password1",
            }),
          })
        ).status,
        401,
      );

      const noExpiryToken = jwt.sign(
        { email: "session-worker@example.com", role: "admin" },
        config.JWT_SECRET,
        {
          ...JWT_CLAIMS,
          subject: "session-worker@example.com",
          jwtid: randomUUID(),
        },
      );
      assert.equal((await request("/api/users", noExpiryToken)).status, 401);

      const expiredToken = jwt.sign(
        { email: "session-worker@example.com", role: "admin" },
        config.JWT_SECRET,
        {
          ...JWT_CLAIMS,
          subject: "session-worker@example.com",
          jwtid: randomUUID(),
          expiresIn: -1,
        },
      );
      assert.equal((await request("/api/users", expiredToken)).status, 401);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      await pool.query("TRUNCATE products, users, revoked_tokens CASCADE");
      await pool.end();
    }
  },
);

test(
  "authenticated mutations replay one committed result per key",
  { skip: !databaseUrl },
  async () => {
    const pool = new pg.Pool({ connectionString: databaseUrl });
    const migrations = join(
      fileURLToPath(new URL(".", import.meta.url)),
      "..",
      "migrations",
    );
    for (const name of [
      "001_init.sql",
      "002_client_role.sql",
      "003_idempotency.sql",
      "004_auth_sessions.sql",
    ]) {
      await pool.query(await readFile(join(migrations, name), "utf8"));
    }
    await pool.query("TRUNCATE products, users CASCADE");
    const server = createServer(createApp(pool));
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}`;

    try {
      await createUser(pool, {
        name: "Admin",
        email: "admin-idem@example.com",
        password: "Long-test-password1",
        role: "admin",
      });
      const login = await fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "admin-idem@example.com",
          password: "Long-test-password1",
        }),
      });
      const cookie = sessionCookie(login);
      const request = (
        method: string,
        path: string,
        key: string | null,
        body?: unknown,
      ) =>
        fetch(`${base}${path}`, {
          method,
          headers: {
            cookie,
            ...(key ? { "idempotency-key": key } : {}),
            ...(body ? { "content-type": "application/json" } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });

      const productBody = {
        name: "Único",
        description: "Prueba",
        price: 5,
        quantity: 1,
        sku: 990,
      };
      const createKey = randomUUID();
      const [first, duplicate] = await Promise.all([
        request("POST", "/api/products", createKey, productBody),
        request("POST", "/api/products", createKey, productBody),
      ]);
      assert.deepEqual([first.status, duplicate.status], [201, 201]);
      const firstProduct = (await first.json()) as { id: string };
      assert.deepEqual(await duplicate.json(), firstProduct);
      assert.equal(
        (await pool.query("SELECT COUNT(*) FROM products WHERE sku = 990"))
          .rows[0].count,
        "1",
      );
      assert.equal(
        (
          await request("POST", "/api/products", createKey, {
            ...productBody,
            sku: 991,
          })
        ).status,
        409,
      );
      assert.equal(
        (await request("POST", "/api/products", null, productBody)).status,
        400,
      );

      const patchKey = randomUUID();
      const patched = await request(
        "PATCH",
        `/api/products/${firstProduct.id}`,
        patchKey,
        { quantity: 2 },
      );
      const patchReplay = await request(
        "PATCH",
        `/api/products/${firstProduct.id}`,
        patchKey,
        { quantity: 2 },
      );
      assert.equal(patched.status, 200);
      assert.deepEqual(await patchReplay.json(), await patched.json());

      const deleteKey = randomUUID();
      assert.equal(
        (await request("DELETE", `/api/products/${firstProduct.id}`, deleteKey))
          .status,
        204,
      );
      assert.equal(
        (await request("DELETE", `/api/products/${firstProduct.id}`, deleteKey))
          .status,
        204,
      );

      const userKey = randomUUID();
      const userBody = {
        name: "Colaborador",
        email: "idem-user@example.com",
        password: "Long-test-password1",
        role: "collaborator",
      };
      const created = await request("POST", "/api/users", userKey, userBody);
      const createdAgain = await request(
        "POST",
        "/api/users",
        userKey,
        userBody,
      );
      assert.equal(created.status, 201);
      const newUser = (await created.json()) as { id: string };
      assert.deepEqual(await createdAgain.json(), newUser);
      assert.equal(
        (
          await pool.query(
            "SELECT COUNT(*) FROM users WHERE email = 'idem-user@example.com'",
          )
        ).rows[0].count,
        "1",
      );

      const roleKey = randomUUID();
      const rolePath = `/api/users/${newUser.id}/role`;
      const roleChanged = await request("PATCH", rolePath, roleKey, {
        role: "client",
      });
      const roleReplay = await request("PATCH", rolePath, roleKey, {
        role: "client",
      });
      assert.equal(roleChanged.status, 200);
      assert.deepEqual(await roleReplay.json(), await roleChanged.json());
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      await pool.query("TRUNCATE products, users CASCADE");
      await pool.end();
    }
  },
);
