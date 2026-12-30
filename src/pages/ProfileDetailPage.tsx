import React, { useState } from 'react';
import { ArrowLeft, Check, FileText, Phone, User, X } from 'lucide-react';
import type { ProfileModel } from '../types/models';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';
import { FullScreenGalleryModal } from '../components/Common';

const InfoSection: React.FC<{
  title: string;
  rows: [string, string][];
}> = ({ title, rows }) => {
  const { tr } = useLanguage();
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div
        style={{
          padding: '12px 16px',
          background: 'rgba(224, 242, 254, 0.55)',
          borderBottom: '1px solid #BAE6FD',
          fontWeight: 800,
          fontSize: 13.5,
          letterSpacing: 0.4,
          color: '#0C4A6E',
        }}
      >
        {tr(title).toUpperCase()}
      </div>
      <div style={{ padding: '4px 16px' }}>
        {rows.map(([k, v], i) => (
          <React.Fragment key={k}>
            {i > 0 && <hr className="dashed-divider" />}
            <div
              style={{
                display: 'flex',
                gap: 12,
                padding: '11px 0',
                fontSize: 13.5,
              }}
            >
              <div style={{ flex: 2, color: '#64748B' }}>{tr(k)}</div>
              <div style={{ flex: 3, fontWeight: 700, color: '#0F172A', wordBreak: 'break-word' }}>
                {v.trim() || '—'}
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export const ProfileDetailPage: React.FC<{
  profile: ProfileModel;
  onBack: () => void;
  fullAccess?: boolean;
  isSharedProfile?: boolean;
}> = ({ profile, onBack, fullAccess = false, isSharedProfile = false }) => {
  const { tr } = useLanguage();
  const { role, company, sharedProfileResponses, respondSharedProfile } = useStore();
  const [gallery, setGallery] = useState<{ images: string[]; index: number; title: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<'ACCEPTED' | 'REJECTED' | null>(null);
  const [isSubmittingResponse, setIsSubmittingResponse] = useState(false);
  const [responseError, setResponseError] = useState<string | null>(null);

  const shareMeta = isSharedProfile ? sharedProfileResponses[profile.backendId] : undefined;

  const handleConfirmResponse = async () => {
    if (!shareMeta || !confirmAction || isSubmittingResponse) return;
    setIsSubmittingResponse(true);
    setResponseError(null);
    try {
      await respondSharedProfile(shareMeta.shareId, confirmAction);
      setConfirmAction(null);
    } catch (err) {
      setResponseError(err instanceof Error ? err.message : 'Failed to save response');
    } finally {
      setIsSubmittingResponse(false);
    }
  };

  const contactPhone = company.phone || '9028724449';
  const thumbSource =
    profile.thumbnailPhotos && profile.thumbnailPhotos.length > 0
      ? profile.thumbnailPhotos
      : profile.photos;
  const biodataPhoto = profile.photos[0] || '';
  const galleryPhotos = profile.photos.length > 1 ? profile.photos.slice(1) : [];
  const galleryThumbs = thumbSource.length > 1 ? thumbSource.slice(1) : galleryPhotos;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 820, margin: '0 auto' }}>
      <div>
        <button type="button" className="btn btn-outline" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>{tr('Back')}</span>
        </button>
      </div>

      {/* Photo Gallery Card */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div
          onClick={() =>
            galleryPhotos.length > 0 &&
            setGallery({ images: galleryPhotos, index: 0, title: profile.fullName })
          }
          style={{
            height: 290,
            background: '#E0F2FE',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: galleryPhotos.length > 0 ? 'pointer' : 'default',
            position: 'relative',
          }}
        >
          {galleryThumbs[0] ? (
            <img
              src={galleryThumbs[0]}
              alt={profile.fullName}
              style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#F4FAFF' }}
            />
          ) : (
            <User size={96} color="#0284C7" style={{ opacity: 0.45 }} />
          )}
          {galleryPhotos.length > 1 && (
            <span
              style={{
                position: 'absolute',
                bottom: 12,
                right: 12,
                background: 'rgba(15, 23, 42, 0.72)',
                color: '#fff',
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              1 / {galleryPhotos.length} Photos
            </span>
          )}
        </div>

        <div style={{ padding: 18 }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0F172A' }}>
            {profile.fullName}
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            <span style={{ padding: '4px 12px', borderRadius: 999, background: '#E0F2FE', color: '#0284C7', fontSize: 12.5, fontWeight: 600 }}>
              {profile.age} {tr('yrs')}
            </span>
            {profile.height && (
              <span style={{ padding: '4px 12px', borderRadius: 999, background: '#E0F2FE', color: '#0284C7', fontSize: 12.5, fontWeight: 600 }}>
                {profile.height}
              </span>
            )}
            {profile.maritalStatus && (
              <span style={{ padding: '4px 12px', borderRadius: 999, background: '#E0F2FE', color: '#0284C7', fontSize: 12.5, fontWeight: 600 }}>
                {profile.maritalStatus}
              </span>
            )}
          </div>
        </div>
      </div>

      <InfoSection
        title="1. Basic Details"
        rows={[
          ['Name', profile.fullName],
          ['Gender', profile.role === 'BRIDE' ? 'Female' : 'Male'],
          ['Date of Birth', profile.dob ? `${profile.dob} (${profile.age} yrs)` : `${profile.age} yrs`],
          ['Height', profile.height],
          ['Marital Status', profile.maritalStatus],
          ['Mother Tongue', profile.motherTongue],
          ['Known Languages', profile.knownLanguages],
        ]}
      />

      <InfoSection
        title="2. Community"
        rows={[
          ['Religion', profile.religion],
          ['Caste', profile.caste],
          ['Gotra', profile.gotra],
        ]}
      />

      <InfoSection
        title="3. Horoscope"
        rows={[
          ['Time of Birth', profile.timeOfBirth],
          ['Place of Birth', profile.placeOfBirth],
          ['Rashi', profile.rashi],
        ]}
      />

      <InfoSection
        title="4. Education & Career"
        rows={[
          ['Qualification', profile.education],
          ['Occupation', profile.occupation],
          ['Income', profile.annualIncome],
        ]}
      />

      {fullAccess && biodataPhoto && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '12px 16px',
              background: 'rgba(224, 242, 254, 0.55)',
              borderBottom: '1px solid #BAE6FD',
              fontWeight: 800,
              fontSize: 13.5,
              color: '#0C4A6E',
            }}
          >
            {tr('Biodata').toUpperCase()}
          </div>
          <div
            onClick={() =>
              setGallery({ images: [biodataPhoto], index: 0, title: tr('Biodata') })
            }
            style={{
              padding: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 66,
                height: 86,
                borderRadius: 10,
                background: '#E0F2FE',
                border: '1px solid #BAE6FD',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FileText size={28} color="#0284C7" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>{tr('Biodata Document')}</div>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 3 }}>
                {tr('Tap to view full screen')}
              </div>
            </div>
            <FileText size={20} color="#0284C7" />
          </div>
        </div>
      )}

      {profile.kundliUrl && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '12px 16px',
              background: 'rgba(224, 242, 254, 0.55)',
              borderBottom: '1px solid #BAE6FD',
              fontWeight: 800,
              fontSize: 13.5,
              color: '#0C4A6E',
            }}
          >
            {tr('Kundli').toUpperCase()}
          </div>
          <div
            onClick={() =>
              setGallery({ images: [profile.kundliUrl], index: 0, title: tr('Kundli') })
            }
            style={{
              padding: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 66,
                height: 86,
                borderRadius: 10,
                background: '#E0F2FE',
                border: '1px solid #BAE6FD',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FileText size={28} color="#0284C7" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>{tr('Kundli Image')}</div>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 3 }}>
                {tr('Tap to view full screen')}
              </div>
            </div>
            <FileText size={20} color="#0284C7" />
          </div>
        </div>
      )}

      <InfoSection
        title="5. Family"
        rows={[
          ['Father', profile.fatherName],
          ['Mother', profile.motherName],
          ['Brothers', profile.brothers],
          ['Brother Details', profile.brotherDetails],
          ['Sisters', profile.sisters],
          ['Sister Details', profile.sisterDetails],
        ]}
      />

      {fullAccess && (
        <InfoSection
          title="6. Contact & Address"
          rows={[
            ['Phone 1', profile.phone],
            ['Phone 2', profile.phone2],
            ['Phone 3', profile.phone3],
            ['Address', profile.addressLine],
            ['City', profile.city],
            ['State', profile.state],
            ['Country', profile.country],
          ]}
        />
      )}

      {!fullAccess && role !== 'VISITOR' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            style={{
              textAlign: 'center',
              fontSize: 13,
              fontWeight: 600,
              color: '#475569',
            }}
          >
            {tr('For more details, contact Admin')}
          </div>
          <a
            href={`tel:${contactPhone.trim()}`}
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '13px 16px',
              fontSize: 15,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <Phone size={18} />
            <span>{tr('Contact Admin')}</span>
          </a>
        </div>
      )}

      {isSharedProfile && shareMeta && (
        <div
          className="card"
          style={{
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {shareMeta.status === 'PENDING' ? (
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setResponseError(null);
                  setConfirmAction('ACCEPTED');
                }}
                style={{
                  flex: 1,
                  minWidth: 140,
                  padding: '12px 16px',
                  fontSize: 15,
                  fontWeight: 700,
                  background: '#16A34A',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 10,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Check size={18} />
                <span>{tr('Accept')}</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setResponseError(null);
                  setConfirmAction('REJECTED');
                }}
                style={{
                  flex: 1,
                  minWidth: 140,
                  padding: '12px 16px',
                  fontSize: 15,
                  fontWeight: 700,
                  background: '#DC2626',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 10,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <X size={18} />
                <span>{tr('Reject')}</span>
              </button>
            </div>
          ) : (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                background: shareMeta.status === 'ACCEPTED' ? '#DCFCE7' : '#FEE2E2',
                border: `1px solid ${shareMeta.status === 'ACCEPTED' ? '#86EFAC' : '#FCA5A5'}`,
                color: shareMeta.status === 'ACCEPTED' ? '#166534' : '#991B1B',
                fontWeight: 700,
                fontSize: 14.5,
                textAlign: 'center',
              }}
            >
              Response recorded : {shareMeta.status === 'ACCEPTED' ? tr('Accepted') : tr('Rejected')}
            </div>
          )}

          <div
            style={{
              fontSize: 13,
              lineHeight: 1.5,
              color: '#334155',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 8,
              padding: '10px 12px',
              textAlign: 'center',
              fontWeight: 600,
            }}
          >
            Click accept if are you interested in profile. Click reject if you don&apos;t like profile.
          </div>
        </div>
      )}

      {confirmAction && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
          onClick={() => !isSubmittingResponse && setConfirmAction(null)}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 400,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F172A' }}>
              {confirmAction === 'ACCEPTED' ? tr('Confirm Accept') : tr('Confirm Reject')}
            </h3>
            <p style={{ margin: 0, fontSize: 14, color: '#475569', lineHeight: 1.5 }}>
              {confirmAction === 'ACCEPTED'
                ? `Are you sure you want to accept ${profile.fullName}'s profile?`
                : `Are you sure you want to reject ${profile.fullName}'s profile?`}
            </p>
            {responseError && (
              <div style={{ fontSize: 13, color: '#DC2626', fontWeight: 600 }}>
                {responseError}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={isSubmittingResponse}
                onClick={() => setConfirmAction(null)}
              >
                {tr('Cancel')}
              </button>
              <button
                type="button"
                className="btn"
                disabled={isSubmittingResponse}
                onClick={handleConfirmResponse}
                style={{
                  background: confirmAction === 'ACCEPTED' ? '#16A34A' : '#DC2626',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                }}
              >
                {isSubmittingResponse
                  ? tr('Saving...')
                  : confirmAction === 'ACCEPTED'
                    ? tr('Yes, Accept')
                    : tr('Yes, Reject')}
              </button>
            </div>
          </div>
        </div>
      )}

      {gallery && (
        <FullScreenGalleryModal
          images={gallery.images}
          initialIndex={gallery.index}
          title={gallery.title}
          onClose={() => setGallery(null)}
        />
      )}
    </div>
  );
};
