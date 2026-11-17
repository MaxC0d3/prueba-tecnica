import type { RequestHandler } from "express";
import type { Pool } from "pg";
import { parse } from "../../shared/validation.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import { login, register } from "./auth.service.js";

export function registerHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const input = parse(registerSchema, req.body);
    res.status(201).json(await register(pool, input.email, input.password));
  };
}

export function loginHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const credentials = parse(loginSchema, req.body);
    res
      .status(200)
      .json(await login(pool, credentials.email, credentials.password));
  };
}
