import type { Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";

export const SESSION_COOKIE = "cemaco_session";

const cookieOptions = {
  httpOnly: true,
  secure: config.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
};

export function setSessionCookie(res: Response, token: string) {
  const payload = jwt.decode(token);
  if (!payload || typeof payload === "string" || typeof payload.exp !== "number")
    throw new Error("La sesión no tiene una expiración válida.");
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    expires: new Date(payload.exp * 1000),
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
