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
import { apiClient } from './apiClient';

export interface AdvertisementItem {
  id: number;
  title: string;
  imageUrl: string;
  thumbnailUrl: string;
}

export const BROWSE_PAGE_SIZE = 12;

interface StoreState {
  role: UserRole | null;
  currentUser: ProfileModel | null;
  grooms: ProfileModel[];
  brides: ProfileModel[];
  sharedProfiles: ProfileModel[];
  advertisements: AdvertisementItem[];
  requests: MatchRequestModel[];
  notifications: NotificationItem[];
  subscription: SubscriptionSummary;
  company: CompanyDetails;
  isLoading: boolean;
  browseTotalCount: number;
  browseSearch: string;
  browseHasMore: boolean;
  isLoadingBrowsePage: boolean;
  browseError: string | null;
  browseScrollY: number;
  setBrowseScrollY: (y: number) => void;
  lastError: string | null;
  loadAll: (role: UserRole) => Promise<void>;
  loadMoreBrowse: () => Promise<void>;
  searchBrowse: (searchQuery: string) => Promise<void>;
  sendMatchRequest: (groomId: number) => Promise<void>;
  respondMatchRequest: (requestId: number, action: 'ACCEPT' | 'REJECT') => Promise<void>;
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
  const [sharedProfiles, setSharedProfiles] = useState<ProfileModel[]>([]);
  const [requests, setRequests] = useState<MatchRequestModel[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [advertisements, setAdvertisements] = useState<AdvertisementItem[]>([]);
  const [subscription, setSubscription] =
    useState<SubscriptionSummary>(DEFAULT_SUBSCRIPTION);
  const [company, setCompany] = useState<CompanyDetails>(DEFAULT_COMPANY);
  const [isLoading, setIsLoading] = useState(false);
  const [browseTotalCount, setBrowseTotalCount] = useState(0);
  const [browseSearch, setBrowseSearch] = useState('');
  const [browseHasMore, setBrowseHasMore] = useState(false);
  const [isLoadingBrowsePage, setIsLoadingBrowsePage] = useState(false);
  const [browseError, setBrowseError] = useState<string | null>(null);
  const [browseScrollY, setBrowseScrollY] = useState(0);
  const browseGenRef = useRef(0);
  const inFlightSkipRef = useRef<number | null>(null);
  const loadedSkipsRef = useRef<Set<number>>(new Set());
  const [lastError, setLastError] = useState<string | null>(null);

  const loadAll = useCallback(async (userRole: UserRole) => {
    setRole(userRole);
    setIsLoading(true);
    setLastError(null);
    browseGenRef.current += 1;
    const gen = browseGenRef.current;
    inFlightSkipRef.current = null;
    loadedSkipsRef.current.clear();
    setBrowseSearch('');
    setBrowseError(null);
    setBrowseScrollY(0);

    try {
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
      });

      // Shared profiles from Admin
      const sharedRaw = Array.isArray(sharedRes) ? sharedRes : [];
      const mappedShared: ProfileModel[] = [];
      sharedRaw.forEach((entry) => {
        const sp = entry.shared_profile as Record<string, unknown> | undefined;
        if (sp) mappedShared.push(profileFromJson(sp));
      });
      setSharedProfiles(mappedShared);

      if (gen !== browseGenRef.current) return;

      if (userRole === 'BRIDE') {
        setBrides([]);
        const paged = roleRes1 as { data: Record<string, unknown>[]; total: number | null };
        const groomsRaw = Array.isArray(paged?.data) ? paged.data : [];
        const total = paged?.total ?? groomsRaw.length;
        const mappedGrooms = groomsRaw.map((e) => profileFromJson(e));
        setGrooms(mappedGrooms);
        setBrowseTotalCount(total);
        setBrowseHasMore(
          mappedGrooms.length === BROWSE_PAGE_SIZE && mappedGrooms.length < total
        );
        loadedSkipsRef.current.add(0);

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
        setBrowseHasMore(
          mappedBrides.length === BROWSE_PAGE_SIZE && mappedBrides.length < total
        );
        loadedSkipsRef.current.add(0);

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

  const loadMoreBrowse = useCallback(async () => {
    if (!role || !browseHasMore || isLoadingBrowsePage) return;
    const currentList = role === 'BRIDE' ? grooms : brides;
    const nextSkip = currentList.length;
    if (
      inFlightSkipRef.current === nextSkip ||
      loadedSkipsRef.current.has(nextSkip)
    ) {
      return;
    }

    const gen = browseGenRef.current;
    const q = browseSearch;
    inFlightSkipRef.current = nextSkip;
    setIsLoadingBrowsePage(true);
    setBrowseError(null);

    try {
      const endpoint =
        role === 'BRIDE' ? '/api/bride/grooms' : '/api/groom/brides';
      const { data, total } = await apiClient.getWithTotal<
        Record<string, unknown>[]
      >(endpoint, {
        limit: BROWSE_PAGE_SIZE,
        skip: nextSkip,
        search: q || undefined,
      });

      if (gen !== browseGenRef.current) return;

      const list = Array.isArray(data) ? data : [];
      const mapped = list.map((e) => profileFromJson(e));
      loadedSkipsRef.current.add(nextSkip);

      const setter = role === 'BRIDE' ? setGrooms : setBrides;
      let mergedLength = nextSkip + mapped.length;
      setter((prev) => {
        const seen = new Set(prev.map((p) => p.backendId));
        const merged = [...prev];
        mapped.forEach((p) => {
          if (!seen.has(p.backendId)) merged.push(p);
        });
        mergedLength = merged.length;
        return merged;
      });

      const resolvedTotal = total ?? mergedLength;
      setBrowseTotalCount(resolvedTotal);
      setBrowseHasMore(
        mapped.length === BROWSE_PAGE_SIZE && mergedLength < resolvedTotal
      );
    } catch (e) {
      if (gen !== browseGenRef.current) return;
      setBrowseError(e instanceof Error ? e.message : String(e));
    } finally {
      if (inFlightSkipRef.current === nextSkip) {
        inFlightSkipRef.current = null;
      }
      if (gen === browseGenRef.current) {
        setIsLoadingBrowsePage(false);
      }
    }
  }, [role, browseHasMore, isLoadingBrowsePage, grooms, brides, browseSearch]);

  const searchBrowse = useCallback(
    async (searchQuery: string) => {
      if (!role) return;
      const q = searchQuery.trim();
      browseGenRef.current += 1;
      const gen = browseGenRef.current;
      inFlightSkipRef.current = 0;
      loadedSkipsRef.current.clear();
      setBrowseSearch(q);
      setBrowseError(null);
      setBrowseHasMore(false);
      setIsLoadingBrowsePage(true);
      setBrowseScrollY(0);
      if (role === 'BRIDE') setGrooms([]);
      else setBrides([]);

      try {
        const endpoint =
          role === 'BRIDE' ? '/api/bride/grooms' : '/api/groom/brides';
        const { data, total } = await apiClient.getWithTotal<
          Record<string, unknown>[]
        >(endpoint, {
          limit: BROWSE_PAGE_SIZE,
          skip: 0,
          search: q || undefined,
        });

        if (gen !== browseGenRef.current) return;

        const list = Array.isArray(data) ? data : [];
        const mapped = list.map((e) => profileFromJson(e));
        loadedSkipsRef.current.add(0);
        const resolvedTotal = total ?? mapped.length;
        if (role === 'BRIDE') setGrooms(mapped);
        else setBrides(mapped);
        setBrowseTotalCount(resolvedTotal);
        setBrowseHasMore(
          mapped.length === BROWSE_PAGE_SIZE && mapped.length < resolvedTotal
        );
      } catch (e) {
        if (gen !== browseGenRef.current) return;
        setBrowseError(e instanceof Error ? e.message : String(e));
      } finally {
        if (inFlightSkipRef.current === 0) {
          inFlightSkipRef.current = null;
        }
        if (gen === browseGenRef.current) {
          setIsLoadingBrowsePage(false);
        }
      }
    },
    [role]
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
    setCurrentUser(profileFromJson(resp));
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
      await refreshMe();
    },
    [currentUser, refreshMe]
  );

  const replacePhoto = useCallback(
    async (index: number, blob: Blob, filename: string) => {
      if (!currentUser) return;
      const imageId = currentUser.photoIds[index];
      if (!imageId) return;
      await apiClient.uploadImage(
        'PUT',
        `/api/profiles/${currentUser.backendId}/images/${imageId}`,
        blob,
        filename
      );
      await refreshMe();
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
      await refreshMe();
    },
    [currentUser, refreshMe]
  );

  const replaceKundli = useCallback(
    async (blob: Blob, filename: string) => {
      if (!currentUser) return;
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
      await refreshMe();
    },
    [currentUser, refreshMe]
  );

  const deletePhoto = useCallback(
    async (index: number) => {
      if (!currentUser) return;
      const imageId = currentUser.photoIds[index];
      if (!imageId) return;
      await apiClient.del(
        `/api/profiles/${currentUser.backendId}/images/${imageId}`
      );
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
    setSharedProfiles([]);
    browseGenRef.current += 1;
    inFlightSkipRef.current = null;
    loadedSkipsRef.current.clear();
    setBrowseTotalCount(0);
    setBrowseSearch('');
    setBrowseHasMore(false);
    setIsLoadingBrowsePage(false);
    setBrowseError(null);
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
        sharedProfiles,
        advertisements,
        requests,
        notifications,
        subscription,
        company,
        isLoading,
        browseTotalCount,
        browseSearch,
        browseHasMore,
        isLoadingBrowsePage,
        browseError,
        browseScrollY,
        setBrowseScrollY,
        lastError,
        loadAll,
        loadMoreBrowse,
        searchBrowse,
        sendMatchRequest,
        respondMatchRequest,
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
