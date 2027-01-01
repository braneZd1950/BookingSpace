import { expect, test } from './fixtures.js';
import {
  api,
  apiHealthy,
  injectSession,
  seedStudioPair,
} from './helpers/liveApi.js';

test.describe('Remediation flows', () => {
  test('customer can register from the public form', async ({ page }) => {
    const stamp = Date.now();
    await page.goto('/register');
    await page.getByRole('button', { name: /Nastavi kao korisnik usluga/i }).click();
    await page.getByLabel(/Ime/i).fill(`E2E Member ${stamp}`);
    await page.getByLabel(/E-pošta/i).fill(`e2e-member-${stamp}@example.com`);
    await page.getByLabel('Lozinka', { exact: true }).fill('SecurePass1!');
    await page.getByLabel(/Ponovite lozinku/i).fill('SecurePass1!');
    await page.getByRole('checkbox').first().check();
    await page.getByRole('button', { name: /Registrirajte se/i }).click();
    await expect(page).not.toHaveURL(/\/register$/);
  });

  test('owner can register a business from the partner form', async ({ page }) => {
    const stamp = Date.now();
    await page.goto('/register');
    await page.getByRole('button', { name: /Nastavi kao pružatelj usluga/i }).click();
    await expect(page.getByRole('heading', { name: /Postavite svoje poslovanje/i })).toBeVisible();
    await page.getByLabel(/E-pošta/i).fill(`e2e-owner-${stamp}@example.com`);
    await page.getByLabel(/Naziv poslovanja/i).fill(`E2E Studio ${stamp}`);
    await page.getByLabel('Lozinka', { exact: true }).fill('SecurePass1!');
    await page.getByLabel(/Potvrdite lozinku/i).fill('SecurePass1!');
    await page.getByRole('checkbox').first().check();
    await page.getByRole('button', { name: /Nastavite/i }).click();
    await expect(page).toHaveURL(/\/postavljanje/, { timeout: 20_000 });
  });

  test('seeded member can book and cancel, owner can change membership state', async () => {
    test.skip(!(await apiHealthy()), 'API not reachable');
    const seed = await seedStudioPair(Date.now() + 91);
    const visit = new Date();
    visit.setDate(visit.getDate() + 2);
    const date = visit.toISOString().slice(0, 10);
    const availability = await api(
      `/tenants/${seed.tenant.id}/services/${seed.service.id}/availability?date=${date}`,
      { token: seed.member.token },
    );
    expect(availability.status).toBe(200);
    const slot = (availability.body.slots || []).find((item) => item.status === 'AVAILABLE');
    expect(slot).toBeTruthy();
    const publicProfile = await api(`/tenants/${seed.tenant.slug}/public`);
    const staffId = publicProfile.body.tenant?.trainers?.[0]?.id || seed.owner.user.id;
    const booked = await api('/bookings', {
      method: 'POST',
      token: seed.member.token,
      body: {
        serviceId: seed.service.id,
        date,
        startTime: slot.startTime,
        staffId,
      },
    });
    expect(booked.status).toBe(201);
    const cancelled = await api(`/bookings/${booked.body.booking.id}/cancel`, {
      method: 'PATCH',
      token: seed.member.token,
    });
    expect(cancelled.status).toBe(200);
    const membershipId = seed.membership?.membership?.id || seed.membership?.id;
    expect(membershipId).toBeTruthy();
    const suspended = await api(`/memberships/${membershipId}/suspend`, {
      method: 'PATCH',
      token: seed.owner.token,
    });
    expect(suspended.status).toBe(200);
  });

  test('login, email-change password gate, reset page, and tenant isolation', async ({ page }) => {
    test.skip(!(await apiHealthy()), 'API not reachable');
    const seed = await seedStudioPair(Date.now() + 123);
    await page.goto('/login');
    await page.getByLabel(/E-pošta/i).fill(seed.member.email);
    await page.locator('input[type="password"]').fill(seed.password);
    await page.getByRole('button', { name: 'Prijavite se', exact: true }).click();
    await expect(page).not.toHaveURL(/\/login$/);

    const noPassword = await api('/auth/me', {
      method: 'PATCH',
      token: seed.member.token,
      body: { email: `changed-${seed.stamp}@example.com` },
    });
    expect(noPassword.status).toBe(401);

    const changed = await api('/auth/me', {
      method: 'PATCH',
      token: seed.member.token,
      body: {
        email: `changed-${seed.stamp}@example.com`,
        currentPassword: seed.password,
      },
    });
    expect(changed.status).toBe(200);
    expect(changed.body.user.email).toBe(seed.member.email);

    await page.goto('/zaboravljena-lozinka');
    await page.getByLabel(/E-pošta/i).fill(seed.member.email);
    await page.getByRole('button', { name: /Pošaljite link/i }).click();
    await expect(page.getByText(/Ako račun postoji|poslan|provjerite/i).first()).toBeVisible();

    const foreign = await api(`/tenants/${seed.tenantB.id}/customers`, {
      token: seed.owner.token,
    });
    expect([403, 404]).toContain(foreign.status);

    await injectSession(page, seed.owner);
  });
});
