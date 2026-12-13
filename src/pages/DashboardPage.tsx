import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import type { ProfileModel } from '../types/models';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';
import { ProfileCard } from '../components/Common';

const PAGE_SIZE = 6;

const PaginatedGrid: React.FC<{
  items: { profile: ProfileModel }[];
  emptyMessage: string;
  onSelect: (p: ProfileModel) => void;
  extraFooter?: React.ReactNode;
}> = ({ items, emptyMessage, onSelect, extraFooter }) => {
  const { tr } = useLanguage();
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [items.length]);

  if (items.length === 0) {
    return (
      <div className="card" style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
        {emptyMessage}
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * PAGE_SIZE;
  const pageItems = items.slice(start, start + PAGE_SIZE);

  return (
    <div>
      <div className="profile-grid">
        {pageItems.map(({ profile }) => (
          <ProfileCard
            key={profile.backendId}
            profile={profile}
            onClick={() => onSelect(profile)}
          />
        ))}
      </div>

      {items.length > 0 && (
        <div
          style={{
            marginTop: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            style={{ padding: '7px 12px' }}
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: '#334155' }}>
            {tr('Page')} {safePage + 1} {tr('of')} {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            style={{ padding: '7px 12px' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {extraFooter}
    </div>
  );
};

export const DashboardPage: React.FC<{
  onSelectProfile: (profile: ProfileModel) => void;
}> = ({ onSelectProfile }) => {
  const { tr } = useLanguage();
  const {
    role,
    grooms,
    brides,
    subscription,
    hasMoreGrooms,
    isLoadingMoreGrooms,
    loadMoreGrooms,
    hasMoreBrides,
    isLoadingMoreBrides,
    loadMoreBrides,
  } = useStore();

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [maritalFilter, setMaritalFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');

  const isBride = role === 'BRIDE';
  const browsePool = isBride ? grooms : brides;
  const hasMoreProfiles = isBride ? hasMoreGrooms : hasMoreBrides;
  const isLoadingMore = isBride ? isLoadingMoreGrooms : isLoadingMoreBrides;
  const loadMoreProfiles = isBride ? loadMoreGrooms : loadMoreBrides;

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    const mFilter = maritalFilter.trim().toLowerCase();
    const cFilter = cityFilter.trim().toLowerCase();
    return browsePool
      .filter((p) => {
        if (q) {
          const hay = `${p.fullName} ${p.city} ${p.occupation} ${p.education}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (mFilter && p.maritalStatus.toLowerCase() !== mFilter) return false;
        if (cFilter && !p.city.toLowerCase().includes(cFilter)) {
          return false;
        }
        return true;
      })
      .map((p) => ({
        profile: p,
      }));
  }, [browsePool, search, maritalFilter, cityFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {subscription.status === 'EXPIRED' && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 14,
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          {tr('Your Subscription is Expired')} — Please renew your subscription to view full details.
        </div>
      )}

      <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0C4A6E' }}>
              {isBride ? tr('Available Grooms') : tr('Available Brides')}
            </h2>

            <div style={{ display: 'flex', gap: 8, flex: '1 1 280px', maxWidth: 440 }}>
              <div style={{ position: 'relative', flex: 1 }}>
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
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowFilters((v) => !v)}
                aria-label="Toggle filters"
                style={{ padding: '0 12px' }}
              >
                <SlidersHorizontal size={16} />
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="card" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <select
                className="input-field"
                style={{ maxWidth: 200 }}
                value={maritalFilter}
                onChange={(e) => setMaritalFilter(e.target.value)}
              >
                <option value="">All Marital Status</option>
                <option value="Never Married">Never Married</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </select>
              <input
                type="text"
                className="input-field"
                style={{ maxWidth: 200 }}
                placeholder="Filter by city..."
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              />
              {(maritalFilter || cityFilter || search) && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setMaritalFilter('');
                    setCityFilter('');
                    setSearch('');
                  }}
                >
                  <X size={15} /> Clear
                </button>
              )}
            </div>
          )}

          <PaginatedGrid
            items={filteredProfiles}
            emptyMessage={
              isBride
                ? 'No groom profiles match your search.'
                : 'No bride profiles match your search.'
            }
            onSelect={onSelectProfile}
            extraFooter={
              hasMoreProfiles ? (
                <div style={{ textAlign: 'center', marginTop: 16 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={isLoadingMore}
                    onClick={() => loadMoreProfiles()}
                  >
                    {isLoadingMore
                      ? tr('Loading...')
                      : isBride
                      ? 'Load More Grooms'
                      : tr('Load More Brides')}
                  </button>
                </div>
              ) : null
            }
          />
        </>
    </div>
  );
};
