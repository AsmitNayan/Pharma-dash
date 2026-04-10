import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set.");
}

// Raw SQL connection pool (no ORM)
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
