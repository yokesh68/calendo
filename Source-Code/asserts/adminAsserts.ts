import type { AdminActor } from '../types/admin';

export class AdminAuthorizationError extends Error {
  readonly code = 'ADMIN_FORBIDDEN';

  constructor(
    message = 'Unauthorized: Only authorized Calendo administrators can publish or change official holiday records.',
  ) {
    super(message);
    this.name = 'AdminAuthorizationError';
  }
}

/**
 * Enforces protected administration boundary on every official holiday mutation,
 * year/state/category configuration, source verification, or dataset import.
 */
export function assertAdminAuthorized(actor: AdminActor | null | undefined): asserts actor is AdminActor {
  if (!actor || actor.role !== 'admin' || !actor.userId.trim()) {
    throw new AdminAuthorizationError();
  }
}
