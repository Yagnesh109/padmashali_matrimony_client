import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FileText, Shield } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useLanguage } from '../services/i18n';

export const ConsentPage: React.FC<{
  onAccepted: () => void;
  onLogout?: () => void;
}> = ({ onAccepted }) => {
  const { tr } = useLanguage();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingLegal, setLoadingLegal] = useState(true);
  const [termsText, setTermsText] = useState('');
  const [privacyText, setPrivacyText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .getPublicLegal()
      .then((data) => {
        if (!active) return;
        const terms = String(data.terms_and_conditions || '').trim();
        const privacy = String(data.privacy_policy || '').trim();
        if (terms) setTermsText(terms);
        if (privacy) setPrivacyText(privacy);
      })
      .catch(() => {
        // Fallback to default content below if fetch fails
      })
      .finally(() => {
        if (active) setLoadingLegal(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAccept = async () => {
    if (!checked || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.acceptTerms();
      onAccepted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept terms');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="sky-gradient-bg"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div className="card" style={{ maxWidth: 560, width: '100%', padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <FileText size={24} color="#0284C7" />
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#0C4A6E' }}>
            {tr('Terms & Conditions')}
          </h2>
        </div>

        <div
          style={{
            background: '#F4FAFF',
            border: '1px solid #BAE6FD',
            borderRadius: 12,
            padding: 14,
            maxHeight: 280,
            overflowY: 'auto',
            fontSize: 13.5,
            lineHeight: 1.6,
            color: '#334155',
            marginBottom: 16,
          }}
        >
          {loadingLegal ? (
            <div style={{ color: '#64748B', padding: '12px 0' }}>
              {tr('Loading Terms & Conditions...')}
            </div>
          ) : termsText ? (
            <div style={{ whiteSpace: 'pre-wrap' }}>{termsText}</div>
          ) : (
            <>
              <p style={{ marginTop: 0 }}>
                Welcome to <strong>Namo Matrimony</strong>. By accessing and using this platform, you agree to the following terms:
              </p>
              <ul style={{ paddingLeft: 18, margin: 0 }}>
                <li>All profile details and documents provided are accurate and genuine.</li>
                <li>Contact details and photos shared here are strictly for genuine matrimonial purposes.</li>
                <li>Misuse, harassment, or sharing member information with unauthorized third parties is prohibited.</li>
                <li>Membership fees paid are non-refundable and subject to platform guidelines.</li>
              </ul>
            </>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="#0284C7" />
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0C4A6E' }}>
              {tr('Privacy Policy')}
            </h3>
          </div>
          <a
            href={`${apiClient.baseUrl}/privacy-policy`}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12.5,
              fontWeight: 600,
              color: '#0284C7',
              textDecoration: 'none',
            }}
          >
            <span>{tr('View Privacy Policy')}</span>
            <ExternalLink size={13} />
          </a>
        </div>

        <div
          style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: 12,
            maxHeight: 160,
            overflowY: 'auto',
            fontSize: 12.5,
            lineHeight: 1.55,
            color: '#475569',
            marginBottom: 16,
          }}
        >
          {loadingLegal ? (
            <div style={{ color: '#64748B', padding: '8px 0' }}>
              {tr('Loading Privacy Policy...')}
            </div>
          ) : privacyText ? (
            <div style={{ whiteSpace: 'pre-wrap' }}>{privacyText}</div>
          ) : (
            <div>
              {tr('Your profile information and biodata are used solely to facilitate genuine matrimonial matchmaking within the community. We do not sell or share your personal data with third-party advertisers.')}
            </div>
          )}
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 14,
            fontWeight: 500,
            cursor: 'pointer',
            marginBottom: 16,
          }}
        >
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            style={{ width: 18, height: 18 }}
          />
          <span>I have read and agree to the Terms & Conditions and Privacy Policy.</span>
        </label>

        {error && (
          <div style={{ color: '#DC2626', fontSize: 13, marginBottom: 12 }}>{error}</div>
        )}

        <button
          type="button"
          className="btn btn-primary"
          disabled={!checked || busy}
          onClick={handleAccept}
          style={{ width: '100%' }}
        >
          <CheckCircle2 size={17} />
          <span>{busy ? '...' : tr('Continue')}</span>
        </button>
      </div>
    </div>
  );
};
