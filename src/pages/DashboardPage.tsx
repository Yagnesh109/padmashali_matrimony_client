import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { ProfileModel } from '../types/models';
import { useLanguage } from '../services/i18n';
import type { VisitorGenderFilter } from '../services/store';
import { BROWSE_PAGE_SIZE, useStore } from '../services/store';
import { ProfileCard, safeMediaUrl } from '../components/Common';

const PAGE_SIZE = BROWSE_PAGE_SIZE;

const AdPosterCard: React.FC<{
  ads: { src: string; fullSrc?: string; alt: string }[];
  onZoom: (ad: { src: string; alt: string }) => void;
}> = ({ ads, onZoom }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (ads.length <= 1) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setIdx((prev) => (prev + 1) % ads.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [ads.length]);

  const ad = ads[idx];

  return (
    <div
      onClick={() => onZoom({ src: ad.fullSrc || ad.src, alt: ad.alt })}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onZoom({ src: ad.fullSrc || ad.src, alt: ad.alt });
        }
      }}
      style={{
        gridColumn: 'span 2',
        background: '#ffffff',
        borderRadius: 22,
        border: '2.5px solid #ffffff',
        boxShadow: '0 6px 18px rgba(2, 132, 199, 0.13)',
        overflow: 'hidden',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
      }}
    >
      <div
        style={{
          position: 'relative',
          height: 240,
          background: '#F1F5F9',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 8,
        }}
      >
        <img
          src={ad.src}
          alt={ad.alt}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            borderRadius: 12,
          }}
        />
        <span
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            padding: '3px 9px',
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.72)',
            color: '#ffffff',
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: 0.3,
          }}
        >
          Sponsored
        </span>

        {ads.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous ad"
              onClick={(e) => {
                e.stopPropagation();
                setIdx((prev) => (prev - 1 + ads.length) % ads.length);
              }}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.85)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Next ad"
              onClick={(e) => {
                e.stopPropagation();
                setIdx((prev) => (prev + 1) % ads.length);
              }}
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.85)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>
      <div
        style={{
          padding: '10px 14px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0284C7' }}>
          Tap to view full poster
        </div>
        {ads.length > 1 && (
          <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
            {ads.map((item, i) => (
              <button
                key={item.src}
                type="button"
                aria-label={`Ad ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIdx(i);
                }}
                style={{
                  width: i === idx ? 16 : 7,
                  height: 7,
                  borderRadius: 999,
                  border: 'none',
                  padding: 0,
                  background: i === idx ? '#0284C7' : '#CBD5E1',
                  cursor: 'pointer',
                  transition: 'width 0.2s ease',
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const PaginatedGrid: React.FC<{
  items: { profile: ProfileModel }[];
  ads: { src: string; fullSrc?: string; alt: string }[];
  emptyMessage: string;
  onSelect: (p: ProfileModel) => void;
  serverPagination: {
    page: number;
    totalItems: number;
    isLoading: boolean;
    onPageChange: (page: number) => void;
  };
}> = ({ items, ads, emptyMessage, onSelect, serverPagination }) => {
  const { tr } = useLanguage();
  const listTopRef = useRef<HTMLDivElement | null>(null);
  const [zoomAd, setZoomAd] = useState<{ src: string; alt: string } | null>(null);

  if (items.length === 0 && !serverPagination.isLoading) {
    return (
      <div className="card" style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
        {emptyMessage}
      </div>
    );
  }

  const totalCount = serverPagination.totalItems;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(serverPagination.page, totalPages - 1);
  const isBusy = serverPagination.isLoading;

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, nextPage));
    serverPagination.onPageChange(clamped);
    if (listTopRef.current) {
      listTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div ref={listTopRef}>
      <div
        className="profile-grid"
        style={{ opacity: isBusy ? 0.55 : 1, transition: 'opacity 0.15s ease' }}
      >
        {items.map(({ profile }) => (
          <ProfileCard
            key={profile.backendId}
            profile={profile}
            onClick={() => onSelect(profile)}
          />
        ))}
      </div>

      {zoomAd && (
        <div
          onClick={() => setZoomAd(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15, 23, 42, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <button
            type="button"
            aria-label="Close ad preview"
            onClick={() => setZoomAd(null)}
            style={{
              position: 'fixed',
              top: 16,
              right: 16,
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: 'none',
              background: '#ffffff',
              color: '#0F172A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
            }}
          >
            <X size={20} />
          </button>
          <img
            src={zoomAd.src}
            alt={zoomAd.alt}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '92vw',
              maxHeight: '88vh',
              objectFit: 'contain',
              borderRadius: 14,
              boxShadow: '0 12px 36px rgba(0,0,0,0.45)',
            }}
          />
        </div>
      )}

      {(totalCount > 0 || isBusy) && (
        <div
          style={{
            marginTop: 18,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            disabled={safePage === 0 || isBusy}
            onClick={() => goToPage(safePage - 1)}
            style={{
              padding: '7px 14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              opacity: safePage === 0 || isBusy ? 0.45 : 1,
              cursor: safePage === 0 || isBusy ? 'not-allowed' : 'pointer',
            }}
          >
            <ChevronLeft size={16} />
            <span>{tr('Prev')}</span>
          </button>
          <span
            style={{
              fontSize: 13.5,
              fontWeight: 600,
              color: '#0C4A6E',
              padding: '0 4px',
            }}
          >
            {tr('Page')} {safePage + 1} {tr('of')} {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            disabled={safePage >= totalPages - 1 || isBusy}
            onClick={() => goToPage(safePage + 1)}
            style={{
              padding: '7px 14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              opacity: safePage >= totalPages - 1 || isBusy ? 0.45 : 1,
              cursor: safePage >= totalPages - 1 || isBusy ? 'not-allowed' : 'pointer',
            }}
          >
            <span>{tr('Next')}</span>
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {ads.length > 0 && (
        <div className="profile-grid" style={{ marginTop: 22 }}>
          <AdPosterCard ads={ads} onZoom={(ad) => setZoomAd(ad)} />
        </div>
      )}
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
    visitorProfiles,
    visitorGenderFilter,
    visitorCounts,
    setVisitorGenderFilter,
    advertisements,
    subscription,
    browsePage,
    browseTotalCount,
    browseSearch,
    isLoadingBrowsePage,
    browseScrollY,
    setBrowseScrollY,
    loadBrowsePage,
  } = useStore();

  const [search, setSearch] = useState(browseSearch);

  useEffect(() => {
    if (browseScrollY > 0) {
      const rafId = window.requestAnimationFrame(() => {
        window.scrollTo(0, browseScrollY);
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, []);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === browseSearch) return;
    const timer = window.setTimeout(() => {
      void loadBrowsePage(0, trimmed);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search, browseSearch, loadBrowsePage]);

  const isVisitor = role === 'VISITOR';
  const isBride = role === 'BRIDE';
  const browsePool = isVisitor ? visitorProfiles : isBride ? grooms : brides;

  const filteredProfiles = useMemo(() => {
    return browsePool.map((p) => ({
      profile: p,
    }));
  }, [browsePool]);

  const visitorFilterCards: {
    id: VisitorGenderFilter;
    label: string;
    count: number;
    accent: string;
    bg: string;
    border: string;
  }[] = [
    {
      id: 'ALL',
      label: tr('Total Profiles'),
      count: visitorCounts.total,
      accent: '#0C4A6E',
      bg: '#E0F2FE',
      border: '#38BDF8',
    },
    {
      id: 'BRIDE',
      label: tr('Brides'),
      count: visitorCounts.brides,
      accent: '#9D174D',
      bg: '#FCE7F3',
      border: '#F472B6',
    },
    {
      id: 'GROOM',
      label: tr('Grooms'),
      count: visitorCounts.grooms,
      accent: '#1E40AF',
      bg: '#DBEAFE',
      border: '#60A5FA',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {!isVisitor && subscription.status === 'EXPIRED' && (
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
          {isVisitor && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 10,
              }}
            >
              {visitorFilterCards.map((card) => {
                const isTotal = card.id === 'ALL';
                const active = !isTotal && visitorGenderFilter === card.id;
                const cardStyle: React.CSSProperties = {
                  textAlign: 'left',
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: isTotal ? card.bg : active ? card.bg : '#ffffff',
                  border: active
                    ? `2px solid ${card.border}`
                    : '1px solid #E2E8F0',
                  cursor: isTotal ? 'default' : 'pointer',
                  boxShadow: active
                    ? '0 4px 12px rgba(2, 132, 199, 0.12)'
                    : '0 1px 4px rgba(15, 23, 42, 0.04)',
                  transition: 'all 0.15s ease',
                };
                const inner = (
                  <>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: isTotal || active ? card.accent : '#64748B',
                      }}
                    >
                      {card.label}
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 22,
                        fontWeight: 800,
                        color: isTotal || active ? card.accent : '#0F172A',
                        lineHeight: 1.1,
                      }}
                    >
                      {card.count}
                    </div>
                  </>
                );
                if (isTotal) {
                  return (
                    <div key={card.id} style={cardStyle}>
                      {inner}
                    </div>
                  );
                }
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() =>
                      setVisitorGenderFilter(active ? 'ALL' : card.id)
                    }
                    style={cardStyle}
                  >
                    {inner}
                  </button>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0C4A6E' }}>
              {isVisitor
                ? visitorGenderFilter === 'BRIDE'
                  ? tr('Available Brides')
                  : visitorGenderFilter === 'GROOM'
                    ? tr('Available Grooms')
                    : tr('All Profiles')
                : isBride
                  ? tr('Available Grooms')
                  : tr('Available Brides')}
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
            </div>
          </div>

          <PaginatedGrid
            items={filteredProfiles}
            ads={advertisements.map((a, idx) => ({
              src: safeMediaUrl(a.thumbnailUrl || a.imageUrl),
              fullSrc: safeMediaUrl(a.imageUrl),
              alt: a.title || `Advertisement #${idx + 1}`,
            }))}
            emptyMessage={
              isVisitor
                ? 'No profiles match your search.'
                : isBride
                  ? 'No groom profiles match your search.'
                  : 'No bride profiles match your search.'
            }
            onSelect={(p) => {
              setBrowseScrollY(window.scrollY);
              onSelectProfile(p);
            }}
            serverPagination={{
              page: browsePage,
              totalItems: browseTotalCount,
              isLoading: isLoadingBrowsePage,
              onPageChange: (nextPage) => {
                void loadBrowsePage(nextPage);
              },
            }}
          />
        </>
    </div>
  );
};
