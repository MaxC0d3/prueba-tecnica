import type { RequestHandler } from "express";
import type { Pool } from "pg";
import { parse } from "../../shared/validation.js";
import { respondIdempotently } from "../../middleware/idempotency.js";
import {
  createUserSchema,
  roleUpdateSchema,
  userIdSchema,
} from "./users.schema.js";
import { createUser, listUsers, setUserRole } from "./users.service.js";

export function listUsersHandler(pool: Pool): RequestHandler {
  return async (_req, res) => {
    res.status(200).json(await listUsers(pool));
  };
}

export function createUserHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const input = parse(createUserSchema, req.body);
    await respondIdempotently(pool, req, res, async (client) => ({
      status: 201,
      body: await createUser(client, input),
    }));
  };
}

export function updateUserRoleHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const id = parse(userIdSchema, req.params.id);
    const { role } = parse(roleUpdateSchema, req.body);
    await respondIdempotently(pool, req, res, async (client) => ({
      status: 200,
      body: await setUserRole(client, id, role),
    }));
  };
}
