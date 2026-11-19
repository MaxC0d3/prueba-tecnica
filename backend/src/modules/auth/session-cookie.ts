import type { Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";

const secure = config.NODE_ENV !== "development";

export const SESSION_COOKIE = secure ? "__Host-cemaco_session" : "cemaco_session";

const cookieOptions = {
  httpOnly: true,
  secure,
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
