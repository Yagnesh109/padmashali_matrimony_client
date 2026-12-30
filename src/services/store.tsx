import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import type {
  CompanyDetails,
  MatchRequestModel,
  NotificationItem,
  ProfileModel,
  RequestStatus,
  SubscriptionStatus,
  SubscriptionSummary,
  UserRole,
} from '../types/models';
import { safeMediaUrl } from '../components/Common';
import { apiClient } from './apiClient';
import { evictCachedImages } from './imageCache';

export interface AdvertisementItem {
  id: number;
  title: string;
  imageUrl: string;
  thumbnailUrl: string;
}

export const BROWSE_PAGE_SIZE = 6;

export interface SharedProfileMeta {
  shareId: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
}

export type VisitorGenderFilter = 'ALL' | 'BRIDE' | 'GROOM';

export interface VisitorCounts {
  total: number;
  brides: number;
  grooms: number;
}

interface StoreState {
  role: UserRole | null;
  currentUser: ProfileModel | null;
  grooms: ProfileModel[];
  brides: ProfileModel[];
  visitorProfiles: ProfileModel[];
  visitorGenderFilter: VisitorGenderFilter;
  visitorCounts: VisitorCounts;
  sharedProfiles: ProfileModel[];
  sharedProfileResponses: Record<number, SharedProfileMeta>;
  advertisements: AdvertisementItem[];
  requests: MatchRequestModel[];
  notifications: NotificationItem[];
  subscription: SubscriptionSummary;
  company: CompanyDetails;
  isLoading: boolean;
  browsePage: number;
  browseTotalCount: number;
  browseSearch: string;
  isLoadingBrowsePage: boolean;
  browseScrollY: number;
  setBrowseScrollY: (y: number) => void;
  lastError: string | null;
  loadAll: (role: UserRole) => Promise<void>;
  loadBrowsePage: (pageIndex: number, searchQuery?: string, genderOverride?: VisitorGenderFilter) => Promise<void>;
  setVisitorGenderFilter: (filter: VisitorGenderFilter) => void;
  sendMatchRequest: (groomId: number) => Promise<void>;
  respondMatchRequest: (requestId: number, action: 'ACCEPT' | 'REJECT') => Promise<void>;
  respondSharedProfile: (shareId: number, status: 'ACCEPTED' | 'REJECTED') => Promise<void>;
  patchMyProfile: (payload: Record<string, unknown>) => Promise<ProfileModel>;
  uploadPhoto: (blob: Blob, filename: string) => Promise<void>;
  replacePhoto: (index: number, blob: Blob, filename: string) => Promise<void>;
  uploadKundli: (blob: Blob, filename: string) => Promise<void>;
  replaceKundli: (blob: Blob, filename: string) => Promise<void>;
  deletePhoto: (index: number) => Promise<void>;
  setPrimaryPhoto: (index: number) => Promise<void>;
  markNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearAll: () => void;
}

const DEFAULT_SUBSCRIPTION: SubscriptionSummary = {
  planName: 'Membership Plan',
  status: 'ACTIVE',
  startDate: '—',
  expiryDate: '—',
  daysRemaining: 0,
  totalDays: 180,
};

const DEFAULT_COMPANY: CompanyDetails = {
  companyName: 'Namo Matrimony',
  phone: '',
  address: '',
  email: '',
  upiId: '',
  bitnologyUrl: '',
  appDownloadLink: 'https://padmashalimatrimony.in/app',
  applicationWorkingVideoUrl: '',
  termsAndConditions: '',
  privacyPolicy: '',
  signatureUrl: '',
};

const StoreContext = createContext<StoreState | null>(null);

