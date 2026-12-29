import React from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  Play,
  Shield,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';

export const NotificationsPage: React.FC = () => {
  const { tr } = useLanguage();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useStore();
  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 20, color: '#0C4A6E' }}>{tr('Notifications')}</h2>
        {hasUnread && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => markAllNotificationsRead()}
            style={{ fontSize: 12.5, padding: '7px 12px' }}
          >
            <CheckCheck size={15} />
            <span>{tr('Mark all read')}</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card" style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
          {tr('No notifications yet.')}
        </div>
      ) : (
        notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => !n.isRead && markNotificationRead(n.id)}
            className="card"
            style={{
              padding: 14,
              background: n.isRead ? '#ffffff' : '#F0F9FF',
              borderColor: n.isRead ? '#E2E8F0' : '#7DD3FC',
              cursor: n.isRead ? 'default' : 'pointer',
              display: 'flex',
              gap: 12,
              alignItems: 'flex-start',
            }}
          >
            <Bell size={18} color={n.isRead ? '#94A3B8' : '#0284C7'} style={{ marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: n.isRead ? 600 : 700, fontSize: 14 }}>{n.title}</div>
              <div style={{ fontSize: 13, color: '#475569', marginTop: 3 }}>{n.message}</div>
              <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 4 }}>{n.createdAt}</div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

const extractYouTubeVideoId = (rawUrl: string): string | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    let candidate: string | null = null;
    if (host === 'youtu.be' || host === 'www.youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] || null;
    } else if (
      host.endsWith('youtube.com') ||
      host.endsWith('youtube-nocookie.com')
    ) {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v');
      } else if (
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        candidate = parsed.pathname.split('/').filter(Boolean)[1] || null;
      }
    }
    if (candidate && /^[a-zA-Z0-9_-]{6,20}$/.test(candidate)) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
};

