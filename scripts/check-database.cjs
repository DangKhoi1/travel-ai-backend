require('dotenv').config({ quiet: true });
const { Client } = require('pg');

async function main() {
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || 5433);
  const client = new Client({
    host, port,
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'travel_ai',
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    console.log(`PostgreSQL connection OK (${host}:${port}).`);
    const { rows } = await client.query("SELECT installed_version FROM pg_available_extensions WHERE name = 'vector'");
    if (!rows.length) {
      throw new Error('pgvector is unavailable. Use the postgres service from npm run infra:up.');
    }
    console.log(rows[0].installed_version ? 'pgvector enabled.' : 'pgvector available. Run npm run migration:run to enable it.');
  } catch (error) {
    const messages = {
      ECONNREFUSED: `No PostgreSQL server at ${host}:${port}. Start Docker Desktop, then run npm run infra:up.`,
      '28P01': 'PostgreSQL rejected credentials. Check DB_USERNAME and DB_PASSWORD; changing .env does not change a password in an existing Docker volume.',
      '3D000': 'Database does not exist. Check DB_NAME and initialize the intended database.',
    };
    console.error(messages[error.code] || error.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

void main();
