export type Role = "admin" | "collaborator" | "client";
export type StaffRole = Exclude<Role, "client">;

export function isRole(value: unknown): value is Role {
  return value === "admin" || value === "collaborator" || value === "client";
}

export function expireSession() {
  window.dispatchEvent(new Event("cemaco-session-expired"));
  window.location.hash = "#login";
}
