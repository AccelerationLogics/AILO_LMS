import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Client } from 'pg';

export type TestDatabase = {
  container?: StartedPostgreSqlContainer;
  admin: Client;
  close: () => Promise<void>;
};

export async function startTestDatabase(): Promise<TestDatabase> {
  const container = process.env.CA_TEST_DATABASE_URL
    ? undefined
    : await new PostgreSqlContainer('postgres:16-alpine').start();
  const admin = new Client({
    connectionString: process.env.CA_TEST_DATABASE_URL ?? container?.getConnectionUri(),
  });
  await admin.connect();
  await admin.query(`
    do $$ begin
      if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
      if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    end $$;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create function auth.role() returns text language sql stable as $$
      select current_setting('request.jwt.claim.role', true)
    $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on all functions in schema auth to anon, authenticated;
  `);
  const migrationsDir = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url));
  for (const migration of (await readdir(migrationsDir))
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    await admin.query(await readFile(join(migrationsDir, migration), 'utf8'));
  }
  return {
    container,
    admin,
    close: async () => {
      await admin.end();
      if (container) await container.stop();
    },
  };
}

/** Run one statement as a Supabase authenticated or anonymous user. */
export async function asUser<T extends Record<string, unknown>>(
  admin: Client,
  role: 'anon' | 'authenticated',
  userId: string | null,
  sql: string,
): Promise<T[]> {
  await admin.query('begin');
  try {
    await admin.query(`set local role ${role}`);
    await admin.query('select set_config($1, $2, true)', ['request.jwt.claim.sub', userId ?? '']);
    await admin.query('select set_config($1, $2, true)', ['request.jwt.claim.role', role]);
    const result = await admin.query<T>(sql);
    await admin.query('commit');
    return result.rows;
  } catch (error) {
    await admin.query('rollback');
    throw error;
  }
}
