import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { SupportProvider } from './context/SupportContext';
import { TopNav } from './components/TopNav';
import { ToastHost } from './components/ToastHost';
import { AppIntroSplash } from './components/AppIntroSplash';
import { FloatingSupportWidget } from './components/FloatingSupportWidget';
import { LiveSupportModal } from './components/LiveSupportModal';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { FindWorkPage } from './pages/FindWorkPage';
import { JobDetailPage } from './pages/JobDetailPage';
import { SearchTalentPage } from './pages/SearchTalentPage';
import { FreelancerProfilePage } from './pages/FreelancerProfilePage';
import { ClientDashboardPage } from './pages/ClientDashboardPage';
import { FreelancerDashboardPage } from './pages/FreelancerDashboardPage';
import { MessagesPage } from './pages/MessagesPage';
import { InvitationsPage } from './pages/InvitationsPage';
import { OnboardingGlidepathPage } from './pages/OnboardingGlidepathPage';
import { BillingPage } from './pages/BillingPage';
import { ClientInfoPage } from './pages/ClientInfoPage';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage';
import { ContactPage } from './pages/ContactPage';
import type { AppRoute } from './types/marketplace';

const SUPER_ADMIN_SLUG = 'nowshad01661';

interface RouteState {
  route: AppRoute;
  id?: string;
}

function parseRoute(): RouteState {
  const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const lowerHash = rawHash.toLowerCase();
  const searchParams = new URLSearchParams(window.location.search);
  const queryAdmin =
    searchParams.has(SUPER_ADMIN_SLUG) ||
    searchParams.get('admin')?.toLowerCase() === SUPER_ADMIN_SLUG ||
    searchParams.get('page')?.toLowerCase() === SUPER_ADMIN_SLUG;

  if (
    queryAdmin ||
    cleanPath === SUPER_ADMIN_SLUG ||
    cleanPath.endsWith(`/${SUPER_ADMIN_SLUG}`)
  ) {
    if (!lowerHash || lowerHash === SUPER_ADMIN_SLUG) {
      return { route: 'super-admin' };
    }
  }

  if (!rawHash || lowerHash === 'home') return { route: 'home' };
  const [rawSegment, param] = rawHash.split('/');
  const segment = rawSegment.toLowerCase();
  switch (segment) {
    case SUPER_ADMIN_SLUG:
      return { route: 'super-admin' };
    case 'login':
      return { route: 'login' };
    case 'signup':
      return { route: 'signup' };
    case 'find-work':
      return param ? { route: 'find-work', id: param.toLowerCase() } : { route: 'find-work' };
    case 'job':
      return param ? { route: 'job-detail', id: param } : { route: 'find-work' };
    case 'search-talent':
      return { route: 'search-talent' };
    case 'freelancer':
      return param ? { route: 'freelancer-profile', id: param } : { route: 'search-talent' };
    case 'client-dashboard':
      return { route: 'client-dashboard' };
    case 'freelancer-dashboard':
      return param
        ? { route: 'freelancer-dashboard', id: param.toLowerCase() }
        : { route: 'freelancer-dashboard' };
    case 'messages':
      return param ? { route: 'messages', id: param } : { route: 'messages' };
    case 'invitations':
      return { route: 'invitations' };
    case 'onboarding':
      return { route: 'onboarding' };
    case 'billing':
      return { route: 'billing' };
    case 'client-info':
      return { route: 'client-info' };
    case 'contact':
      return { route: 'contact' };
    default:
      return { route: 'home' };
  }
}

function toHash(route: AppRoute, id?: string): string {
  switch (route) {
    case 'find-work':
      return id ? `#/find-work/${id}` : '#/find-work';
    case 'job-detail':
      return `#/job/${id || ''}`;
    case 'freelancer-profile':
      return `#/freelancer/${id || ''}`;
    case 'freelancer-dashboard':
      return id ? `#/freelancer-dashboard/${id}` : '#/freelancer-dashboard';
    case 'messages':
      return id ? `#/messages/${id}` : '#/messages';
    case 'super-admin':
      return `#/${SUPER_ADMIN_SLUG}`;
    default:
      return `#/${route}`;
  }
}

