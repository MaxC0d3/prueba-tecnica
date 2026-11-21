import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeCursor,
  encodeCursor,
} from "../src/modules/products/product-cursor.js";
import { registerSchema } from "../src/modules/auth/auth.schema.js";
import {
  createUserSchema,
  seedAdminSchema,
} from "../src/modules/users/users.schema.js";
import {
  createProductSchema,
  productListQuerySchema,
  updateProductSchema,
} from "../src/modules/products/products.schema.js";

test("registration requires a strong password and rejects role injection", () => {
  const valid = {
    email: " CLIENT@Example.com ",
    password: "StrongPassword12!",
  };
  assert.deepEqual(registerSchema.parse(valid), {
    email: "client@example.com",
    password: valid.password,
  });
  for (const password of [
    "short1A!",
    "onlylowercase12!",
    "NOLOWERCASE12!",
    "NoNumberHere!",
    "NoSymbol1234",
  ]) {
    assert.equal(
      registerSchema.safeParse({ ...valid, password }).success,
      false,
    );
  }
  assert.equal(
    registerSchema.safeParse({ ...valid, role: "admin" }).success,
    false,
  );
});

test("cursor retains ordering key and quantity filter", () => {
  const cursor = {
    createdAt: "2026-01-01T00:00:00.000Z",
    id: "ca60a0c2-86bc-4fd9-a21c-93c3cc7a5510",
    quantity: 3,
  };
  assert.deepEqual(decodeCursor(encodeCursor(cursor), 3), cursor);
  assert.throws(() => decodeCursor(encodeCursor(cursor), 4), /cursor inválido/);
  assert.throws(
    () => decodeCursor(encodeCursor({ ...cursor, createdAt: "not-a-date" }), 3),
    /cursor inválido/,
  );
});

test("product validation accepts image bytes and rejects other files", () => {
  const product = {
    name: "Mesa",
    description: "Madera",
    price: 12.5,
    quantity: 1,
    sku: 5,
    image: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]).toString("base64"),
  };
  assert.equal(createProductSchema.parse(product).name, "Mesa");
  assert.equal(
    createProductSchema.safeParse({ ...product, quantity: -1 }).success,
    false,
  );
  assert.equal(
    createProductSchema.safeParse({ ...product, price: Infinity }).success,
    false,
  );
  assert.equal(
    createProductSchema.safeParse({ ...product, image: "%%%not-base64%%%" })
      .success,
    false,
  );
  assert.equal(
    createProductSchema.safeParse({
      ...product,
      image: Buffer.from("%PDF-1.4").toString("base64"),
    }).success,
    false,
  );
  assert.equal(
    updateProductSchema.safeParse({
      image: Buffer.from("<svg/>").toString("base64"),
    }).success,
    false,
  );
  assert.equal(updateProductSchema.safeParse({}).success, false);
});

test("product list query validates and converts bounded integer strings", () => {
  assert.deepEqual(
    productListQuerySchema.parse({
      quantity: "0",
      limit: "20",
      cursor: "eyJpZCI6IjEifQ",
    }),
    {
      quantity: 0,
      limit: 20,
      cursor: "eyJpZCI6IjEifQ",
    },
  );
  assert.equal(
    productListQuerySchema.safeParse({ limit: ["20"] }).success,
    false,
  );
  assert.equal(
    productListQuerySchema.safeParse({ limit: "101" }).success,
    false,
  );
  assert.equal(
    productListQuerySchema.safeParse({ quantity: "-1" }).success,
    false,
  );
  assert.deepEqual(productListQuerySchema.parse({ page: "ignored" }), {});
});

test("admin-created and seeded users require the same strong password", () => {
  const base = { name: "Admin", email: "admin@example.com" };
  for (const schema of [
    createUserSchema.omit({ role: true }),
    seedAdminSchema,
  ]) {
    assert.equal(
      schema.safeParse({ ...base, password: "long-test-password" }).success,
      false,
    );
    assert.equal(
      schema.safeParse({ ...base, password: "Long-test-password1" }).success,
      true,
    );
  }
});
