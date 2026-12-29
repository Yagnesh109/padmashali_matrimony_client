import React, { useMemo, useState } from 'react';
import { Heart, Info, Search } from 'lucide-react';
import type { ProfileModel } from '../types/models';
import { useLanguage } from '../services/i18n';
import { matchesProfileSearch } from '../services/search';
import { useStore } from '../services/store';
import { ProfileCard } from '../components/Common';

export const AdminSharedPage: React.FC<{
  onSelectProfile: (profile: ProfileModel) => void;
}> = ({ onSelectProfile }) => {
  const { tr } = useLanguage();
  const { sharedProfiles } = useStore();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return sharedProfiles.filter((p) => matchesProfileSearch(p, search));
  }, [sharedProfiles, search]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: 'calc(100dvh - 104px)',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0C4A6E' }}>
            {tr('Admin Shared')}
          </h2>

          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
            <Search
              size={16}
              color="#64748B"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="input-field"
              style={{ paddingLeft: 36 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search by name, city, occupation...')}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '32px 16px',
              gap: 10,
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: '#E0F2FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 4,
              }}
            >
              <Heart size={28} color="#38BDF8" />
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#1E293B' }}>
              {tr('No profiles shared yet')}
            </div>
            <div style={{ fontSize: 13.5, color: '#64748B', maxWidth: 260, lineHeight: 1.45 }}>
              {tr('Profiles shared by our team will appear here.')}
            </div>
          </div>
        ) : (
          <div className="profile-grid">
            {filtered.map((profile) => (
              <ProfileCard
                key={profile.backendId}
                profile={profile}
                onClick={() => onSelectProfile(profile)}
              />
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          borderTop: '1px solid #E2E8F0',
          paddingTop: 14,
          paddingBottom: 4,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          color: '#64748B',
          fontSize: 13.5,
          lineHeight: 1.5,
        }}
      >
        <Info size={18} color="#78A9C8" style={{ marginTop: 2, flexShrink: 0 }} />
        <span>
          {tr('This member expressed interest in your profile and asked our team to share their details with you.')}
        </span>
      </div>
    </div>
  );
};