export const InfoPage: React.FC<{ onOpenPrivacy?: () => void; onOpenTerms?: () => void }> = ({
  onOpenPrivacy,
  onOpenTerms,
}) => {
  const { tr } = useLanguage();
  const { company } = useStore();

  const contactName = company.companyName || 'Venkatesh Donta';
  const contactPhone = company.phone || '9028724449';
  const contactAddress = company.address || 'Solapur';
  const adminContacts =
    company.adminContacts && company.adminContacts.length > 0
      ? company.adminContacts
      : [{ name: contactName, phone: contactPhone }];
  const youtubeVideoId = extractYouTubeVideoId(company.applicationWorkingVideoUrl || '');
  const youtubeWatchUrl = youtubeVideoId
    ? `https://www.youtube.com/watch?v=${youtubeVideoId}`
    : '';

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Namo Matrimony Hero & Contact Card */}
      <div
        className="card"
        style={{
          border: '1px solid #BAE6FD',
          boxShadow: '0 4px 16px rgba(2, 132, 199, 0.08)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #E0F2FE 0%, #F0F9FF 100%)',
            borderBottom: '1px solid #BAE6FD',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#0C4A6E', lineHeight: 1.2 }}>
              {tr('Namo Matrimony')}
            </div>
            <div style={{ fontSize: 12, color: '#0369A1', fontWeight: 600, marginTop: 2 }}>
              {contactAddress}
            </div>
          </div>
          <span
            style={{
              background: '#FFFFFF',
              borderRadius: 999,
              border: '1px solid #BAE6FD',
              padding: '4px 11px',
              fontSize: 11.5,
              fontWeight: 700,
              color: '#0284C7',
              flexShrink: 0,
            }}
          >
            v1.0.0
          </span>
        </div>

        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {adminContacts.map((admin, idx) => (
            <React.Fragment key={`${admin.name}-${admin.phone}-${idx}`}>
              {idx > 0 && <hr className="dashed-divider" />}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: '4px 0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: '#F0F9FF',
                      border: '1px solid #BAE6FD',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#0284C7',
                      flexShrink: 0,
                    }}
                  >
                    <Phone size={17} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>
                      {adminContacts.length > 1 ? `${tr('Admin')} ${idx + 1}` : tr('Name')}
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                      {admin.name || '—'}
                    </div>
                    {admin.phone && (
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0284C7', marginTop: 1 }}>
                        {admin.phone}
                      </div>
                    )}
                  </div>
                </div>
                {admin.phone && (
                  <a
                    href={`tel:${admin.phone.trim()}`}
                    aria-label={`Call ${admin.name || admin.phone}`}
                    className="btn btn-outline"
                    style={{
                      width: 38,
                      height: 38,
                      padding: 0,
                      borderRadius: 999,
                      textDecoration: 'none',
                      flexShrink: 0,
                    }}
                  >
                    <Phone size={16} />
                  </a>
                )}
              </div>
            </React.Fragment>
          ))}

          <hr className="dashed-divider" />

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: '#F0F9FF',
                border: '1px solid #BAE6FD',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0284C7',
                flexShrink: 0,
              }}
            >
              <MapPin size={18} />
            </div>
            <div>
              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{tr('Address')}</div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A' }}>{contactAddress}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Terms & Privacy 2-Column Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
        <button
          type="button"
          onClick={onOpenTerms}
          className="card"
          style={{
            width: '100%',
            border: '1px solid #BAE6FD',
            boxShadow: '0 2px 10px rgba(2, 132, 199, 0.05)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            justifyContent: 'space-between',
            gap: 14,
            cursor: onOpenTerms ? 'pointer' : 'default',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: '#E0F2FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0284C7',
              }}
            >
              <FileText size={18} />
            </div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 12,
                fontWeight: 700,
                color: '#0284C7',
              }}
            >
              <Eye size={14} />
              <span>{tr('View')}</span>
            </span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', lineHeight: 1.3 }}>
            {tr('Terms & Conditions')}
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenPrivacy}
          className="card"
          style={{
            width: '100%',
            border: '1px solid #BAE6FD',
            boxShadow: '0 2px 10px rgba(2, 132, 199, 0.05)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            justifyContent: 'space-between',
            gap: 14,
            cursor: onOpenPrivacy ? 'pointer' : 'default',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: '#E0F2FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0284C7',
              }}
            >
              <Shield size={18} />
            </div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 12,
                fontWeight: 700,
                color: '#0284C7',
              }}
            >
              <Eye size={14} />
              <span>{tr('View')}</span>
            </span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', lineHeight: 1.3 }}>
            {tr('Privacy Policy')}
          </div>
        </button>
      </div>

      {youtubeVideoId && (
        <a
          href={youtubeWatchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="card"
          style={{
            display: 'block',
            textDecoration: 'none',
            border: '1px solid #BAE6FD',
            boxShadow: '0 4px 14px rgba(2, 132, 199, 0.06)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #E0F2FE 0%, #F0F9FF 100%)',
              borderBottom: '1px solid #BAE6FD',
              padding: '13px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <span style={{ fontSize: 15.5, fontWeight: 800, color: '#0C4A6E' }}>
              {tr('Application Working')}
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: '#FFFFFF',
                borderRadius: 999,
                border: '1px solid #BAE6FD',
                padding: '4px 11px',
                fontSize: 11.5,
                fontWeight: 700,
                color: '#0284C7',
                flexShrink: 0,
              }}
            >
              {tr('Watch Video')}
              <ExternalLink size={12} />
            </span>
          </div>
          <div style={{ padding: 14 }}>
            <div
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '16 / 9',
                borderRadius: 12,
                overflow: 'hidden',
                background: '#0F172A',
              }}
            >
              <img
                src={`https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`}
                alt={tr('Application Working')}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(15, 23, 42, 0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: '50%',
                    background: 'rgba(220, 38, 38, 0.92)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 22px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <Play size={26} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 3 }} />
                </div>
              </div>
            </div>
          </div>
        </a>
      )}

      {/* Made with Bitnology */}
      <div
        className="card"
        style={{
          padding: '16px 20px',
          border: '1px solid #E2E8F0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          color: '#64748B',
          fontSize: 12.5,
        }}
      >
        <span style={{ fontWeight: 500 }}>{tr('Made with')}</span>
        <img
          src="/images/bitnology_logo.png"
          alt="Bitnology"
          style={{ height: 42, objectFit: 'contain' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6, justifyContent: 'center' }}>
          <a
            href="mailto:bitnology01@gmail.com"
            title="bitnology01@gmail.com"
            aria-label="Email Bitnology"
            className="btn btn-outline"
            style={{
              width: 40,
              height: 40,
              padding: 0,
              borderRadius: 999,
              textDecoration: 'none',
            }}
          >
            <Mail size={18} />
          </a>
          <a
            href={company.bitnologyUrl?.trim() || 'https://bitnology.in'}
            target="_blank"
            rel="noreferrer"
            title={company.bitnologyUrl?.trim() || 'https://bitnology.in'}
            aria-label="Bitnology Website"
            className="btn btn-outline"
            style={{
              width: 40,
              height: 40,
              padding: 0,
              borderRadius: 999,
              textDecoration: 'none',
            }}
          >
            <Globe size={18} />
          </a>
        </div>
      </div>
    </div>
  );
};

