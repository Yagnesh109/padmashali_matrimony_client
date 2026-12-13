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

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#475569', fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={14} />
            {subscription.startDate}
          </span>
          <span>{subscription.expiryDate}</span>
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
