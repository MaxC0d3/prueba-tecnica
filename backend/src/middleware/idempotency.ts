import { createHash } from "node:crypto";
import type { Request, Response } from "express";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { ApiError } from "../shared/api-error.js";
import { parse } from "../shared/validation.js";

type Receipt = { fingerprint: string; status: number; body: unknown };
type Result = { status: number; body?: unknown };

export async function purgeExpiredReceipts(pool: Pool): Promise<void> {
  await pool.query("DELETE FROM idempotency_receipts WHERE expires_at < NOW()");
}

export async function respondIdempotently(
  pool: Pool,
  req: Request,
  res: Response,
  execute: (client: PoolClient) => Promise<Result>,
): Promise<void> {
  const key = parse(z.uuid(), req.header("Idempotency-Key"));
  const userId = res.locals.user?.id;
  if (!userId) throw new ApiError(401, "autenticación requerida");
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([req.method, req.originalUrl, req.body ?? null]))
    .digest("hex");

  await pool.query(
    "DELETE FROM idempotency_receipts WHERE user_id = $1 AND key = $2 AND expires_at < NOW()",
    [userId, key],
  );
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const claimed = await client.query(
      `INSERT INTO idempotency_receipts (user_id, key, fingerprint)
       VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING key`,
      [userId, key, fingerprint],
    );

    let result: Result;
    if (claimed.rowCount) {
      result = await execute(client);
      await client.query(
        "UPDATE idempotency_receipts SET status = $3, body = $4 WHERE user_id = $1 AND key = $2",
        [
          userId,
          key,
          result.status,
          result.body === undefined ? null : JSON.stringify(result.body),
        ],
      );
    } else {
      const { rows } = await client.query<Receipt>(
        "SELECT fingerprint, status, body FROM idempotency_receipts WHERE user_id = $1 AND key = $2",
        [userId, key],
      );
      const receipt = rows[0];
      if (receipt?.fingerprint !== fingerprint)
        throw new ApiError(
          409,
          "clave de idempotencia reutilizada para otra solicitud",
        );
      result = { status: receipt.status, body: receipt.body };
    }
    await client.query("COMMIT");
    if (result.status === 204) res.status(204).end();
    else res.status(result.status).json(result.body);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
