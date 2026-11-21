import type { Pool, PoolClient } from "pg";
import type { QueryClient } from "../../shared/query-client.js";
import type { PublicUser, Role } from "../../shared/types.js";

const publicColumns = "id, name, email, role, created_at, updated_at";
type CountRow = { [column: string]: unknown; count: string };

export type UserCredential = PublicUser & { password: string };
export type RoleChange =
  | { status: "updated"; user: PublicUser }
  | { status: "not-found" }
  | { status: "last-admin" };

export async function listUsers(pool: Pool): Promise<PublicUser[]> {
  const { rows } = await pool.query<PublicUser>(
    `SELECT ${publicColumns} FROM users ORDER BY created_at ASC, id ASC`,
  );
  return rows;
}

export async function findUserByEmail(
  pool: Pool,
  email: string,
): Promise<PublicUser | undefined> {
  const { rows } = await pool.query<PublicUser>(
    `SELECT ${publicColumns} FROM users WHERE email = $1`,
    [email],
  );
  return rows[0];
}

export async function findCurrentSessionUser(
  pool: Pool,
  email: string,
  jti: string,
): Promise<PublicUser | undefined> {
  const { rows } = await pool.query<PublicUser>(
    `SELECT ${publicColumns} FROM users
     WHERE email = $1 AND is_active = TRUE
       AND NOT EXISTS (SELECT 1 FROM revoked_tokens WHERE jti = $2)`,
    [email, jti],
  );
  return rows[0];
}

export async function findUserCredential(
  pool: Pool,
  email: string,
): Promise<UserCredential | undefined> {
  const { rows } = await pool.query<UserCredential>(
    `SELECT ${publicColumns}, password FROM users WHERE email = $1 AND is_active = TRUE`,
    [email],
  );
  return rows[0];
}

export async function insertUser(
  pool: QueryClient,
  input: {
    name: string;
    email: string;
    passwordHash: string;
    role: Role;
    salt: string;
  },
): Promise<PublicUser> {
  const { rows } = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role, salt) VALUES ($1, $2, $3, $4, $5) RETURNING ${publicColumns}`,
    [input.name, input.email, input.passwordHash, input.role, input.salt],
  );
  return rows[0]!;
}

export async function changeUserRole(
  client: PoolClient,
  id: string,
  role: Role,
): Promise<RoleChange> {
  await client.query("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE");
  const { rows } = await client.query<PublicUser>(
    `SELECT ${publicColumns} FROM users WHERE id = $1 FOR UPDATE`,
    [id],
  );
  const user = rows[0];
  if (!user) {
    return { status: "not-found" };
  }
  if (user.role === "admin" && role !== "admin") {
    const result = await client.query<CountRow>(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'admin'",
    );
    if (Number(result.rows[0]?.count) <= 1) {
      return { status: "last-admin" };
    }
  }
  const updated = await client.query<PublicUser>(
    `UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING ${publicColumns}`,
    [role, id],
  );
  return { status: "updated", user: updated.rows[0]! };
}
