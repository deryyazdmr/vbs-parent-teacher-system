import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined.");
  }

  const pool = new Pool({
    connectionString,
    ssl:
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1")
        ? false
        : { rejectUnauthorized: false },
  });

  const password = "123456";
  const hashed = await bcrypt.hash(password, 10);

  try {
    await pool.query(
      `UPDATE "User" SET "passwordHash" = $1, "phone" = $2 WHERE "email" = $3`,
      [hashed, "5551112233", "ayse@test.com"]
    );

    await pool.query(
      `UPDATE "User" SET "passwordHash" = $1, "phone" = $2 WHERE "email" = $3`,
      [hashed, "5554445566", "fatma@test.com"]
    );
  } finally {
    await pool.end();
  }

  console.log("Şifreler başarıyla eklendi.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
