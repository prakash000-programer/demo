import 'dotenv/config';
import { createApp } from './app.js';
import { pool } from './db.js';

const port = Number(process.env.PORT || 3001);
const app = createApp();
const server = app.listen(port, () => {
  console.log(`PrepDeploy API listening on http://localhost:${port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received; closing API server.`);
  server.close(async (error) => {
    await pool.end();
    if (error) {
      console.error('Error while shutting down:', error.message);
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
