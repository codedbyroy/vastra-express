import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const path = 'prisma/schema.prisma';
const original = readFileSync(path, 'utf8');
const postgres = /^(postgresql|postgres):\/\//.test(process.env.DATABASE_URL || '');
try {
  if (postgres) {
    const updated = original.replace(/(datasource\s+db\s*\{[^}]*?provider\s*=\s*)"sqlite"/, '$1"postgresql"');
    if (updated === original) throw new Error('SQLite datasource not found');
    writeFileSync(path, updated);
  }
  const run = (...args) => execFileSync('npx', args, { stdio: 'inherit' });
  run('prisma', 'generate');
  run('next', 'build');
  if (postgres && (process.env.VERCEL_ENV === 'production' || (process.env.VERCEL && process.env.VERCEL_ENV !== 'preview'))) {
    run('prisma', 'db', 'push', '--skip-generate');
  }
} finally {
  if (postgres) writeFileSync(path, original);
}
