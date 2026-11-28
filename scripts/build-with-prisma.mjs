import { execFileSync } from 'node:child_process';

const dbUrl = (
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  ''
).trim();

const env = dbUrl ? { ...process.env, DATABASE_URL: dbUrl } : process.env;

execFileSync(
  process.execPath,
  ['./node_modules/prisma/build/index.js', 'generate'],
  { stdio: 'inherit', env }
);

if (dbUrl) {
  console.log('[build] Database URL detected — syncing Prisma schema...');
  execFileSync(
    process.execPath,
    ['./node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'],
    { stdio: 'inherit', env }
  );
} else {
  console.log('[build] No DATABASE_URL configured; skipping prisma db push.');
}

execFileSync(
  process.execPath,
  ['./node_modules/next/dist/bin/next', 'build'],
  { stdio: 'inherit', env }
);
