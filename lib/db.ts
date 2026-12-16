import { Pool, QueryResult, QueryResultRow } from "pg";


const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined in environment variables.");
}

const pool = new Pool({
  connectionString,
  // Local postgres usually doesn't require SSL, or uses self-signed certs.
  // We disable SSL for localhost by default.
  ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
    ? false
    : { rejectUnauthorized: false },
});

function getDatabaseErrorMessage(error: unknown) {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    "message" in error
  ) {
    const pgError = error as { code?: string; message?: string };

    if (pgError.code === "28P01") {
      return "PostgreSQL kullanıcı adı veya şifresi hatalı. .env dosyasındaki DATABASE_URL değerini pgAdmin'deki gerçek şifrenizle güncelleyin.";
    }

    if (pgError.code === "3D000") {
      return "PostgreSQL veritabanı bulunamadı. .env dosyasındaki DATABASE_URL içindeki veritabanı adını kontrol edin.";
    }

    if (pgError.code === "ECONNREFUSED") {
      return "PostgreSQL sunucusuna bağlanılamadı. PostgreSQL servisinin çalıştığını ve portun doğru olduğunu kontrol edin.";
    }
  }

  return "Veritabanı sorgusu çalıştırılırken hata oluştu.";
}

export const db = {
  /**
   * Executes a raw SQL query.
   * @param text The SQL query string.
   * @param params Optional parameters for the query.
   * @returns The result of the query.
   */
  query: async <T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]): Promise<QueryResult<T>> => {
    const start = Date.now();
    try {
      const res = await pool.query(text, params);
      const duration = Date.now() - start;
      if (process.env.NODE_ENV === 'development') {
        console.log('Executed query', { text, duration, rows: res.rowCount });
      }
      return res;
    } catch (error) {
      console.error(getDatabaseErrorMessage(error), error);
      throw error;
    }
  },
  
  /**
   * Returns the pool instance for more advanced usage (like transactions).
   */
  pool,
};
