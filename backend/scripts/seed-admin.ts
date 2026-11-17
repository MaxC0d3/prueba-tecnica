import { pool } from "../src/db.js";
import { parse } from "../src/shared/validation.js";
import { seedAdminSchema } from "../src/modules/users/users.schema.js";
import { seedAdmin } from "../src/modules/users/users.service.js";

const input = parse(seedAdminSchema, {
  name: process.env.BOOTSTRAP_ADMIN_NAME,
  email: process.env.BOOTSTRAP_ADMIN_EMAIL,
  password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
});

try {
  await seedAdmin(pool, input);
  console.log(`Administrador verificado: ${input.email}`);
} finally {
  await pool.end();
}