function MarketplaceShell() {
  const {
    user,
    activeRole,
    platformSettings,
    resendVerificationEmail,
    refreshEmailVerification,
  } = useMarketplace();
  const { t } = useLanguage();
  const [routeState, setRouteState] = useState<RouteState>(() => parseRoute());
  const [pendingSearch, setPendingSearch] = useState('');
  const [searchVersion, setSearchVersion] = useState(0);

  useEffect(() => {
    const syncRoute = () => {
      setRouteState(parseRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const navigate = useCallback((route: AppRoute, id?: string) => {
    setPendingSearch('');
    const nextHash = toHash(route, id);
    const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (
      route !== 'super-admin' &&
      (cleanPath === SUPER_ADMIN_SLUG || cleanPath.endsWith(`/${SUPER_ADMIN_SLUG}`))
    ) {
      window.history.replaceState(null, '', `/${nextHash}`);
      setRouteState({ route, id });
    } else if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRouteState({ route, id });
    }
    window.scrollTo({ top: 0 });
  }, []);

  // Strict Client vs Freelancer dashboard isolation guard
  useEffect(() => {
    if (!user) return;
    if (
      activeRole === 'freelancer' &&
      (routeState.route === 'client-dashboard' || routeState.route === 'client-info')
    ) {
      navigate('freelancer-dashboard');
    } else if (
      activeRole === 'client' &&
      (routeState.route === 'freelancer-dashboard' || routeState.route === 'onboarding')
    ) {
      navigate('client-dashboard');
    }
  }, [user, activeRole, routeState.route, navigate]);

  const handleSearchRedirect = useCallback((mode: 'jobs' | 'talent', queryText: string) => {
    setPendingSearch(queryText);
    setSearchVersion((v) => v + 1);
    const targetRoute: AppRoute = mode === 'jobs' ? 'find-work' : 'search-talent';
    const targetId = mode === 'jobs' ? 'search' : undefined;
    const nextHash = toHash(targetRoute, targetId);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRouteState({ route: targetRoute, id: targetId });
    }
    window.scrollTo({ top: 0 });
  }, []);

  if (routeState.route === 'super-admin') {
    return (
      <>
        <SuperAdminDashboardPage onNavigate={navigate} />
        <ToastHost />
      </>
    );
  }

  const bannerText = platformSettings.maintenanceBanner.trim();

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-white dark:bg-[#070E09] text-[#0A0C0B] dark:text-[#F1F7F3]">
      <AppIntroSplash />
      <TopNav
        currentRoute={routeState.route}
        currentSubId={routeState.id}
        onNavigate={navigate}
        onSearchRedirect={handleSearchRedirect}
      />

      {bannerText && (
        <div
          className={`border-b px-4 py-2.5 ${
            platformSettings.announcementTone === 'warning'
              ? 'bg-[#FDF0F1] border-[#EF0000]/25 text-[#9B1626]'
              : 'bg-[#F4FCE8] border-[#84CC16]/35 text-[#14532D]'
          }`}
        >
          <div className="max-w-7xl mx-auto text-xs font-medium text-center">{bannerText}</div>
        </div>
      )}

      {user && !user.emailVerified && (
        <div className="bg-[#E8F4EF] border-b border-[#006A4E]/20 px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[#004432]">
            <p>
              {t(
                'জব পোস্ট, প্রপোজাল জমা বা অ্যাকাউন্ট তথ্য সেভ করতে আপনার ইমেইল ভেরিফাই করুন',
                'Verify your email to publish jobs, submit proposals, or save account details'
              )}{' '}
              (<span className="font-medium text-[#0A0C0B]">{user.email}</span>)
            </p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => void resendVerificationEmail()}
                className="font-semibold text-[#D92338] hover:underline cursor-pointer"
              >
                {t('পুনরায় ইমেইল পাঠান', 'Resend Email')}
              </button>
              <button
                type="button"
                onClick={() => void refreshEmailVerification()}
                className="px-3 py-1 bg-[#006A4E] text-white font-medium rounded-sm hover:bg-[#00503A] cursor-pointer"
              >
                {t('ভেরিফাই করেছি', 'I Have Verified')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1">
        {routeState.route === 'home' && (
          <HomePage onNavigate={navigate} onSearchRedirect={handleSearchRedirect} />
        )}
        {routeState.route === 'login' && <AuthPage mode="login" onNavigate={navigate} />}
        {routeState.route === 'signup' && <AuthPage mode="signup" onNavigate={navigate} />}
        {routeState.route === 'find-work' && (
          <FindWorkPage
            initialView={routeState.id}
            initialQuery={pendingSearch}
            searchVersion={searchVersion}
            onNavigate={navigate}
          />
        )}
        {routeState.route === 'job-detail' && routeState.id && (
          <JobDetailPage jobId={routeState.id} onNavigate={navigate} />
        )}
        {routeState.route === 'search-talent' && (
          <SearchTalentPage initialQuery={pendingSearch} onNavigate={navigate} />
        )}
        {routeState.route === 'freelancer-profile' && routeState.id && (
          <FreelancerProfilePage freelancerId={routeState.id} onNavigate={navigate} />
        )}
        {routeState.route === 'client-dashboard' && (
          <ClientDashboardPage onNavigate={navigate} />
        )}
        {routeState.route === 'freelancer-dashboard' && (
          <FreelancerDashboardPage initialSection={routeState.id} onNavigate={navigate} />
        )}
        {routeState.route === 'messages' && (
          <MessagesPage initialConversationId={routeState.id} onNavigate={navigate} />
        )}
        {routeState.route === 'invitations' && <InvitationsPage />}
        {routeState.route === 'onboarding' && (
          <OnboardingGlidepathPage onNavigate={navigate} />
        )}
        {routeState.route === 'billing' && <BillingPage onNavigate={navigate} />}
        {routeState.route === 'client-info' && <ClientInfoPage />}
        {routeState.route === 'contact' && <ContactPage onNavigate={navigate} />}
      </div>

      <FloatingSupportWidget onNavigate={navigate} />
      <LiveSupportModal onNavigate={navigate} />
      <ToastHost />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <MarketplaceProvider>
          <SupportProvider>
            <MarketplaceShell />
          </SupportProvider>
        </MarketplaceProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
