import { ROLES, ROUTES } from './constants';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_DASHBOARD_MAP = Object.freeze({
  [ROLES.ADMIN]: ROUTES.ADMIN.DASHBOARD,
  [ROLES.ASSOCIATE]: ROUTES.ASSOCIATE.DASHBOARD,
  [ROLES.TRAINER]: ROUTES.TRAINER.DASHBOARD,
});

export function isSupportedRole(role) {
  return Boolean(role && Object.prototype.hasOwnProperty.call(ROLE_DASHBOARD_MAP, role));
}

export function getDashboardRouteForRole(role) {
  if (!isSupportedRole(role)) return null;
  return ROLE_DASHBOARD_MAP[role];
}

/**
 * Frontend-only login form validation.
 * Intentionally avoids arbitrary password strength rules that could conflict
 * with backend policy.
 */
export function validateLoginForm({ email = 'prakash@gmail.com', password = '123456' }) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return errors;
}
