import { expireSession, readToken } from "../auth/session";
import { fetchWithRetry } from "./retry";

export const API_URL = import.meta.env.VITE_API_URL || "/api";

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  if (
    ["POST", "PUT", "PATCH", "DELETE"].includes(
      init.method?.toUpperCase() ?? "GET",
    ) &&
    !headers.has("Idempotency-Key")
  ) {
    headers.set("Idempotency-Key", crypto.randomUUID());
  }
  const token = readToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetchWithRetry(`${API_URL}${path}`, {
    ...init,
    headers,
  });
  if (response.status === 401) expireSession();
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(
      payload?.error ||
        "No se pudo completar la solicitud. Inténtalo de nuevo.",
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
