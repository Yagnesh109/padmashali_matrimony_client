import React, { useCallback, useEffect, useState } from 'react';
import type { ProfileModel, UserRole } from './types/models';
import { apiClient } from './services/apiClient';
import { StoreProvider, useStore } from './services/store';
import { SplashScreen } from './components/SplashScreen';
import { AppShell, type NavTab } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { ConsentPage } from './pages/ConsentPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminSharedPage } from './pages/AdminSharedPage';
import { ProfileDetailPage } from './pages/ProfileDetailPage';
import { MyProfilePage } from './pages/MyProfilePage';
import { PaymentPage } from './pages/PaymentPage';
import {
  InfoPage,
  NotificationsPage,
  PrivacyPolicyPage,
  TermsAndConditionsPage,
} from './pages/OtherPages';

type AuthStage = 'BOOT' | 'LOGIN' | 'CONSENT' | 'READY';

const AppContent: React.FC = () => {
  const {
    role,
    currentUser,
    isLoading,
    lastError,
    loadAll,
    clearAll,
    grooms,
    brides,
    visitorProfiles,
    sharedProfiles,
    requests,
  } = useStore();

  const [stage, setStage] = useState<AuthStage>('BOOT');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
  const [selectedFromShared, setSelectedFromShared] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  const handleLogout = useCallback(async () => {
    await apiClient.logout();
    clearAll();
    setSelectedProfileId(null);
    setActiveTab('dashboard');
    setStage('LOGIN');
  }, [clearAll]);

  useEffect(() => {
    apiClient.onSessionExpired = (msg) => {
      clearAll();
      setSelectedProfileId(null);
      setActiveTab('dashboard');
      setStage('LOGIN');
      showToast(msg);
    };

    (async () => {
      const alreadyShown = sessionStorage.getItem('splash_shown') === '1';
      sessionStorage.setItem('splash_shown', '1');
      const minSplash = alreadyShown
        ? Promise.resolve()
        : new Promise<void>((resolve) => setTimeout(resolve, 3000));
      if (!apiClient.hasSavedSession) {
        await minSplash;
        setStage('LOGIN');
        return;
      }
      const [role] = await Promise.all([
        apiClient.tryRefreshSession(),
        minSplash,
      ]);
      if (!role) {
        setStage('LOGIN');
        return;
      }
      if (apiClient.requiresConsent) {
        setStage('CONSENT');
        return;
      }
      setStage('READY');
      await loadAll(role);
    })();
  }, [clearAll, loadAll, showToast]);

  // Periodically verify session (60s) & on tab focus
  useEffect(() => {
    if (stage !== 'READY') return;
    const onFocus = () => {
      apiClient.verifySession();
    };
    window.addEventListener('focus', onFocus);
    const id = window.setInterval(() => {
      apiClient.verifySession();
    }, 60000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(id);
    };
  }, [stage]);

  const handleLoginSuccess = async (role: UserRole, requiresConsent: boolean) => {
    if (requiresConsent) {
      setStage('CONSENT');
      return;
    }
    setStage('READY');
    await loadAll(role);
  };

  const handleConsentAccepted = async () => {
    const role = apiClient.role;
    if (!role) {
      setStage('LOGIN');
      return;
    }
    setStage('READY');
    await loadAll(role);
  };

  if (stage === 'BOOT') {
    return <SplashScreen />;
  }

  if (stage === 'LOGIN') {
    return (
      <>
        <LoginPage onSuccess={handleLoginSuccess} />
        {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  if (stage === 'CONSENT') {
    return (
      <>
        <ConsentPage onAccepted={handleConsentAccepted} onLogout={handleLogout} />
        {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  // Find latest version of selected profile from store
  let selectedProfile: ProfileModel | null = null;
  if (selectedProfileId !== null) {
    selectedProfile =
      (selectedFromShared
        ? sharedProfiles.find((s) => s.backendId === selectedProfileId)
        : undefined) ||
      grooms.find((g) => g.backendId === selectedProfileId) ||
      brides.find((b) => b.backendId === selectedProfileId) ||
      visitorProfiles.find((v) => v.backendId === selectedProfileId) ||
      sharedProfiles.find((s) => s.backendId === selectedProfileId) ||
      requests.find((r) => r.profile.backendId === selectedProfileId)?.profile ||
      null;
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={(t) => {
        setSelectedProfileId(null);
        setSelectedFromShared(false);
        setActiveTab(t);
      }}
      onLogout={handleLogout}
    >
      {isLoading && !currentUser && role !== 'VISITOR' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <style>{`@keyframes skPulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }`}</style>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  height: 40,
                  borderRadius: 10,
                  background: '#E2E8F0',
                  animation: 'skPulse 1.4s ease-in-out infinite',
                }}
              />
            ))}
          </div>
          <div
            style={{
              height: 42,
              borderRadius: 12,
              background: '#E2E8F0',
              animation: 'skPulse 1.4s ease-in-out infinite',
            }}
          />
          <div className="profile-grid">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="card"
                style={{ overflow: 'hidden', borderRadius: 20 }}
              >
                <div
                  style={{
                    height: 220,
                    background: '#E2E8F0',
                    animation: 'skPulse 1.4s ease-in-out infinite',
                  }}
                />
                <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div
                    style={{
                      height: 16,
                      width: '70%',
                      borderRadius: 6,
                      background: '#E2E8F0',
                      animation: 'skPulse 1.4s ease-in-out infinite',
                    }}
                  />
                  <div
                    style={{
                      height: 12,
                      width: '45%',
                      borderRadius: 6,
                      background: '#F1F5F9',
                      animation: 'skPulse 1.4s ease-in-out infinite',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : lastError && !currentUser && visitorProfiles.length === 0 ? (
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 8 }}>
            Unable to load data
          </div>
          <div style={{ color: '#64748B', fontSize: 13.5, marginBottom: 18 }}>
            {lastError}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => apiClient.role && loadAll(apiClient.role)}
            >
              Retry
            </button>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Back to Login
            </button>
          </div>
        </div>
      ) : selectedProfile ? (
        <ProfileDetailPage
          profile={selectedProfile}
          fullAccess={false}
          isSharedProfile={selectedFromShared}
          onBack={() => {
            setSelectedProfileId(null);
            setSelectedFromShared(false);
          }}
        />
      ) : role === 'VISITOR' || activeTab === 'dashboard' ? (
        <DashboardPage
          onSelectProfile={(p) => {
            setSelectedFromShared(false);
            setSelectedProfileId(p.backendId);
          }}
        />
      ) : activeTab === 'shared' ? (
        <AdminSharedPage
          onSelectProfile={(p) => {
            setSelectedFromShared(true);
            setSelectedProfileId(p.backendId);
          }}
        />
      ) : activeTab === 'profile' ? (
        <MyProfilePage onToast={showToast} />
      ) : activeTab === 'payment' ? (
        <PaymentPage onToast={showToast} />
      ) : activeTab === 'notifications' ? (
        <NotificationsPage />
      ) : activeTab === 'info' ? (
        <InfoPage
          onOpenPrivacy={() => setActiveTab('privacy')}
          onOpenTerms={() => setActiveTab('terms')}
        />
      ) : activeTab === 'terms' ? (
        <TermsAndConditionsPage onBack={() => setActiveTab('info')} />
      ) : (
        <PrivacyPolicyPage onBack={() => setActiveTab('info')} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </AppShell>
  );
};

export const App: React.FC = () => (
  <StoreProvider>
    <AppContent />
  </StoreProvider>
);

export default App;
