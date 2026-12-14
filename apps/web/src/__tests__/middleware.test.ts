import { describe, expect, it } from 'vitest';
import { checkAccessStub } from '../middleware';

describe('Wave 0 middleware checkAccessStub', () => {
  it('allows public shell routes without a session cookie', () => {
    expect(checkAccessStub('/', false).allowed).toBe(true);
    expect(checkAccessStub('/courses', false).allowed).toBe(true);
    expect(checkAccessStub('/exams', false).allowed).toBe(true);
    expect(checkAccessStub('/support', false).allowed).toBe(true);
    expect(checkAccessStub('/login', false).allowed).toBe(true);
  });

  it('redirects protected routes to /login when no session exists', () => {
    const decision = checkAccessStub('/account/devices', false);
    expect(decision.allowed).toBe(false);
    expect(decision.redirectPath).toBe('/login');
  });

  it('allows protected routes when stub session is present', () => {
    const decision = checkAccessStub('/account/devices', true);
    expect(decision.allowed).toBe(true);
    expect(decision.reason).toBe('stub-session-present');
  });
});
