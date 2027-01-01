/** Shared password rules for register / reset / change (login of old hashes unchanged). */

export const PASSWORD_POLICY_HINT = 'najmanje 8 znakova, jedno veliko slovo i broj';

export function isStrongPassword(value) {
  const password = String(value || '');
  return password.length >= 8
    && password.length <= 72
    && /[A-Z]/.test(password)
    && /\d/.test(password);
}

export function passwordPolicyError(value, { prefix = 'Lozinka' } = {}) {
  if (isStrongPassword(value)) return '';
  return `${prefix}: ${PASSWORD_POLICY_HINT}.`;
}
