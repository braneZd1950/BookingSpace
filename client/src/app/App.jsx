import * as Sentry from '@sentry/react';
import { Navigate, Route, Routes } from 'react-router-dom';
import '../api/consentApi.js';
import '../api/pushApi.js';
import PublicLayout from '../components/PublicLayout.jsx';
import ThemeSync from '../components/ThemeSync.jsx';
import CalendarPage from '../pages/owner/CalendarPage.jsx';
import GalleryPage from '../pages/owner/GalleryPage.jsx';
import LaunchPlanPage from '../pages/owner/LaunchPlanPage.jsx';
import MembersPage from '../pages/owner/MembersPage.jsx';
import OnlinePage from '../pages/owner/OnlinePage.jsx';
import ServicesPage from '../pages/owner/ServicesPage.jsx';
import SetupPage from '../pages/owner/SetupPage.jsx';
import SettingsPage from '../pages/owner/SettingsPage.jsx';
import StudioLayout from '../pages/owner/StudioLayout.jsx';
import TerminiPage from '../pages/owner/TerminiPage.jsx';
import { StudioHome } from '../pages/owner/studioPages.jsx';
import MemberBookPage from '../pages/member/MemberBookPage.jsx';
import MemberCalendarPage from '../pages/member/MemberCalendarPage.jsx';
import MemberHomePage from '../pages/member/MemberHomePage.jsx';
import MemberLayout from '../pages/member/MemberLayout.jsx';
import MemberOnlinePage from '../pages/member/MemberOnlinePage.jsx';import MemberSettingsPage from '../pages/member/MemberSettingsPage.jsx';
import StudioPolicyPage from '../pages/member/StudioPolicyPage.jsx';
import GoogleAnalytics from '../components/GoogleAnalytics.jsx';
import UsageTracker from '../components/UsageTracker.jsx';
import StudioAnalyticsPage from '../pages/owner/StudioAnalyticsPage.jsx';
import {
  GALLERY_ENABLED,
  LAUNCH_PLAN_ENABLED,
  ONLINE_ENABLED,
} from '../lib/studioFeatures.js';
import ForgotPasswordPage from '../pages/public/ForgotPasswordPage.jsx';
import DiscoverPage from '../pages/public/DiscoverPage.jsx';
import HomePage from '../pages/public/HomePage.jsx';
import LoginPage from '../pages/public/LoginPage.jsx';
import AdminGate from '../pages/admin/AdminGate.jsx';
import AdminHomePage from '../pages/admin/AdminHomePage.jsx';
import AdminStaffPage from '../pages/admin/AdminStaffPage.jsx';
import PlatformGate from '../pages/platform/PlatformGate.jsx';
import {
  PlatformActivityPage,
  PlatformBillingPage,
  PlatformReportsPage,
  PlatformStudiosPage,
  PlatformSystemPage,
  PlatformUsersPage,
} from '../pages/platform/platformPages.jsx';
import PlatformAnalyticsPage from '../pages/public/PlatformAnalyticsPage.jsx';
import AboutPage from '../pages/public/AboutPage.jsx';
import { AudienceDetailPage, AudienceHubPage } from '../pages/public/AudiencePages.jsx';
import PricingPage from '../pages/public/PricingPage.jsx';
import RegisterPage from '../pages/public/RegisterPage.jsx';
import ConfirmEmailPage from '../pages/public/ConfirmEmailPage.jsx';
import ResetPasswordPage from '../pages/public/ResetPasswordPage.jsx';
import {
  ErrorPage,
  MaintenancePage,
  NotFoundPage,
} from '../pages/public/StatusPage.jsx';
import {
  ContactPage,
  CookiesPage,
  DpaPage,
  FeedbackPage,
  PrivacyPage,
  SubprocessorsPage,
  TermsPage,
} from '../pages/public/sitePages.jsx';

const SentryRoutes = Sentry.withSentryReactRouterV7Routing(Routes);

const maintenanceOn = import.meta.env.VITE_MAINTENANCE === 'true';

