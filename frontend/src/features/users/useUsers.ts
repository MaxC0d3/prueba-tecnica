import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api/client";
import type { NewUser, User } from "./types";
import { validateNewUser } from "./types";

function fetchUsers(signal?: AbortSignal) {
  return api<User[]>("/users", { signal });
}

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const activeRequest = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError("");
    try {
      const result = await fetchUsers(controller.signal);
      if (activeRequest.current === controller) setUsers(result);
    } catch (cause) {
      if (activeRequest.current === controller)
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron cargar los usuarios.",
        );
    } finally {
      if (activeRequest.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    activeRequest.current = controller;
    fetchUsers(controller.signal)
      .then((result) => {
        if (active && activeRequest.current === controller) setUsers(result);
      })
      .catch((cause: unknown) => {
        if (active && activeRequest.current === controller)
          setError(
            cause instanceof Error
              ? cause.message
              : "No se pudieron cargar los usuarios.",
          );
      })
      .finally(() => {
        if (active && activeRequest.current === controller) setLoading(false);
      });
    return () => {
      active = false;
      if (activeRequest.current === controller) activeRequest.current = null;
      controller.abort();
    };
  }, []);

  async function create(input: NewUser) {
    const validationError = validateNewUser(input);
    if (validationError) throw new Error(validationError);
    await api<User>("/users", {
      method: "POST",
      body: JSON.stringify({ ...input, name: input.name.trim() }),
    });
    await load();
  }

  async function changeRole(user: User, role: User["role"]) {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setLoading(false);
    const updated = await api<User>(`/users/${user.id}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    });
    setUsers((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
    return updated;
  }

  return { users, loading, error, setError, create, changeRole };
}
