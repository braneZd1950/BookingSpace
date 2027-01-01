import { lazy, Suspense } from 'react';
import * as Sentry from '@sentry/react';
import { Navigate, Route, Routes } from 'react-router-dom';
import '../api/consentApi.js';
import '../api/pushApi.js';
import PublicLayout from '../components/PublicLayout.jsx';
import ThemeSync from '../components/ThemeSync.jsx';
import GoogleAnalytics from '../components/GoogleAnalytics.jsx';
import UsageTracker from '../components/UsageTracker.jsx';
import StudioLayout from '../pages/owner/StudioLayout.jsx';
import MemberLayout from '../pages/member/MemberLayout.jsx';
import {
  GALLERY_ENABLED,
  LAUNCH_PLAN_ENABLED,
  ONLINE_ENABLED,
} from '../lib/studioFeatures.js';
import AdminGate from '../pages/admin/AdminGate.jsx';
import PlatformGate from '../pages/platform/PlatformGate.jsx';
import { MaintenancePage } from '../pages/public/StatusPage.jsx';

const CalendarPage = lazy(() => import('../pages/owner/CalendarPage.jsx'));
const GalleryPage = lazy(() => import('../pages/owner/GalleryPage.jsx'));
const LaunchPlanPage = lazy(() => import('../pages/owner/LaunchPlanPage.jsx'));
const MembersPage = lazy(() => import('../pages/owner/MembersPage.jsx'));
const OnlinePage = lazy(() => import('../pages/owner/OnlinePage.jsx'));
const ServicesPage = lazy(() => import('../pages/owner/ServicesPage.jsx'));
const SetupPage = lazy(() => import('../pages/owner/SetupPage.jsx'));
const SettingsPage = lazy(() => import('../pages/owner/SettingsPage.jsx'));
const TerminiPage = lazy(() => import('../pages/owner/TerminiPage.jsx'));
const StudioAnalyticsPage = lazy(() => import('../pages/owner/StudioAnalyticsPage.jsx'));
const MemberBookPage = lazy(() => import('../pages/member/MemberBookPage.jsx'));
const MemberCalendarPage = lazy(() => import('../pages/member/MemberCalendarPage.jsx'));
const MemberHomePage = lazy(() => import('../pages/member/MemberHomePage.jsx'));
const MemberOnlinePage = lazy(() => import('../pages/member/MemberOnlinePage.jsx'));
const MemberSettingsPage = lazy(() => import('../pages/member/MemberSettingsPage.jsx'));
const StudioPolicyPage = lazy(() => import('../pages/member/StudioPolicyPage.jsx'));
const ForgotPasswordPage = lazy(() => import('../pages/public/ForgotPasswordPage.jsx'));
const DiscoverPage = lazy(() => import('../pages/public/DiscoverPage.jsx'));
const HomePage = lazy(() => import('../pages/public/HomePage.jsx'));
const LoginPage = lazy(() => import('../pages/public/LoginPage.jsx'));
const AdminHomePage = lazy(() => import('../pages/admin/AdminHomePage.jsx'));
const AdminStaffPage = lazy(() => import('../pages/admin/AdminStaffPage.jsx'));
const PlatformAnalyticsPage = lazy(() => import('../pages/public/PlatformAnalyticsPage.jsx'));
const AboutPage = lazy(() => import('../pages/public/AboutPage.jsx'));
const PricingPage = lazy(() => import('../pages/public/PricingPage.jsx'));
const RegisterPage = lazy(() => import('../pages/public/RegisterPage.jsx'));
const ConfirmEmailPage = lazy(() => import('../pages/public/ConfirmEmailPage.jsx'));
const ResetPasswordPage = lazy(() => import('../pages/public/ResetPasswordPage.jsx'));

const SentryRoutes = Sentry.withSentryReactRouterV7Routing(Routes);

const maintenanceOn = import.meta.env.VITE_MAINTENANCE === 'true';

function RouteFallback() {
  return <p className="route-fallback">Učitavanje…</p>;
}

function lazyNamed(loader, exportName) {
  return lazy(() => loader().then((mod) => ({ default: mod[exportName] })));
}

const StudioHome = lazyNamed(() => import('../pages/owner/studioPages.jsx'), 'StudioHome');
const PlatformActivityPage = lazyNamed(() => import('../pages/platform/platformPages.jsx'), 'PlatformActivityPage');
const PlatformBillingPage = lazyNamed(() => import('../pages/platform/platformPages.jsx'), 'PlatformBillingPage');
const PlatformReportsPage = lazyNamed(() => import('../pages/platform/platformPages.jsx'), 'PlatformReportsPage');
const PlatformStudiosPage = lazyNamed(() => import('../pages/platform/platformPages.jsx'), 'PlatformStudiosPage');
const PlatformSystemPage = lazyNamed(() => import('../pages/platform/platformPages.jsx'), 'PlatformSystemPage');
const PlatformUsersPage = lazyNamed(() => import('../pages/platform/platformPages.jsx'), 'PlatformUsersPage');
const AudienceDetailPage = lazyNamed(() => import('../pages/public/AudiencePages.jsx'), 'AudienceDetailPage');
const AudienceHubPage = lazyNamed(() => import('../pages/public/AudiencePages.jsx'), 'AudienceHubPage');
const ErrorPage = lazyNamed(() => import('../pages/public/StatusPage.jsx'), 'ErrorPage');
const NotFoundPage = lazyNamed(() => import('../pages/public/StatusPage.jsx'), 'NotFoundPage');
const ContactPage = lazyNamed(() => import('../pages/public/sitePages.jsx'), 'ContactPage');
const CookiesPage = lazyNamed(() => import('../pages/public/sitePages.jsx'), 'CookiesPage');
const DpaPage = lazyNamed(() => import('../pages/public/sitePages.jsx'), 'DpaPage');
const FeedbackPage = lazyNamed(() => import('../pages/public/sitePages.jsx'), 'FeedbackPage');
const PrivacyPage = lazyNamed(() => import('../pages/public/sitePages.jsx'), 'PrivacyPage');
const SubprocessorsPage = lazyNamed(() => import('../pages/public/sitePages.jsx'), 'SubprocessorsPage');
const TermsPage = lazyNamed(() => import('../pages/public/sitePages.jsx'), 'TermsPage');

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
      <Suspense fallback={<RouteFallback />}>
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
      </Suspense>
    </>
  );
}