export default function App() {
  if (maintenanceOn) {
    return (
      <SentryRoutes>
        <Route element={<PublicLayout />}>
          <Route path="*" element={<MaintenancePage />} />
        </Route>
      </SentryRoutes>
    );
  }

  return (
    <>
      <ThemeSync />
      <UsageTracker />
      <GoogleAnalytics />
      <SentryRoutes>
        <Route path="/s/:slug" element={<MemberLayout />}>
          <Route index element={<MemberHomePage />} />
          <Route path="termini" element={<MemberBookPage />} />
          <Route path="kalendar" element={<MemberCalendarPage />} />
          {ONLINE_ENABLED ? <Route path="online" element={<MemberOnlinePage />} /> : null}
          <Route path="otkrij" element={<Navigate to=".." replace />} />
          <Route path="privatnost" element={<StudioPolicyPage kind="privacy" />} />
          <Route path="uvjeti" element={<StudioPolicyPage kind="terms" />} />
          <Route path="kolacici" element={<StudioPolicyPage kind="cookies" />} />
          <Route path="postavke" element={<MemberSettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/stranica" element={<StudioLayout />}>
          <Route index element={<StudioHome />} />
          <Route path="termini" element={<TerminiPage />} />
          {GALLERY_ENABLED ? <Route path="galerija" element={<GalleryPage />} /> : null}
          {ONLINE_ENABLED ? <Route path="online" element={<OnlinePage />} /> : null}
          <Route path="kalendar" element={<CalendarPage />} />
          <Route path="clanovi" element={<MembersPage />} />
          <Route path="usluge" element={<ServicesPage />} />
          <Route path="analitika" element={<StudioAnalyticsPage />} />
          {LAUNCH_PLAN_ENABLED ? <Route path="plan" element={<LaunchPlanPage />} /> : null}
          <Route path="postavke" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/mogucnosti" element={<Navigate to="/#mogucnosti" replace />} />
          <Route path="/funkcionalnosti" element={<Navigate to="/#mogucnosti" replace />} />
          <Route path="/funkcionalnosti/:feature" element={<Navigate to="/#mogucnosti" replace />} />
          <Route path="/za-koga-je-blizari" element={<AudienceHubPage />} />
          <Route path="/za-koga-je-blizari/:niche" element={<AudienceDetailPage />} />
          <Route path="/cijene" element={<PricingPage />} />
          <Route path="/otkrij" element={<DiscoverPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/prijava" element={<Navigate to="/login" replace />} />
          <Route path="/zaboravljena-lozinka" element={<ForgotPasswordPage />} />
          <Route path="/nova-lozinka" element={<ResetPasswordPage />} />
          <Route path="/potvrda-emaila" element={<ConfirmEmailPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/registracija" element={<Navigate to="/register" replace />} />
          <Route path="/admin" element={<AdminGate />}>
            <Route index element={<AdminHomePage />} />
            <Route path="djelatnici" element={<AdminStaffPage />} />
          </Route>
          <Route path="/analitika" element={<PlatformGate />}>
            <Route index element={<PlatformAnalyticsPage />} />
            <Route path="studiji" element={<PlatformStudiosPage />} />
            <Route path="korisnici" element={<PlatformUsersPage />} />
            <Route path="aktivnost" element={<PlatformActivityPage />} />
            <Route path="placanja" element={<PlatformBillingPage />} />
            <Route path="izvjestaji" element={<PlatformReportsPage />} />
            <Route path="sustav" element={<PlatformSystemPage />} />
          </Route>
          <Route path="/postavljanje" element={<SetupPage />} />
          <Route path="/o-nama" element={<AboutPage />} />
          <Route path="/privatnost" element={<PrivacyPage />} />
          <Route path="/uvjeti" element={<TermsPage />} />
          <Route path="/kolacici" element={<CookiesPage />} />
          <Route path="/dpa" element={<DpaPage />} />
          <Route path="/podizvrsitelji" element={<SubprocessorsPage />} />
          <Route path="/uvjeti-koristenja" element={<TermsPage />} />
          <Route path="/kontakt" element={<ContactPage />} />
          <Route path="/povratna-informacija" element={<FeedbackPage />} />
          <Route path="/odrzavanje" element={<MaintenancePage />} />
          <Route path="/greska" element={<ErrorPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </SentryRoutes>
    </>
  );
}
