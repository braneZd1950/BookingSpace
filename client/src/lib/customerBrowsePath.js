const TOKEN_KEY = 'bookingspace.token';
const SESSION_KEY = 'bookingspace.session';

/** Signed-in service users browse businesses here, including before membership. */
export const CUSTOMER_BROWSE_PATH = '/otkrij';

export function isSignedInCustomer() {
  if (typeof localStorage === 'undefined') return false;
  if (!localStorage.getItem(TOKEN_KEY)) return false;
  try {
    const role = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}').role;
    return role === 'CUSTOMER';
  } catch {
    return false;
  }
}

export function customerBrowsePath() {
  return isSignedInCustomer() ? CUSTOMER_BROWSE_PATH : '';
}
