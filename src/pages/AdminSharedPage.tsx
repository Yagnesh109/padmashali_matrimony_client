import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ProfileModel } from '../types/models';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';
import { ProfileCard } from '../components/Common';

export const AdminSharedPage: React.FC<{
  onSelectProfile: (profile: ProfileModel) => void;
}> = ({ onSelectProfile }) => {
  const { tr } = useLanguage();
  const { sharedProfiles } = useStore();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sharedProfiles;
    return sharedProfiles.filter((p) => {
      const hay = `${p.fullName} ${p.uniqueId} ${p.city} ${p.occupation} ${p.education}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sharedProfiles, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
        <div className="card" style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
          {tr('No profiles shared by admin yet.')}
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
  );
};
