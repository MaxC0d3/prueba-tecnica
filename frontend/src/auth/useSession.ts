import { useEffect, useState } from "react";
import { API_URL } from "../api/client";
import {
  clearSession,
  currentEmail,
  currentRole,
  saveSession,
  type Role,
} from "./session";

export function useSession() {
  const [role, setRole] = useState<Role | null>(currentRole);
  const [email, setEmail] = useState(currentEmail);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onExpired = () => {
      setRole(null);
      setEmail("");
    };
    window.addEventListener("cemaco-session-expired", onExpired);
    return () =>
      window.removeEventListener("cemaco-session-expired", onExpired);
  }, []);

  async function signIn(email: string, password: string) {
    setBusy(true);
    try {
      const result = await apiLogin(email, password);
      setRole(saveSession(result.accessToken));
      setEmail(currentEmail());
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function register(email: string, password: string) {
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!response.ok) {
        const error = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(error?.error || "No se pudo crear la cuenta.");
      }
      const result = (await response.json().catch(() => null)) as {
        accessToken?: string;
        error?: string;
      } | null;
      if (!result?.accessToken) {
        throw new Error(result?.error || "No se pudo crear la cuenta.");
      }
      if (saveSession(result.accessToken) !== "client") {
        clearSession();
        throw new Error("El servidor devolvió una sesión inválida.");
      }
      setRole("client");
      setEmail(currentEmail());
      return true;
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    clearSession();
    setRole(null);
    setEmail("");
    window.location.hash = "#login";
  }

  return { role, email, busy, signIn, register, signOut };
}

async function apiLogin(
  email: string,
  password: string,
): Promise<{ accessToken: string }> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(
      error?.error ||
        "Credenciales inválidas o respuesta de sesión incompleta.",
    );
  }
  const result = (await response.json().catch(() => null)) as {
    accessToken?: string;
    error?: string;
  } | null;
  if (!result?.accessToken) {
    throw new Error(
      result?.error ||
        "Credenciales inválidas o respuesta de sesión incompleta.",
    );
  }
  return { accessToken: result.accessToken };
}
