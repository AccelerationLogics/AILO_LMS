import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_SECURITY_ROLES, hasCompleteRoleCoverage } from './access-matrix.scaffold';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

const FORBIDDEN_SERVER_SECRETS = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'RAZORPAY_KEY_SECRET',
  'RAZORPAY_WEBHOOK_SECRET',
  'VDOCIPHER_API_SECRET',
  'VAPID_PRIVATE_KEY',
  'AI_API_KEY',
  '@ca/db/service',
  '@ca/db/service-core',
  '@ca/db/worker',
] as const;

function collectFiles(dir: string, extensions: readonly string[]): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') {
        continue;
      }
      results.push(...collectFiles(fullPath, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('Wave 0 security scaffolding and bundle secret scan', () => {
  it('defines all five mandatory actor roles in access-matrix scaffold', () => {
    expect(ALL_SECURITY_ROLES).toEqual([
      'anon',
      'student',
      'unenrolled_student',
      'faculty',
      'admin',
    ]);

    expect(
      hasCompleteRoleCoverage({
        name: 'example protected route',
        method: 'GET',
        path: '/api/example',
        expectedStatus: {
          anon: 401,
          student: 200,
          unenrolled_student: 403,
          faculty: 403,
          admin: 200,
        },
      }),
    ).toBe(true);
  });

  it('never leaks server-only secrets into packages/ui or client-tagged files', () => {
    const uiFiles = collectFiles(path.join(REPO_ROOT, 'packages/ui/src'), ['.ts', '.tsx']);
    const webSourceFiles = collectFiles(path.join(REPO_ROOT, 'apps/web/src'), ['.ts', '.tsx']);
    const adminSourceFiles = collectFiles(path.join(REPO_ROOT, 'apps/admin/src'), ['.ts', '.tsx']);

    const clientFiles = [
      ...uiFiles,
      ...[...webSourceFiles, ...adminSourceFiles].filter((filePath) => {
        const content = fs.readFileSync(filePath, 'utf8');
        return content.startsWith("'use client'") || content.startsWith('"use client"');
      }),
    ];

    const violations: string[] = [];
    for (const filePath of clientFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const secretName of FORBIDDEN_SERVER_SECRETS) {
        if (content.includes(secretName)) {
          violations.push(`${path.relative(REPO_ROOT, filePath)} references ${secretName}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('never leaks server-only secrets into built .next/static bundles if present', () => {
    const staticRoots = [
      path.join(REPO_ROOT, 'apps/web/.next/static'),
      path.join(REPO_ROOT, 'apps/admin/.next/static'),
    ];
    const jsBundles = staticRoots.flatMap((dir) => collectFiles(dir, ['.js']));

    const violations: string[] = [];
    for (const filePath of jsBundles) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const secretName of FORBIDDEN_SERVER_SECRETS) {
        if (content.includes(secretName)) {
          violations.push(`${path.relative(REPO_ROOT, filePath)} contains ${secretName}`);
        }
      }
    }

    expect(violations).toEqual([]);
  }, 30_000);
});
