import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

// One pool per server instance. Fluid Compute reuses instances across
// requests, so this is shared rather than reconnecting per request; Neon's
// pooled DATABASE_URL (pgbouncer) absorbs the fan-out across instances.
//
// Neon's URLs say sslmode=require, which pg already treats as verify-full but
// warns about on every connection (a future pg changes what "require" means),
// filling Vercel's logs with fake errors. Saying verify-full outright keeps
// today's behavior — full certificate checks — and silences it.
const connectionString = process.env.DATABASE_URL?.replace(/sslmode=(prefer|require|verify-ca)\b/, "sslmode=verify-full");
const pool = new Pool({ connectionString });

export const db = drizzle(pool, { schema });
