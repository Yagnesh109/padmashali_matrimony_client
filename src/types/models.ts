export type UserRole = 'BRIDE' | 'GROOM' | 'VISITOR';

export type RequestStatus =
  | 'ADMIN_PENDING'
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED';

export type SubscriptionStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';

export interface ProfileModel {
  backendId: number;
  profileCode: string;
  uniqueId: string;
  fullName: string;
  role: UserRole;
  age: number;
  dob: string;
  height: string;
  maritalStatus: string;
  religion: string;
  caste: string;
  gotra: string;
  motherTongue: string;
  knownLanguages: string;
  timeOfBirth: string;
  placeOfBirth: string;
  rashi: string;
  phone: string;
  phone2: string;
  phone3: string;
  addressLine: string;
  city: string;
  state: string;
  country: string;
  education: string;
  occupation: string;
  annualIncome: string;
  fatherName: string;
  motherName: string;
  brothers: string;
  brotherDetails: string;
  sisters: string;
  sisterDetails: string;
  photos: string[];
  thumbnailPhotos?: string[];
  photoIds: number[];
  primaryPhotoIndex: number;
  kundliUrl: string;
  kundliThumbUrl: string;
  kundliImageId: number | null;
}

export interface MatchRequestModel {
  id: number;
  profile: ProfileModel;
  status: RequestStatus;
  requestDate: string;
  responseDate: string | null;
  rawRequestDate: string;
  rawResponseDate: string | null;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SubscriptionSummary {
  planName: string;
  status: SubscriptionStatus;
  startDate: string;
  expiryDate: string;
  daysRemaining: number;
  totalDays: number;
}

export interface CompanyDetails {
  companyName: string;
  phone: string;
  address: string;
  email: string;
  upiId: string;
  bitnologyUrl: string;
  appDownloadLink: string;
  applicationWorkingVideoUrl: string;
  termsAndConditions: string;
  privacyPolicy: string;
  signatureUrl: string;
  adminContacts?: { name: string; phone: string }[];
}
