require("dotenv/config");

const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not defined in .env");
  process.exit(1);
}

const schemaPath = path.join(process.cwd(), "schema.sql");
const extraSchemaPaths = [
  "add-teacher-message-settings.sql",
  "add-announcements.sql",
  "add-notifications.sql",
  "add-notification-student.sql",
  "add-menu-entries.sql",
  "add-push-subscriptions.sql",
  "add-student-subject-averages.sql",
].map((fileName) => path.join(process.cwd(), "scripts", fileName));

function readSqlFile(filePath) {
  const schemaBuffer = fs.readFileSync(filePath);
  return (
    schemaBuffer[0] === 0xff && schemaBuffer[1] === 0xfe
      ? schemaBuffer.toString("utf16le")
      : schemaBuffer.toString("utf8")
  ).replace(/^\uFEFF/, "");
}

const schemaSql = readSqlFile(schemaPath);
const statements = schemaSql
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

const pool = new Pool({
  connectionString,
  ssl:
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1")
      ? false
      : { rejectUnauthorized: false },
});

async function main() {
  try {
    for (let index = 0; index < statements.length; index += 1) {
      const statement = statements[index];
      console.log(`Running statement ${index + 1}/${statements.length}`);
      try {
        await pool.query(`${statement};`);
      } catch (error) {
        if (error && typeof error === "object" && "code" in error) {
          const code = error.code;
          if (code === "42710" || code === "42P07" || code === "42701" || code === "42723") {
            console.log(`Skipped statement ${index + 1}: object already exists.`);
            continue;
          }
        }

        throw error;
      }
    }
    console.log("schema.sql applied successfully.");

    for (const extraSchemaPath of extraSchemaPaths) {
      const sql = readSqlFile(extraSchemaPath).trim();
      if (!sql) continue;

      console.log(`Applying ${path.relative(process.cwd(), extraSchemaPath)}`);
      await pool.query(sql);
    }

    console.log("Additional schema files applied successfully.");
  } catch (error) {
    console.error("Failed to apply database schema:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