export const TermsAndConditionsPage: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { tr } = useLanguage();
  const { company } = useStore();

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {onBack && (
        <div>
          <button type="button" className="btn btn-outline" onClick={onBack} style={{ padding: '8px 14px' }}>
            <ArrowLeft size={16} />
            <span>{tr('Back')}</span>
          </button>
        </div>
      )}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 18,
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 12px rgba(2, 132, 199, 0.05)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: '#E0F2FE',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <FileText size={18} color="#0284C7" />
          <span style={{ fontSize: 16, fontWeight: 800, color: '#0F172A' }}>
            {tr('Terms & Conditions')}
          </span>
        </div>
        <div
          style={{
            padding: 18,
            fontSize: 14,
            lineHeight: 1.7,
            color: '#334155',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {company.termsAndConditions?.trim() ? (
            <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {company.termsAndConditions.trim()}
            </div>
          ) : (
            <>
              <div>
                {tr('Accounts are created and verified by Namo Matrimony Admin. Subscriptions grant matchmaking access for the agreed period. Profile photos and family details are strictly confidential.')}
              </div>
              <div style={{ fontWeight: 600, color: '#0F172A' }}>
                {tr('Upon mutual acceptance between the Bride and Groom, the Groom is required to pay ₹11,000 and the Bride is required to pay ₹5,000 to the Admin as a matchmaking facilitation fee.')}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { tr } = useLanguage();
  const { currentUser, company } = useStore();

  const cleanUserName = currentUser?.fullName?.trim() || 'Valued Member';
  const initial = cleanUserName[0].toUpperCase();
  const browserUrl = `${apiClient.baseUrl}/privacy-policy?user=${encodeURIComponent(cleanUserName)}`;

  const rawPolicy = (company.privacyPolicy || '').trim();
  const sanitizedPolicy =
    company.companyName && company.companyName !== 'Namo Matrimony'
      ? rawPolicy.replaceAll(company.companyName, 'Namo Matrimony')
      : rawPolicy;

  const fallbackSections: { heading: string | null; lines: string[] }[] = [
    {
      heading: '1. Information We Collect',
      lines: [
        'Namo Matrimony collects personal, family, educational, career, and contact details that you provide during registration and profile updates.',
      ],
    },
    {
      heading: '2. How We Use Your Information',
      lines: [
        'Your profile information and biodata are used solely to facilitate genuine matrimonial matchmaking within the community. We do not sell or share your personal data with third-party advertisers.',
      ],
    },
    {
      heading: '3. Data Protection & Contact',
      lines: [
        'For any account updates, deletion requests, or privacy questions, please contact the Namo Matrimony admin team listed on the Info page.',
      ],
    },
  ];

  const parsedSections: { heading: string | null; lines: string[] }[] = sanitizedPolicy
    ? sanitizedPolicy
        .split('\n\n')
        .map((b) => b.trim())
        .filter(Boolean)
        .map((block) => {
          const lines = block
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          if (lines.length === 0) return null;
          if (lines[0].startsWith('Privacy Policy') && lines.length === 1) return null;
          const isNumbered = /^\d+\.\s+/.test(lines[0]) && lines.length > 1;
          return isNumbered
            ? { heading: lines[0], lines: lines.slice(1) }
            : { heading: null, lines };
        })
        .filter((s): s is { heading: string | null; lines: string[] } => s !== null)
    : fallbackSections;

  return (
    <div
      style={{
        maxWidth: 760,
        margin: '0 auto',
        background: '#FFFFFF',
        borderRadius: 16,
        border: '1px solid #DADCE0',
        overflow: 'hidden',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 20px',
          borderBottom: '1px solid #DADCE0',
          background: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: '50%',
              background: '#1A73E8',
              display: 'inline-block',
            }}
          />
          <span
            style={{
              fontSize: 17,
              fontWeight: 600,
              color: '#202124',
              letterSpacing: -0.2,
            }}
          >
            Namo Matrimony
          </span>
        </div>
        <a
          href={browserUrl}
          target="_blank"
          rel="noreferrer"
          title={tr('Open in Browser')}
          aria-label={tr('Open in Browser')}
          style={{
            color: '#1A73E8',
            display: 'inline-flex',
            alignItems: 'center',
            padding: 4,
            textDecoration: 'none',
          }}
        >
          <ExternalLink size={18} />
        </a>
      </div>

      {/* Google-style Hero Header */}
      <div
        style={{
          background: '#F8F9FA',
          padding: '24px 20px',
          borderBottom: '1px solid #DADCE0',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 14px 5px 6px',
            background: '#FFFFFF',
            borderRadius: 999,
            border: '1px solid #DADCE0',
            marginBottom: 18,
          }}
        >
          <span
            style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: '#1A73E8',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {initial}
          </span>
          <span style={{ fontSize: 13, color: '#5F6368' }}>
            Prepared for <strong style={{ color: '#202124', fontWeight: 600 }}>{cleanUserName}</strong>
          </span>
        </div>

        <div
          style={{
            color: '#1A73E8',
            fontSize: 11.5,
            fontWeight: 700,
            letterSpacing: 0.8,
            marginBottom: 6,
          }}
        >
          PRIVACY &amp; TERMS
        </div>

        <h2
          style={{
            margin: 0,
            color: '#202124',
            fontSize: 28,
            fontWeight: 500,
            letterSpacing: -0.5,
          }}
        >
          {tr('Privacy Policy')}
        </h2>

        <p
          style={{
            margin: '10px 0 0',
            color: '#5F6368',
            fontSize: 14.5,
            lineHeight: 1.55,
          }}
        >
          When you use Namo Matrimony, you&apos;re trusting us with your information. We understand this is a big responsibility and work hard to protect your data.
        </p>
      </div>

      {/* Policy Sections */}
      <div style={{ padding: '8px 20px 32px' }}>
        {parsedSections.map((sec, idx) => (
          <div
            key={idx}
            style={{
              padding: '18px 0',
              borderBottom: idx < parsedSections.length - 1 ? '1px solid #DADCE0' : 'none',
            }}
          >
            {sec.heading && (
              <h3
                style={{
                  margin: '0 0 8px',
                  fontSize: 17,
                  fontWeight: 600,
                  color: '#202124',
                }}
              >
                {sec.heading}
              </h3>
            )}
            {sec.lines.map((line, li) => (
              <p
                key={li}
                style={{
                  margin: li === 0 ? 0 : '8px 0 0',
                  fontSize: 14.5,
                  lineHeight: 1.6,
                  color: '#3C4043',
                }}
              >
                {line}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
