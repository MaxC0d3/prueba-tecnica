export type Role = "admin" | "collaborator" | "client";
export type StaffRole = Exclude<Role, "client">;

const TOKEN_COOKIE = "cemaco_session";

function tokenPayload(
  token: string,
): { sub: string; role: Role; exp: number } | null {
  try {
    const encoded = token.split(".")[1];
    if (!encoded) return null;
    const payload = JSON.parse(
      atob(encoded.replaceAll("-", "+").replaceAll("_", "/")),
    ) as { sub?: unknown; role?: unknown; exp?: unknown };
    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      (payload.role !== "admin" &&
        payload.role !== "collaborator" &&
        payload.role !== "client") ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    )
      return null;
    return { sub: payload.sub, role: payload.role, exp: payload.exp };
  } catch {
    return null;
  }
}

export function readToken() {
  const value = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${TOKEN_COOKIE}=`))
    ?.slice(TOKEN_COOKIE.length + 1);
  return value ? decodeURIComponent(value) : "";
}

export function currentRole(): Role | null {
  return tokenPayload(readToken())?.role ?? null;
}

export function currentEmail() {
  return tokenPayload(readToken())?.sub ?? "";
}

export function saveSession(token: string): Role {
  const payload = tokenPayload(token);
  if (!payload) throw new Error("El servidor devolvió una sesión inválida.");
  const maxAge = payload.exp - Math.floor(Date.now() / 1000);
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; SameSite=Strict; Secure`;
  return payload.role;
}

export function clearSession() {
  document.cookie = `${TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Strict; Secure`;
  sessionStorage.removeItem("cemaco_role");
}

export function expireSession() {
  clearSession();
  window.dispatchEvent(new Event("cemaco-session-expired"));
  window.location.hash = "#login";
}
