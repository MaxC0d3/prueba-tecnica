import { useEffect, useState } from "react";
import { API_URL } from "../api/client";
import { isRole, type Role } from "./session";

type SessionData = { role: Role; email: string };
type SessionResponse = SessionData & { error?: string };

function isSessionData(value: unknown): value is SessionData {
  return (
    typeof value === "object" &&
    value !== null &&
    isRole((value as SessionResponse).role) &&
    typeof (value as SessionResponse).email === "string"
  );
}

async function authRequest(
  path: string,
  body: { email: string; password: string },
  fallback: string,
): Promise<SessionData> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = (await response
    .json()
    .catch(() => null)) as SessionResponse | null;
  if (!response.ok || !isSessionData(result)) {
    throw new Error(result?.error || fallback);
  }
  return result;
}

export function useSession() {
  const [role, setRole] = useState<Role | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const onExpired = () => {
      setRole(null);
      setEmail("");
    };
    window.addEventListener("cemaco-session-expired", onExpired);
    fetch(`${API_URL}/auth/session`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json().catch(() => null)) as unknown;
      })
      .then((result) => {
        if (!active) return;
        if (isSessionData(result)) {
          setRole(result.role);
          setEmail(result.email);
        }
      })
      .catch(() => {
        if (active) {
          setRole(null);
          setEmail("");
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
      controller.abort();
      window.removeEventListener("cemaco-session-expired", onExpired);
    };
  }, []);

  async function signIn(email: string, password: string) {
    setBusy(true);
    try {
      const result = await authRequest(
        "/auth/login",
        { email: email.trim(), password },
        "Credenciales inválidas o respuesta de sesión incompleta.",
      );
      setRole(result.role);
      setEmail(result.email);
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function register(email: string, password: string) {
    setBusy(true);
    try {
      const result = await authRequest(
        "/auth/register",
        { email: email.trim(), password },
        "No se pudo crear la cuenta.",
      );
      if (result.role !== "client") {
        await fetch(`${API_URL}/auth/logout`, {
          method: "POST",
          credentials: "include",
        }).catch(() => undefined);
        throw new Error("El servidor devolvió una sesión inválida.");
      }
      setRole(result.role);
      setEmail(result.email);
      return true;
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    setRole(null);
    setEmail("");
    window.location.hash = "#login";
    void fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    }).catch(() => undefined);
  }

  return { role, email, busy, ready, signIn, register, signOut };
}