function formatDate(raw: unknown): string {
  if (!raw) return '—';
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatHeightFromCm(cmRaw: unknown): string {
  const cm = Number(cmRaw);
  if (!cm || Number.isNaN(cm)) return '';
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet} ft ${inches} in`;
}

function formatIncome(incRaw: unknown): string {
  if (incRaw === null || incRaw === undefined || incRaw === '') return '';
  const val = Number(incRaw);
  if (Number.isNaN(val)) return String(incRaw);
  return `₹${val.toLocaleString('en-IN')}`;
}

function computeAge(dobRaw: unknown): number {
  if (!dobRaw) return 24;
  const d = new Date(String(dobRaw));
  if (Number.isNaN(d.getTime())) return 24;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return Math.max(18, age);
}

export function profileFromJson(json: Record<string, unknown>): ProfileModel {
  const address = (json.address as Record<string, unknown> | null) || {};
  const horoscope = (json.horoscope_details as Record<string, unknown> | null) || {};
  const family = (json.family_details as Record<string, unknown> | null) || {};

  const imagesRaw = Array.isArray(json.images) ? json.images : [];
  const mappedImages = imagesRaw.map((e) => (e || {}) as Record<string, unknown>);
  const kundliImg = mappedImages.find((img) => Number(img.display_order) === 99);
  const sortedImages = mappedImages
    .filter((img) => Number(img.display_order) !== 99)
    .sort((a, b) => Number(a.id || 0) - Number(b.id || 0));

  const photos: string[] = [];
  const thumbnailPhotos: string[] = [];
  const photoIds: number[] = [];
  let primaryPhotoIndex = 0;

  sortedImages.forEach((img) => {
    const url = String(img.image_url || '').trim();
    const thumbUrl = String(img.thumbnail_url || '').trim();
    if (url) {
      if (Boolean(img.is_primary)) primaryPhotoIndex = photos.length;
      photos.push(url);
      thumbnailPhotos.push(thumbUrl || url);
      photoIds.push(Number(img.id));
    }
  });

  const kundliUrl = kundliImg ? String(kundliImg.image_url || '').trim() : '';
  const kundliThumbUrl = kundliImg
    ? String(kundliImg.thumbnail_url || '').trim() || kundliUrl
    : '';
  const kundliImageId = kundliImg && kundliUrl ? Number(kundliImg.id) : null;

  const genderStr = String(json.gender || '').toUpperCase();
  const role: UserRole = genderStr === 'GROOM' ? 'GROOM' : 'BRIDE';

  const rawBirthTime = String(horoscope.time_of_birth || '')
    .trim()
    .replace(/\b(AM|PM)(?:\s+\1)+\b/gi, (_, p1: string) => p1.toUpperCase());

  return {
    backendId: Number(json.id || 0),
    profileCode: String(json.profile_code || ''),
    uniqueId: String(json.unique_id || ''),
    fullName: String(json.full_name || ''),
    role,
    age: computeAge(json.date_of_birth),
    dob: json.date_of_birth ? formatDate(json.date_of_birth) : '',
    height: formatHeightFromCm(json.height_cm),
    maritalStatus: String(json.marital_status || ''),
    religion: String(json.religion || ''),
    caste: String(json.caste || ''),
    gotra: String(json.gotra || ''),
    motherTongue: String(json.mother_tongue || ''),
    knownLanguages: String(json.known_languages || ''),
    timeOfBirth: rawBirthTime,
    placeOfBirth: String(horoscope.place_of_birth || ''),
    rashi: String(horoscope.rashi || ''),
    phone: String(json.contact_number || ''),
    phone2: String(json.contact_number_2 || ''),
    phone3: String(json.contact_number_3 || ''),
    addressLine: String(address.full_address || ''),
    city: String(address.city || ''),
    state: String(address.state || ''),
    country: String(address.country || ''),
    education: String(json.education || ''),
    occupation: String(json.occupation || ''),
    annualIncome: formatIncome(json.income),
    fatherName: String(family.father || ''),
    motherName: String(family.mother || ''),
    brothers: String(family.brothers || ''),
    brotherDetails: String(family.brother_details || ''),
    sisters: String(family.sisters || ''),
    sisterDetails: String(family.sister_details || ''),
    photos,
    thumbnailPhotos,
    photoIds,
    primaryPhotoIndex,
    kundliUrl,
    kundliThumbUrl,
    kundliImageId,
  };
}

function buildRequest(
  m: Record<string, unknown>,
  profile: ProfileModel
): MatchRequestModel {
  const statusStr = String(m.status || 'PENDING').toUpperCase() as RequestStatus;
  return {
    id: Number(m.id),
    profile,
    status: statusStr,
    requestDate: formatDate(m.request_date),
    responseDate: m.response_date ? formatDate(m.response_date) : null,
    rawRequestDate: String(m.request_date || ''),
    rawResponseDate: m.response_date ? String(m.response_date) : null,
  };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [role, setRole] = useState<UserRole | null>(apiClient.role);
  const [currentUser, setCurrentUser] = useState<ProfileModel | null>(null);
  const [grooms, setGrooms] = useState<ProfileModel[]>([]);
  const [brides, setBrides] = useState<ProfileModel[]>([]);
  const [visitorProfiles, setVisitorProfiles] = useState<ProfileModel[]>([]);
  const [visitorGenderFilter, setVisitorGenderFilterState] = useState<VisitorGenderFilter>('ALL');
  const [visitorCounts, setVisitorCounts] = useState<VisitorCounts>({ total: 0, brides: 0, grooms: 0 });
  const [sharedProfiles, setSharedProfiles] = useState<ProfileModel[]>([]);
  const [sharedProfileResponses, setSharedProfileResponses] = useState<Record<number, SharedProfileMeta>>({});
  const [requests, setRequests] = useState<MatchRequestModel[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [advertisements, setAdvertisements] = useState<AdvertisementItem[]>([]);
  const [subscription, setSubscription] =
    useState<SubscriptionSummary>(DEFAULT_SUBSCRIPTION);
  const [company, setCompany] = useState<CompanyDetails>(DEFAULT_COMPANY);
  const [isLoading, setIsLoading] = useState(false);
  const [browsePage, setBrowsePage] = useState(0);
  const [browseTotalCount, setBrowseTotalCount] = useState(0);
  const [browseSearch, setBrowseSearch] = useState('');
  const [isLoadingBrowsePage, setIsLoadingBrowsePage] = useState(false);
  const [browseScrollY, setBrowseScrollY] = useState(0);
  const browseCacheRef = useRef<
    Map<string, { items: ProfileModel[]; total: number }>
  >(new Map());
  const inFlightBrowseRef = useRef<
    Map<string, Promise<{ items: ProfileModel[]; total: number } | null>>
  >(new Map());
  const browseGenRef = useRef(0);
  const browseAbortRef = useRef<AbortController | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const preloadCardThumbnails = useCallback((profiles: ProfileModel[]) => {
    if (typeof Image === 'undefined') return;
    profiles.forEach((profile) => {
      const thumbSource =
        profile.thumbnailPhotos && profile.thumbnailPhotos.length > 0
          ? profile.thumbnailPhotos
          : profile.photos;
      const displayPhoto =
        thumbSource.length > 1
          ? thumbSource[
              profile.primaryPhotoIndex > 0 &&
              profile.primaryPhotoIndex < thumbSource.length
                ? profile.primaryPhotoIndex
                : 1
            ]
          : thumbSource[0];
      const safe = safeMediaUrl(displayPhoto);
      if (safe) {
        const img = new Image();
        img.src = safe;
      }
    });
  }, []);

  const fetchBrowseSlice = useCallback(
    (
      userRole: UserRole,
      pageIndex: number,
      q: string,
      gen: number,
      genderFilter: VisitorGenderFilter = 'ALL'
    ): Promise<{ items: ProfileModel[]; total: number } | null> => {
      const genderKey = userRole === 'VISITOR' ? `:${genderFilter}` : '';
      const cacheKey = `${userRole}${genderKey}:${q}:${pageIndex}`;
      const cached = browseCacheRef.current.get(cacheKey);
      if (cached) return Promise.resolve(cached);

      const existing = inFlightBrowseRef.current.get(cacheKey);
      if (existing) return existing;

      const endpoint =
        userRole === 'VISITOR'
          ? '/api/visitor/profiles'
          : userRole === 'BRIDE'
            ? '/api/bride/grooms'
            : '/api/groom/brides';
      const controller = new AbortController();
      if (pageIndex === 0) {
        browseAbortRef.current?.abort();
        browseAbortRef.current = controller;
      }
      const promise = apiClient
        .getWithTotal<Record<string, unknown>[]>(
          endpoint,
          {
            limit: BROWSE_PAGE_SIZE,
            skip: pageIndex * BROWSE_PAGE_SIZE,
            search: q || undefined,
            gender:
              userRole === 'VISITOR' && genderFilter !== 'ALL'
                ? genderFilter
                : undefined,
          },
          controller.signal
        )
        .then(({ data, total }) => {
          if (gen !== browseGenRef.current) return null;
          const list = Array.isArray(data) ? data : [];
          const mapped = list.map((e) => profileFromJson(e));
          const resolvedTotal =
            total ?? pageIndex * BROWSE_PAGE_SIZE + mapped.length;
          const entry = { items: mapped, total: resolvedTotal };
          browseCacheRef.current.set(cacheKey, entry);
          return entry;
        })
        .finally(() => {
          if (inFlightBrowseRef.current.get(cacheKey) === promise) {
            inFlightBrowseRef.current.delete(cacheKey);
          }
        });

      inFlightBrowseRef.current.set(cacheKey, promise);
      return promise;
    },
    []
  );

  const prefetchNextPage = useCallback(
    (
      userRole: UserRole,
      currentPage: number,
      total: number,
      q: string,
      gen: number,
      genderFilter: VisitorGenderFilter = 'ALL'
    ) => {
      const nextPage = currentPage + 1;
      if (nextPage * BROWSE_PAGE_SIZE >= total) return;
      const genderKey = userRole === 'VISITOR' ? `:${genderFilter}` : '';
      const cacheKey = `${userRole}${genderKey}:${q}:${nextPage}`;
      if (browseCacheRef.current.has(cacheKey)) {
        const cached = browseCacheRef.current.get(cacheKey);
        if (cached) preloadCardThumbnails(cached.items);
        return;
      }
      void fetchBrowseSlice(userRole, nextPage, q, gen, genderFilter)
        .then((res) => {
          if (res && gen === browseGenRef.current) {
            preloadCardThumbnails(res.items);
          }
        })
        .catch(() => {
          // Prefetch failures are silent and never block UI
        });
    },
    [fetchBrowseSlice, preloadCardThumbnails]
  );

  const loadAll = useCallback(async (userRole: UserRole) => {
    setRole(userRole);
    setIsLoading(true);
    setLastError(null);
    browseGenRef.current += 1;
    const gen = browseGenRef.current;
    browseCacheRef.current.clear();
    inFlightBrowseRef.current.clear();
    setBrowsePage(0);
    setBrowseSearch('');
    setBrowseScrollY(0);

    try {
      if (userRole === 'VISITOR') {
        const [countsRes, profilesRes, compRes, legalRes, adsRes] =
          await Promise.all([
            apiClient
              .get<{ total?: number; brides?: number; grooms?: number }>(
                '/api/visitor/counts'
              )
              .catch(() => ({ total: 0, brides: 0, grooms: 0 })),
            apiClient
              .getWithTotal<Record<string, unknown>[]>('/api/visitor/profiles', {
                limit: BROWSE_PAGE_SIZE,
                skip: 0,
              })
              .catch(() => ({ data: [] as Record<string, unknown>[], total: 0 })),
            apiClient
              .get<Record<string, unknown>>('/api/company-details')
              .catch(() => ({} as Record<string, unknown>)),
            apiClient.getPublicLegal().catch(() => ({} as Record<string, unknown>)),
            apiClient
              .get<Record<string, unknown>[]>('/api/advertisements')
              .catch(() => [] as Record<string, unknown>[]),
          ]);

        if (gen !== browseGenRef.current) return;

        setCurrentUser(null);
        setGrooms([]);
        setBrides([]);
        setSharedProfiles([]);
        setSharedProfileResponses({});
        setRequests([]);
        setNotifications([]);
        setSubscription(DEFAULT_SUBSCRIPTION);
        setVisitorGenderFilterState('ALL');

        const counts: VisitorCounts = {
          total: Number(countsRes?.total || 0),
          brides: Number(countsRes?.brides || 0),
          grooms: Number(countsRes?.grooms || 0),
        };
        setVisitorCounts(counts);

        const adsList = Array.isArray(adsRes) ? adsRes : [];
        setAdvertisements(
          adsList
            .map((item) => {
              const imageUrl = String(item.image_url || '').trim();
              const thumbnailUrl = String(item.thumbnail_url || imageUrl).trim();
              return {
                id: Number(item.id || 0),
                title: String(item.title || '').trim(),
                imageUrl,
                thumbnailUrl,
              };
            })
            .filter((a) => a.imageUrl.length > 0)
        );

        const legalComp = (legalRes.company as Record<string, unknown> | undefined) || {};
        const comp = Object.keys(compRes).length > 0 ? compRes : legalComp;
        const links = (legalRes.app_links as Record<string, unknown> | undefined) || {};
        setCompany({
          companyName: String(comp.company_name || legalComp.company_name || 'Namo Matrimony'),
          phone: String(comp.contact_phone || legalComp.contact_phone || ''),
          address: String(comp.address || legalComp.address || ''),
          email: String(comp.contact_email || legalComp.contact_email || ''),
          upiId: String(comp.upi_id || legalComp.upi_id || ''),
          bitnologyUrl: String(comp.bitnology_website_url || legalComp.bitnology_website_url || links.bitnology_website_url || ''),
          appDownloadLink: String(links.app_download_link || 'https://padmashalimatrimony.in/app'),
          applicationWorkingVideoUrl: String(
            comp.application_working_video_url || legalComp.application_working_video_url || ''
          ).trim(),
          termsAndConditions: String(
            comp.terms_and_conditions || legalComp.terms_and_conditions || legalRes.terms_and_conditions || ''
          ),
          privacyPolicy: String(
            comp.privacy_policy || legalComp.privacy_policy || legalRes.privacy_policy || ''
          ),
          signatureUrl: String(comp.digital_signature_url || legalComp.digital_signature_url || ''),
          adminContacts: Array.isArray(comp.admin_contacts)
            ? (comp.admin_contacts as Record<string, unknown>[])
                .map((a) => ({
                  name: String(a?.name || '').trim(),
                  phone: String(a?.phone || '').trim(),
                }))
                .filter((a) => a.name.length > 0 || a.phone.length > 0)
                .slice(0, 4)
            : [],
        });

        const paged = profilesRes as { data: Record<string, unknown>[]; total: number | null };
        const rawList = Array.isArray(paged?.data) ? paged.data : [];
        const total = paged?.total ?? rawList.length;
        const mapped = rawList.map((e) => profileFromJson(e));
        setVisitorProfiles(mapped);
        setBrowseTotalCount(total);
        browseCacheRef.current.set(`VISITOR:ALL::0`, { items: mapped, total });
        prefetchNextPage('VISITOR', 0, total, '', gen, 'ALL');
        return;
      }

      const [meRes, subsRes, notifsRes, compRes, legalRes, roleRes1, roleRes2, sharedRes, adsRes] =
        await Promise.all([
          apiClient.get<Record<string, unknown>>('/api/profiles/me'),
          apiClient.get<Record<string, unknown>[]>('/api/subscriptions/me'),
          apiClient.get<Record<string, unknown>[]>('/api/notifications', {
            limit: 50,
          }),
          apiClient.get<Record<string, unknown>>('/api/company-details').catch(() => ({} as Record<string, unknown>)),
          apiClient.getPublicLegal().catch(() => ({} as Record<string, unknown>)),
          userRole === 'BRIDE'
            ? apiClient
                .getWithTotal<Record<string, unknown>[]>('/api/bride/grooms', {
                  limit: BROWSE_PAGE_SIZE,
                  skip: 0,
                })
                .catch(() => ({ data: [] as Record<string, unknown>[], total: 0 }))
            : apiClient.get<Record<string, unknown>[]>('/api/groom/assigned-brides'),
          userRole === 'BRIDE'
            ? apiClient.get<Record<string, unknown>[]>('/api/requests/my-requests')
            : apiClient
                .getWithTotal<Record<string, unknown>[]>('/api/groom/brides', {
                  limit: BROWSE_PAGE_SIZE,
                  skip: 0,
                })
                .catch(() => ({ data: [] as Record<string, unknown>[], total: 0 })),
          apiClient
            .get<Record<string, unknown>[]>('/api/shared-profiles/me')
            .catch(() => [] as Record<string, unknown>[]),
          apiClient
            .get<Record<string, unknown>[]>('/api/advertisements')
            .catch(() => [] as Record<string, unknown>[]),
        ]);

      setCurrentUser(profileFromJson(meRes));

      const adsList = Array.isArray(adsRes) ? adsRes : [];
      const mappedAds = adsList
        .map((item) => {
          const imageUrl = String(item.image_url || '').trim();
          const thumbnailUrl = String(item.thumbnail_url || imageUrl).trim();
          return {
            id: Number(item.id || 0),
            title: String(item.title || '').trim(),
            imageUrl,
            thumbnailUrl,
          };
        })
        .filter((a) => a.imageUrl.length > 0);
      setAdvertisements(mappedAds);

      // Subscription summary
      const subsList = Array.isArray(subsRes) ? subsRes : [];
      if (subsList.length > 0) {
        const latest = [...subsList].sort(
          (a, b) => Number(b.id || 0) - Number(a.id || 0)
        )[0];
        const startRaw = String(latest.start_date || '');
        const expRaw = String(latest.expiry_date || '');
        const startDt = new Date(startRaw);
        const expDt = new Date(expRaw);
        const now = new Date();
        const daysRemaining = Number.isNaN(expDt.getTime())
          ? 0
          : Math.max(
              0,
              Math.ceil((expDt.getTime() - now.getTime()) / 86400000)
            );
        const totalDays =
          !Number.isNaN(startDt.getTime()) && !Number.isNaN(expDt.getTime())
            ? Math.max(
                1,
                Math.round((expDt.getTime() - startDt.getTime()) / 86400000)
              )
            : 180;
        let subStatus: SubscriptionStatus = 'ACTIVE';
        const rawSubStatus = String(latest.status || '').toUpperCase();
        if (rawSubStatus === 'EXPIRED' || daysRemaining <= 0) {
          subStatus = 'EXPIRED';
        } else if (daysRemaining <= 10) {
          subStatus = 'EXPIRING_SOON';
        }
        setSubscription({
          planName: String(latest.plan_name || 'Membership Plan'),
          status: subStatus,
          startDate: formatDate(startRaw),
          expiryDate: formatDate(expRaw),
          daysRemaining,
          totalDays,
        });
      } else {
        setSubscription(DEFAULT_SUBSCRIPTION);
      }

      // Notifications
      const notifsList = Array.isArray(notifsRes) ? notifsRes : [];
      setNotifications(
        notifsList.map((n) => ({
          id: Number(n.id || 0),
          title: String(n.title || ''),
          message: String(n.message || ''),
          isRead: n.is_read === true,
          createdAt: formatDate(n.created_at),
        }))
      );

      // Company / legal details (prefer /api/company-details like matrimony-client)
      const legalComp = (legalRes.company as Record<string, unknown> | undefined) || {};
      const comp = Object.keys(compRes).length > 0 ? compRes : legalComp;
      const links = (legalRes.app_links as Record<string, unknown> | undefined) || {};
      setCompany({
        companyName: String(comp.company_name || legalComp.company_name || 'Namo Matrimony'),
        phone: String(comp.contact_phone || legalComp.contact_phone || ''),
        address: String(comp.address || legalComp.address || ''),
        email: String(comp.contact_email || legalComp.contact_email || ''),
        upiId: String(comp.upi_id || legalComp.upi_id || ''),
        bitnologyUrl: String(comp.bitnology_website_url || legalComp.bitnology_website_url || links.bitnology_website_url || ''),
        appDownloadLink: String(
          links.app_download_link || 'https://padmashalimatrimony.in/app'
        ),
        applicationWorkingVideoUrl: String(
          comp.application_working_video_url ||
            legalComp.application_working_video_url ||
            ''
        ).trim(),
        termsAndConditions: String(
          comp.terms_and_conditions ||
            legalComp.terms_and_conditions ||
            legalRes.terms_and_conditions ||
            ''
        ),
        privacyPolicy: String(
          comp.privacy_policy ||
            legalComp.privacy_policy ||
            legalRes.privacy_policy ||
            ''
        ),
        signatureUrl: String(comp.digital_signature_url || legalComp.digital_signature_url || ''),
        adminContacts: Array.isArray(comp.admin_contacts)
          ? (comp.admin_contacts as Record<string, unknown>[])
              .map((a) => ({
                name: String(a?.name || '').trim(),
                phone: String(a?.phone || '').trim(),
              }))
              .filter((a) => a.name.length > 0 || a.phone.length > 0)
              .slice(0, 4)
          : [],
      });

      // Shared profiles from Admin
      const sharedRaw = Array.isArray(sharedRes) ? sharedRes : [];
      const mappedShared: ProfileModel[] = [];
      const nextSharedResponses: Record<number, SharedProfileMeta> = {};
      sharedRaw.forEach((entry) => {
        const sp = entry.shared_profile as Record<string, unknown> | undefined;
        if (sp) {
          const model = profileFromJson(sp);
          mappedShared.push(model);
          const rawStatus = String(entry.status || 'PENDING').toUpperCase();
          const status: SharedProfileMeta['status'] =
            rawStatus === 'ACCEPTED' || rawStatus === 'REJECTED' ? rawStatus : 'PENDING';
          nextSharedResponses[model.backendId] = {
            shareId: Number(entry.id),
            status,
          };
        }
      });
      setSharedProfiles(mappedShared);
      setSharedProfileResponses(nextSharedResponses);

      if (gen !== browseGenRef.current) return;

      if (userRole === 'BRIDE') {
        setBrides([]);
        const paged = roleRes1 as { data: Record<string, unknown>[]; total: number | null };
        const groomsRaw = Array.isArray(paged?.data) ? paged.data : [];
        const total = paged?.total ?? groomsRaw.length;
        const mappedGrooms = groomsRaw.map((e) => profileFromJson(e));
        setGrooms(mappedGrooms);
        setBrowseTotalCount(total);
        browseCacheRef.current.set(`BRIDE::0`, { items: mappedGrooms, total });
        prefetchNextPage('BRIDE', 0, total, '', gen);

        const groomById = new Map<number, ProfileModel>();
        mappedGrooms.forEach((g) => groomById.set(g.backendId, g));

        const reqMaps = Array.isArray(roleRes2) ? roleRes2 : [];
        const missingIds = Array.from(
          new Set(
            reqMaps
              .map((m) => Number(m.groom_profile_id))
              .filter((id) => id && !groomById.has(id))
          )
        );
        if (missingIds.length > 0) {
          await Promise.all(
            missingIds.map(async (id) => {
              try {
                const detail = await apiClient.get<Record<string, unknown>>(
                  `/api/bride/grooms/${id}`
                );
                groomById.set(id, profileFromJson(detail));
              } catch {
                // ignore unavailable profile
              }
            })
          );
        }

        const builtReqs: MatchRequestModel[] = [];
        reqMaps.forEach((m) => {
          const target = groomById.get(Number(m.groom_profile_id));
          if (target) builtReqs.push(buildRequest(m, target));
        });
        builtReqs.sort((a, b) =>
          a.profile.fullName
            .toLowerCase()
            .localeCompare(b.profile.fullName.toLowerCase())
        );
        setRequests(builtReqs);
      } else {
        setGrooms([]);
        const paged = roleRes2 as { data: Record<string, unknown>[]; total: number | null };
        const bridesRaw = Array.isArray(paged?.data) ? paged.data : [];
        const total = paged?.total ?? bridesRaw.length;
        const mappedBrides = bridesRaw.map((e) => profileFromJson(e));
        setBrides(mappedBrides);
        setBrowseTotalCount(total);
        browseCacheRef.current.set(`GROOM::0`, { items: mappedBrides, total });
        prefetchNextPage('GROOM', 0, total, '', gen);

        const brideById = new Map<number, ProfileModel>();
        mappedBrides.forEach((b) => brideById.set(b.backendId, b));

        const reqMaps = Array.isArray(roleRes1) ? roleRes1 : [];
        const missingIds = Array.from(
          new Set(
            reqMaps
              .map((m) => Number(m.bride_profile_id))
              .filter((id) => id && !brideById.has(id))
          )
        );
        if (missingIds.length > 0) {
          await Promise.all(
            missingIds.map(async (id) => {
              try {
                const detail = await apiClient.get<Record<string, unknown>>(
                  `/api/groom/assigned-brides/${id}`
                );
                brideById.set(id, profileFromJson(detail));
              } catch {
                // ignore unavailable profile
              }
            })
          );
        }

        const valid: MatchRequestModel[] = [];
        reqMaps.forEach((m) => {
          const target = brideById.get(Number(m.bride_profile_id));
          if (target) valid.push(buildRequest(m, target));
        });
        valid.sort((a, b) =>
          a.profile.fullName
            .toLowerCase()
            .localeCompare(b.profile.fullName.toLowerCase())
        );
        setRequests(valid);
      }
    } catch (e) {
      setLastError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadBrowsePage = useCallback(
    async (
      pageIndex: number,
      searchQuery?: string,
      genderOverride?: VisitorGenderFilter
    ) => {
      if (!role) return;
      const safePage = Math.max(0, pageIndex);
      const isNewSearch =
        searchQuery !== undefined && searchQuery.trim() !== browseSearch;
      const activeGender = genderOverride ?? visitorGenderFilter;
      const isNewGender =
        role === 'VISITOR' &&
        genderOverride !== undefined &&
        genderOverride !== visitorGenderFilter;
      const q = (searchQuery ?? browseSearch).trim();

      if (isNewSearch || isNewGender) {
        browseGenRef.current += 1;
        setBrowseSearch(q);
      }
      const gen = browseGenRef.current;
      const genderKey = role === 'VISITOR' ? `:${activeGender}` : '';
      const cacheKey = `${role}${genderKey}:${q}:${safePage}`;

      const cached = browseCacheRef.current.get(cacheKey);
      if (cached) {
        if (role === 'VISITOR') setVisitorProfiles(cached.items);
        else if (role === 'BRIDE') setGrooms(cached.items);
        else setBrides(cached.items);
        setBrowsePage(safePage);
        setBrowseTotalCount(cached.total);
        setBrowseSearch(q);
        prefetchNextPage(role, safePage, cached.total, q, gen, activeGender);
        return;
      }

      setIsLoadingBrowsePage(true);
      try {
        const res = await fetchBrowseSlice(role, safePage, q, gen, activeGender);
        if (!res || gen !== browseGenRef.current) return;
        if (role === 'VISITOR') setVisitorProfiles(res.items);
        else if (role === 'BRIDE') setGrooms(res.items);
        else setBrides(res.items);
        setBrowsePage(safePage);
        setBrowseTotalCount(res.total);
        setBrowseSearch(q);
        prefetchNextPage(role, safePage, res.total, q, gen, activeGender);
      } catch {
        // Ignore aborted or failed search requests without crashing UI
      } finally {
        if (gen === browseGenRef.current) {
          setIsLoadingBrowsePage(false);
        }
      }
    },
    [role, browseSearch, fetchBrowseSlice, prefetchNextPage, visitorGenderFilter]
  );

  const setVisitorGenderFilter = useCallback(
    (filter: VisitorGenderFilter) => {
      setVisitorGenderFilterState(filter);
      void loadBrowsePage(0, browseSearch, filter);
    },
    [browseSearch, loadBrowsePage]
  );

  const sendMatchRequest = useCallback(
    async (groomId: number) => {
      await apiClient.post('/api/requests', { groom_profile_id: groomId });
      if (role) await loadAll(role);
    },
    [role, loadAll]
  );

  const respondMatchRequest = useCallback(
    async (requestId: number, action: 'ACCEPT' | 'REJECT') => {
      await apiClient.patch(`/api/requests/${requestId}/respond`, { action });
      if (role) await loadAll(role);
    },
    [role, loadAll]
  );

  const respondSharedProfile = useCallback(
    async (shareId: number, status: 'ACCEPTED' | 'REJECTED') => {
      const resp = await apiClient.patch<Record<string, unknown>>(
        `/api/shared-profiles/${shareId}/respond`,
        { status }
      );
      const targetProfileId = Number(resp.shared_profile_id || 0);
      if (targetProfileId) {
        setSharedProfileResponses((prev) => ({
          ...prev,
          [targetProfileId]: { shareId, status },
        }));
      }
    },
    []
  );

  const patchMyProfile = useCallback(
    async (payload: Record<string, unknown>) => {
      const resp = await apiClient.patch<Record<string, unknown>>(
        '/api/profiles/me',
        payload
      );
      const updated = profileFromJson(resp);
      setCurrentUser(updated);
      return updated;
    },
    []
  );

  const refreshMe = useCallback(async () => {
    const resp = await apiClient.get<Record<string, unknown>>('/api/profiles/me');
    const fresh = profileFromJson(resp);
    setCurrentUser(fresh);
    return fresh;
  }, []);

  const uploadPhoto = useCallback(
    async (blob: Blob, filename: string) => {
      if (!currentUser) return;
      await apiClient.uploadImage(
        'POST',
        `/api/profiles/${currentUser.backendId}/images`,
        blob,
        filename
      );
      const fresh = await refreshMe();
      await evictCachedImages([
        ...fresh.photos,
        ...(fresh.thumbnailPhotos ?? []),
      ]);
    },
    [currentUser, refreshMe]
  );

  const replacePhoto = useCallback(
    async (index: number, blob: Blob, filename: string) => {
      if (!currentUser) return;
      const imageId = currentUser.photoIds[index];
      if (!imageId) return;
      const oldUrls = [
        currentUser.photos[index],
        currentUser.thumbnailPhotos?.[index],
      ];
      await apiClient.uploadImage(
        'PUT',
        `/api/profiles/${currentUser.backendId}/images/${imageId}`,
        blob,
        filename
      );
      await evictCachedImages(oldUrls);
      const fresh = await refreshMe();
      await evictCachedImages([
        fresh.photos[index],
        fresh.thumbnailPhotos?.[index],
      ]);
    },
    [currentUser, refreshMe]
  );

  const uploadKundli = useCallback(
    async (blob: Blob, filename: string) => {
      if (!currentUser) return;
      await apiClient.uploadImage(
        'POST',
        `/api/profiles/${currentUser.backendId}/images?photo_type=kundli`,
        blob,
        filename
      );
      const fresh = await refreshMe();
      await evictCachedImages([fresh.kundliUrl, fresh.kundliThumbUrl]);
    },
    [currentUser, refreshMe]
  );

  const replaceKundli = useCallback(
    async (blob: Blob, filename: string) => {
      if (!currentUser) return;
      const oldUrls = [currentUser.kundliUrl, currentUser.kundliThumbUrl];
      if (currentUser.kundliImageId) {
        await apiClient.uploadImage(
          'PUT',
          `/api/profiles/${currentUser.backendId}/images/${currentUser.kundliImageId}`,
          blob,
          filename
        );
      } else {
        await apiClient.uploadImage(
          'POST',
          `/api/profiles/${currentUser.backendId}/images?photo_type=kundli`,
          blob,
          filename
        );
      }
      await evictCachedImages(oldUrls);
      const fresh = await refreshMe();
      await evictCachedImages([fresh.kundliUrl, fresh.kundliThumbUrl]);
    },
    [currentUser, refreshMe]
  );

  const deletePhoto = useCallback(
    async (index: number) => {
      if (!currentUser) return;
      const imageId = currentUser.photoIds[index];
      if (!imageId) return;
      const oldUrls = [
        currentUser.photos[index],
        currentUser.thumbnailPhotos?.[index],
      ];
      await apiClient.del(
        `/api/profiles/${currentUser.backendId}/images/${imageId}`
      );
      await evictCachedImages(oldUrls);
      await refreshMe();
    },
    [currentUser, refreshMe]
  );

  const setPrimaryPhoto = useCallback(
    async (index: number) => {
      if (!currentUser) return;
      const imageId = currentUser.photoIds[index];
      if (!imageId) return;
      await apiClient.patch(
        `/api/profiles/${currentUser.backendId}/images/${imageId}/primary`
      );
      setCurrentUser((prev) =>
        prev ? { ...prev, primaryPhotoIndex: index } : prev
      );
      await refreshMe();
    },
    [currentUser, refreshMe]
  );

  const markNotificationRead = useCallback(async (id: number) => {
    await apiClient.patch(`/api/notifications/${id}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(
      unread.map((n) => apiClient.patch(`/api/notifications/${n.id}/read`))
    );
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, [notifications]);

  const clearAll = useCallback(() => {
    setRole(null);
    setCurrentUser(null);
    setGrooms([]);
    setBrides([]);
    setVisitorProfiles([]);
    setVisitorGenderFilterState('ALL');
    setVisitorCounts({ total: 0, brides: 0, grooms: 0 });
    setSharedProfiles([]);
    setSharedProfileResponses({});
    browseGenRef.current += 1;
    browseAbortRef.current?.abort();
    browseAbortRef.current = null;
    browseCacheRef.current.clear();
    inFlightBrowseRef.current.clear();
    setBrowsePage(0);
    setBrowseTotalCount(0);
    setBrowseSearch('');
    setIsLoadingBrowsePage(false);
    setBrowseScrollY(0);
    setRequests([]);
    setNotifications([]);
    setAdvertisements([]);
    setSubscription(DEFAULT_SUBSCRIPTION);
    setLastError(null);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        role,
        currentUser,
        grooms,
        brides,
        visitorProfiles,
        visitorGenderFilter,
        visitorCounts,
        sharedProfiles,
        sharedProfileResponses,
        advertisements,
        requests,
        notifications,
        subscription,
        company,
        isLoading,
        browsePage,
        browseTotalCount,
        browseSearch,
        isLoadingBrowsePage,
        browseScrollY,
        setBrowseScrollY,
        lastError,
        loadAll,
        loadBrowsePage,
        setVisitorGenderFilter,
        sendMatchRequest,
        respondMatchRequest,
        respondSharedProfile,
        patchMyProfile,
        uploadPhoto,
        replacePhoto,
        uploadKundli,
        replaceKundli,
        deletePhoto,
        setPrimaryPhoto,
        markNotificationRead,
        markAllNotificationsRead,
        clearAll,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreState {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
