export type Role = "admin" | "collaborator" | "client";

export type PublicUser = {
  [column: string]: unknown;
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: Date;
  updated_at: Date;
};
