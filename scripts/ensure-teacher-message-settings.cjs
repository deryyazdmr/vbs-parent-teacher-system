require("dotenv/config");

const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not defined in .env");
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl:
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1")
      ? false
      : { rejectUnauthorized: false },
});

async function main() {
  await pool.query(`
    ALTER TABLE "Teacher"
    ADD COLUMN IF NOT EXISTS "messageMode" TEXT NOT NULL DEFAULT 'window',
    ADD COLUMN IF NOT EXISTS "messageStart" TEXT NOT NULL DEFAULT '08:00',
    ADD COLUMN IF NOT EXISTS "messageEnd" TEXT NOT NULL DEFAULT '21:00';
  `);

  console.log("Teacher message settings columns are ready.");
}

main()
  .catch((error) => {
    console.error("Failed to ensure teacher message settings columns:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
