import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(
    `[BriefReady Server] Listening on http://0.0.0.0:${env.port} | Gemini configured: ${env.isGeminiConfigured ? 'yes' : 'no (demo fallback ready)'}`,
  );
});

function shutdown(signal: string) {
  console.log(`[BriefReady Server] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
