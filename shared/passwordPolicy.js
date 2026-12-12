/** Shared password rules for register / reset / change (login of old hashes unchanged). */

export const PASSWORD_POLICY_HINT = 'najmanje 10 znakova, veliko i malo slovo, brojka i simbol';

export function isStrongPassword(value) {
  const password = String(value || '');
  return password.length >= 10
    && password.length <= 72
    && /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /\d/.test(password)
    && /[^A-Za-z0-9]/.test(password);
}

export function passwordPolicyError(value, { prefix = 'Lozinka' } = {}) {
  if (isStrongPassword(value)) return '';
  return `${prefix}: ${PASSWORD_POLICY_HINT}.`;
}
