import React from 'react';
import { Calendar } from 'lucide-react';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';

export const PaymentPage: React.FC<{
  onToast?: (msg: string) => void;
}> = () => {
  const { tr } = useLanguage();
  const { subscription } = useStore();

  const isActive = subscription.status === 'ACTIVE';
  const isExpiringSoon = subscription.status === 'EXPIRING_SOON';
  const isExpired = subscription.status === 'EXPIRED';
  const progress =
    subscription.status !== 'EXPIRED'
      ? Math.max(
          0.05,
          Math.min(
            1,
            1 - subscription.daysRemaining / Math.max(1, subscription.totalDays)
          )
        )
      : 1;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#0F172A' }}>
        {tr('Subscription')}
      </h2>

      {/* Subscription Timeline Card */}
      <div
        style={{
          padding: 20,
          background: '#E0F2FE',
          borderRadius: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
            {tr(subscription.planName || 'Membership Plan')}
          </div>
          <span
            style={{
              padding: '4px 12px',
              borderRadius: 14,
              background: isActive ? '#5CB85C' : isExpiringSoon ? '#D97706' : '#EF4444',
              color: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {isActive ? tr('Active') : isExpiringSoon ? tr('Expiring Soon') : tr('Expired')}
          </span>
        </div>

        <div style={{ fontSize: 13.5, color: '#334155', fontWeight: 600 }}>
          {subscription.daysRemaining > 0
            ? `${subscription.daysRemaining} ${tr('days remaining')}`
            : tr('Your Subscription is Expired')}
        </div>

        <div style={{ height: 8, borderRadius: 999, background: '#ffffff', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${Math.round(progress * 100)}%`,
              background: subscription.status === 'EXPIRED' ? '#EF4444' : '#0C4A6E',
              borderRadius: 999,
            }}
          />
        </div>
      </div>

      {/* Start Date & Expiry Date Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
        <div
          className="card"
          style={{
            padding: '14px 16px',
            border: '1px solid #BAE6FD',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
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
              flexShrink: 0,
            }}
          >
            <Calendar size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>
              {tr('Start Date')}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>
              {subscription.startDate}
            </div>
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: '14px 16px',
            border: '1px solid #BAE6FD',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              background: isExpired ? '#FEE2E2' : '#E0F2FE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isExpired ? '#DC2626' : '#0284C7',
              flexShrink: 0,
            }}
          >
            <Calendar size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>
              {tr('Expiry Date')}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>
              {subscription.expiryDate}
            </div>
          </div>
        </div>
      </div>

      {/* Renewal Notice */}
      <p
        style={{
          margin: 0,
          fontSize: 14.5,
          color: '#475569',
          lineHeight: 1.55,
          fontWeight: 500,
        }}
      >
        {tr('If your subscription ends, contact admin and pay the amount to renew your subscription.')}
      </p>
    </div>
  );
};
