import type { Pool } from "pg";

export async function revokeToken(pool: Pool, jti: string, expiresAt: number) {
  await pool.query(
    `INSERT INTO revoked_tokens (jti, expires_at)
     VALUES ($1, to_timestamp($2)) ON CONFLICT (jti) DO NOTHING`,
    [jti, expiresAt],
  );
}

export async function purgeExpiredRevokedTokens(pool: Pool): Promise<void> {
  await pool.query("DELETE FROM revoked_tokens WHERE expires_at < NOW()");
}
