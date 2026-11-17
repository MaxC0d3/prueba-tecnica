import { useSyncExternalStore } from "react";

export type Page = "login" | "register" | "products" | "users";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getHash() {
  return window.location.hash;
}

export function useHashPage(): Page {
  const hash = useSyncExternalStore(subscribe, getHash, () => "#login");
  if (hash === "#users") return "users";
  if (hash === "#products") return "products";
  if (hash === "#register") return "register";
  return "login";
}
