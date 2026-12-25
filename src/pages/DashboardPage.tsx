import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { ProfileModel } from '../types/models';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';
import { ProfileCard, safeMediaUrl } from '../components/Common';

const AdPosterCard: React.FC<{
  ads: { src: string; fullSrc?: string; alt: string }[];
  onZoom: (ad: { src: string; alt: string }) => void;
}> = ({ ads, onZoom }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (ads.length <= 1) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % ads.length);
    }, 3000);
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

const InfiniteProfileGrid: React.FC<{
  items: { profile: ProfileModel }[];
  ads: { src: string; fullSrc?: string; alt: string }[];
  emptyMessage: string;
  onSelect: (p: ProfileModel) => void;
  hasMore: boolean;
  isLoading: boolean;
  error: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
}> = ({
  items,
  ads,
  emptyMessage,
  onSelect,
  hasMore,
  isLoading,
  error,
  onLoadMore,
  onRetry,
}) => {
  const { tr } = useLanguage();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [zoomAd, setZoomAd] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || isLoading || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onLoadMore();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isLoading, error, onLoadMore]);

  return (
    <div>
      {items.length === 0 && !isLoading && !error ? (
        <div className="card" style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
          {emptyMessage}
        </div>
      ) : (
        <div className="profile-grid">
          {items.map(({ profile }) => (
            <ProfileCard
              key={profile.backendId}
              profile={profile}
              onClick={() => onSelect(profile)}
            />
          ))}
        </div>
      )}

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

      <div ref={sentinelRef} style={{ height: 1 }} />

      {isLoading && (
        <div
          style={{
            marginTop: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: '#0C4A6E',
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: '#0284C7',
              display: 'inline-block',
              animation: 'skPulse 1.4s ease-in-out infinite',
            }}
          />
          <span>{tr('Loading...')}</span>
        </div>
      )}

      {error && !isLoading && (
        <div
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 12,
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 10,
            color: '#991B1B',
            fontSize: 13,
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onRetry}
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            {tr('Retry')}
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
    advertisements,
    subscription,
    browseSearch,
    browseHasMore,
    isLoadingBrowsePage,
    browseError,
    browseScrollY,
    setBrowseScrollY,
    loadMoreBrowse,
    searchBrowse,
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
      void searchBrowse(trimmed);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search, browseSearch, searchBrowse]);

  const isBride = role === 'BRIDE';
  const browsePool = isBride ? grooms : brides;

  const filteredProfiles = useMemo(() => {
    return browsePool.map((p) => ({
      profile: p,
    }));
  }, [browsePool]);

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
            </div>
          </div>

          <InfiniteProfileGrid
            items={filteredProfiles}
            ads={advertisements.map((a, idx) => ({
              src: safeMediaUrl(a.thumbnailUrl || a.imageUrl),
              fullSrc: safeMediaUrl(a.imageUrl),
              alt: a.title || `Advertisement #${idx + 1}`,
            }))}
            emptyMessage={
              isBride
                ? 'No groom profiles match your search.'
                : 'No bride profiles match your search.'
            }
            onSelect={(p) => {
              setBrowseScrollY(window.scrollY);
              onSelectProfile(p);
            }}
            hasMore={browseHasMore}
            isLoading={isLoadingBrowsePage}
            error={browseError}
            onLoadMore={() => void loadMoreBrowse()}
            onRetry={() => {
              if (filteredProfiles.length === 0) {
                void searchBrowse(search);
              } else {
                void loadMoreBrowse();
              }
            }}
          />
        </>
    </div>
  );
};
