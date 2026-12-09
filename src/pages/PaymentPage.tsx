import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiClient } from '../services/apiClient';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';
import type { PaymentRecord } from '../types/models';

const MAROON = '#7C1D3A';

function amountInWords(amountStr: string): string {
  const numeric = parseFloat(amountStr.replace(/[^0-9.]/g, '')) || 0;
  const rupees = Math.round(numeric);
  if (rupees === 0) return 'Rupees Zero Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight',
    'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
    'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy',
    'Eighty', 'Ninety',
  ];
  const twoDigits = (n: number) =>
    n < 20
      ? ones[n]
      : `${tens[Math.floor(n / 10)]}${n % 10 !== 0 ? ` ${ones[n % 10]}` : ''}`.trim();
  const threeDigits = (n: number) =>
    n < 100
      ? twoDigits(n)
      : `${ones[Math.floor(n / 100)]} Hundred${n % 100 !== 0 ? ` ${twoDigits(n % 100)}` : ''}`.trim();

  let n = rupees;
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (crore > 0) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n > 0) parts.push(threeDigits(n));
  return `Rupees ${parts.join(' ').trim()} Only`;
}

export const PaymentPage: React.FC<{
  onToast: (msg: string) => void;
}> = ({ onToast }) => {
  const { tr } = useLanguage();
  const { subscription, payments, currentUser, company: companyInfo } = useStore();
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [selectedBill, setSelectedBill] = useState<PaymentRecord | null>(null);

  const isActive = subscription.status === 'ACTIVE';
  const progress = isActive
    ? Math.max(
        0.05,
        Math.min(
          1,
          1 - subscription.daysRemaining / Math.max(1, subscription.totalDays)
        )
      )
    : 0;

  const handleDownload = async (paymentId: number, receiptNumber: string) => {
    setDownloadingId(paymentId);
    try {
      const blob = await apiClient.downloadReceiptPdf(paymentId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${receiptNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onToast(`Downloaded ${receiptNumber}.pdf`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Failed to download digital bill');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#0F172A' }}>
        {tr('Subscription')}
      </h2>

      {/* Subscription Card */}
      <div
        style={{
          padding: 18,
          background: '#E0F2FE',
          borderRadius: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
            {tr(subscription.planName || '6-Month Standard')}
          </div>
          <span
            style={{
              padding: '4px 12px',
              borderRadius: 14,
              background: isActive ? '#5CB85C' : '#EF4444',
              color: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {isActive ? tr('Active') : tr('Expired')}
          </span>
        </div>

        <div style={{ fontSize: 13, color: '#475569' }}>
          {subscription.daysRemaining > 0
            ? `${subscription.daysRemaining} ${tr('days remaining')}`
            : tr('Membership plan')}
        </div>

        <div style={{ height: 6, borderRadius: 999, background: '#ffffff', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${Math.round(progress * 100)}%`,
              background: '#0C4A6E',
              borderRadius: 999,
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#475569' }}>
          <span>{subscription.startDate}</span>
          <span>{subscription.expiryDate}</span>
        </div>
      </div>

      {/* Payment History */}
      <div style={{ marginTop: 4 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
          {tr('Payment history')}
        </h3>

        {payments.length === 0 ? (
          <div style={{ padding: '20px 0', color: '#64748B', fontSize: 13.5 }}>
            {tr('No payments recorded yet.')}
          </div>
        ) : (
          <div>
            {payments.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: '14px 0',
                  borderBottom: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                    ₹{p.amount.toFixed(2)} · {p.paymentMode}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                    {p.receiptNumber} · {p.paymentDate}
                  </div>
                  <div style={{ fontSize: 12, color: p.billGenerated ? '#16A34A' : '#D97706', marginTop: 3 }}>
                    {p.billGenerated
                      ? tr('Payment is completed. Digital bill is available.')
                      : tr('Payment is completed. Digital bill is not available.')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBill(p)}
                  disabled={!p.billGenerated || downloadingId === p.id}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 999,
                    border: p.billGenerated ? '1px solid #BAE6FD' : 0,
                    background: p.billGenerated ? '#E0F2FE' : '#F1F5F9',
                    color: p.billGenerated ? '#0284C7' : '#94A3B8',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: p.billGenerated ? 'pointer' : 'not-allowed',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {downloadingId === p.id ? '...' : tr('View Bill')}
                </button>
              </div>
            ))}
          </div>
        )}

        <p style={{ marginTop: 14, fontSize: 12, color: '#64748B' }}>
          {tr('Payments are recorded offline by Admin. Digital bills are available above.')}
        </p>
      </div>

      {selectedBill && (
        <div
          onClick={() => setSelectedBill(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 90,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            overflowY: 'auto',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 560,
              background: '#F8FAFC',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Modal AppBar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                background: '#FFFFFF',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 15, color: '#0F172A' }}>
                Receipt • {selectedBill.receiptNumber}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!selectedBill.billGenerated || selectedBill.status.toUpperCase() !== 'PAID' || downloadingId === selectedBill.id}
                  onClick={() => handleDownload(selectedBill.id, selectedBill.receiptNumber)}
                  style={{ padding: '6px 12px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Download size={15} />
                  <span>{downloadingId === selectedBill.id ? 'Downloading...' : 'Download PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBill(null)}
                  style={{
                    background: 'none',
                    border: 0,
                    cursor: 'pointer',
                    color: '#475569',
                    padding: 4,
                    display: 'flex',
                  }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Receipt Card Body */}
            <div style={{ padding: 16, overflowY: 'auto' }}>
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: 16,
                  border: '1px solid #E2E8F0',
                  overflow: 'hidden',
                }}
              >
                <div style={{ height: 6, background: MAROON }} />
                <div style={{ padding: 20 }}>
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: MAROON }}>
                        Padmashali Matrimony
                      </div>
                      <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                        Trusted matchmaking for the community
                      </div>
                      {companyInfo.phone && (
                        <div style={{ fontSize: 11, color: '#64748B' }}>
                          Contact: {companyInfo.phone}
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: 0.6, color: '#64748B' }}>
                        PAYMENT RECEIPT
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A', marginTop: 2 }}>
                        {selectedBill.receiptNumber}
                      </div>
                    </div>
                  </div>

                  <hr style={{ border: 0, borderTop: '1px solid #E2E8F0', margin: '14px 0' }} />

                  {/* Info Boxes */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ padding: 10, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748B', letterSpacing: 0.5 }}>
                        MEMBER PROFILE
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                        {companyInfo.companyName || 'Padmashali Matrimony'}
                      </div>
                      {companyInfo.address && (
                        <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                          {companyInfo.address}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: 10, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748B', letterSpacing: 0.5 }}>
                        RECEIVED FROM
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                        {currentUser?.fullName || 'Member'}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                        Payer / Customer
                      </div>
                    </div>
                  </div>

                  {/* Description / Amount Table */}
                  <div
                    style={{
                      marginTop: 16,
                      padding: '8px 10px',
                      background: '#F8FAFC',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#64748B',
                    }}
                  >
                    <span>DESCRIPTION</span>
                    <span>AMOUNT</span>
                  </div>
                  <div
                    style={{
                      padding: '12px 10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: '1px solid #E2E8F0',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                        Matrimony Premium Subscription
                      </div>
                      <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                        Period: {selectedBill.subscriptionStart} to {selectedBill.subscriptionExpiry}
                      </div>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
                      ₹{selectedBill.amount}
                    </div>
                  </div>

                  {/* Bill Rows */}
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
                    {[
                      ['Payment Date', selectedBill.paymentDate],
                      ['Payment Mode', selectedBill.paymentMode],
                      ['Transaction Ref', selectedBill.transactionReference || '—'],
                      ['Valid Until', selectedBill.subscriptionExpiry],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>{k}</span>
                        <span style={{ fontWeight: 600, color: '#0F172A' }}>{v}</span>
                      </div>
                    ))}
                  </div>

                  {/* Amount in words */}
                  <div
                    style={{
                      marginTop: 12,
                      padding: 12,
                      background: '#F8FAFC',
                      borderRadius: 10,
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ fontSize: 10.5, color: '#64748B' }}>Amount in words</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                      {amountInWords(String(selectedBill.amount))}
                    </div>
                  </div>

                  {/* Total Paid Banner */}
                  <div
                    style={{
                      marginTop: 12,
                      padding: '12px 14px',
                      background: MAROON,
                      borderRadius: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      color: '#FFFFFF',
                    }}
                  >
                    <span style={{ fontSize: 11.5, fontWeight: 700 }}>
                      {selectedBill.status.toUpperCase() === 'PAID' ? 'TOTAL PAID' : 'AMOUNT DUE'}
                    </span>
                    <span style={{ fontSize: 16, fontWeight: 800 }}>
                      ₹{selectedBill.amount}
                    </span>
                  </div>

                  {/* QR + Signature */}
                  <div
                    style={{
                      marginTop: 22,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                    }}
                  >
                    <div style={{ textAlign: 'center' }}>
                      <QRCodeSVG
                        size={76}
                        value={`Receipt No: ${selectedBill.receiptNumber}\nAmount Paid: ${selectedBill.amount}\nDate: ${selectedBill.paymentDate}\nReceiver: Padmashali Matrimony (${companyInfo.companyName})\nPaid By: ${currentUser?.fullName || 'Member'}\nStatus: ${selectedBill.status}`}
                      />
                      <div style={{ fontSize: 9.5, color: '#64748B', marginTop: 4 }}>
                        Scan to verify
                      </div>
                    </div>
                    <div style={{ width: 145, textAlign: 'center' }}>
                      {companyInfo.signatureUrl ? (
                        <img
                          src={
                            companyInfo.signatureUrl.startsWith('http') ||
                            companyInfo.signatureUrl.startsWith('data:')
                              ? companyInfo.signatureUrl
                              : `${apiClient.baseUrl}${companyInfo.signatureUrl.startsWith('/') ? '' : '/'}${companyInfo.signatureUrl}`
                          }
                          alt="Authorized Signatory"
                          style={{ maxHeight: 40, maxWidth: '100%', objectFit: 'contain', marginBottom: 4 }}
                        />
                      ) : (
                        <div style={{ height: 28 }} />
                      )}
                      <div style={{ borderTop: '1px solid #0F172A', paddingTop: 4, fontSize: 11, color: '#0F172A', fontWeight: 700 }}>
                        Authorized Signatory
                      </div>
                      <div style={{ fontSize: 10, color: '#64748B' }}>
                        Padmashali Matrimony
                      </div>
                    </div>
                  </div>

                  <hr style={{ border: 0, borderTop: '1px solid #E2E8F0', margin: '18px 0 12px' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, color: '#64748B', gap: 8 }}>
                    <span>Generated by Padmashali Matrimony Admin</span>
                    <span>
                      Generated on:{' '}
                      {new Date().toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div style={{ marginTop: 10, textAlign: 'center', fontSize: 10, color: '#64748B' }}>
                    This is a computer-generated receipt and does not require a signature. Fees once paid are non-refundable.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
