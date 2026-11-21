import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";

const secure = config.NODE_ENV !== "development";

export const SESSION_COOKIE = secure
  ? "__Host-cemaco_session"
  : "cemaco_session";

export function getSessionToken(req: Request): string | undefined {
  const bearerToken = req
    .header("authorization")
    ?.match(/^Bearer ([^ ]+)$/i)?.[1];
  const cookieToken = req
    .header("cookie")
    ?.split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  return bearerToken || cookieToken;
}

const cookieOptions = {
  httpOnly: true,
  secure,
  sameSite: "strict" as const,
  path: "/",
};

export function setSessionCookie(res: Response, token: string) {
  const payload = jwt.decode(token);
  if (
    !payload ||
    typeof payload === "string" ||
    typeof payload.exp !== "number"
  )
    throw new Error("La sesión no tiene una expiración válida.");
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    expires: new Date(payload.exp * 1000),
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
