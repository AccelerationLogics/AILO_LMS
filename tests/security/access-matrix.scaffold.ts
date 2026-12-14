export type SecurityActorRole = 'anon' | 'student' | 'unenrolled_student' | 'faculty' | 'admin';

export const ALL_SECURITY_ROLES: readonly SecurityActorRole[] = [
  'anon',
  'student',
  'unenrolled_student',
  'faculty',
  'admin',
];

export type ExpectedAccessByRole = Record<SecurityActorRole, number>;

export interface RouteAccessCase {
  readonly name: string;
  readonly method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  readonly path: string;
  readonly expectedStatus: ExpectedAccessByRole;
}

/**
 * Verifies every required actor role is explicitly accounted for in an access matrix.
 */
export function hasCompleteRoleCoverage(caseDef: RouteAccessCase): boolean {
  return ALL_SECURITY_ROLES.every(
    (role) =>
      typeof caseDef.expectedStatus[role] === 'number' && caseDef.expectedStatus[role] >= 100,
  );
}
