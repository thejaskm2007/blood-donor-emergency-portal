export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export const BLOOD_GROUPS: BloodGroup[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

export type PortalRoute =
  | 'home'
  | 'find-blood'
  | 'compatibility'
  | 'emergency'
  | 'register-donor'
  | 'about'
  | 'login'
  | 'admin';

export interface DonorProfile {
  id: string;
  uid: string;
  displayName: string;
  bloodGroup: BloodGroup;
  city: string;
  state: string;
  isAvailable: boolean;
  lastDonationDate: string;
  donationCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DonorPrivateContact {
  uid: string;
  phone: string;
  email: string;
  preferredContactMethod: 'phone' | 'email' | 'both';
  updatedAt?: unknown;
}

export type RequestUrgency = 'critical' | 'urgent' | 'standard';
export type RequestStatus = 'open' | 'matched' | 'fulfilled' | 'cancelled';

export interface EmergencyRequest {
  id: string;
  requesterUid: string;
  patientLabel: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  hospitalName: string;
  city: string;
  urgency: RequestUrgency;
  status: RequestStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DonorInquiry {
  id: string;
  donorId: string;
  donorUid: string;
  senderUid: string;
  senderName: string;
  bloodGroup: BloodGroup;
  hospitalName: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeamMember {
  id: string;
  order: number;
  name: string;
  roleLabel: string;
  description: string;
  photoUrl: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface CollegeInfo {
  collegeName: string;
  collegeLogoUrl: string;
  department: string;
  academicYear: string;
  projectGuideName: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export const DEFAULT_TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'member_1',
    order: 1,
    name: 'Thejas K M',
    roleLabel: 'Team Member',
    description:
      'Contributing to the design, development, and coordination of the Blood Donor & Emergency Blood Availability Portal.',
    photoUrl: '',
  },
  {
    id: 'member_2',
    order: 2,
    name: 'Sunil M',
    roleLabel: 'Team Member',
    description:
      'Contributing to the architecture, donor discovery workflows, and testing of the Blood Donor & Emergency Blood Availability Portal.',
    photoUrl: '',
  },
  {
    id: 'member_3',
    order: 3,
    name: 'Shiavabhod',
    roleLabel: 'Team Member',
    description:
      'Contributing to the interface engineering, compatibility features, and reliability of the Blood Donor & Emergency Blood Availability Portal.',
    photoUrl: '',
  },
  {
    id: 'member_4',
    order: 4,
    name: 'Shreeshail Indi',
    roleLabel: 'Team Member',
    description:
      'Contributing to data organization, emergency request flows, and deployment of the Blood Donor & Emergency Blood Availability Portal.',
    photoUrl: '',
  },
];

export const DEFAULT_COLLEGE_INFO: CollegeInfo = {
  collegeName: '',
  collegeLogoUrl: '',
  department: '',
  academicYear: '',
  projectGuideName: '',
};

export interface CompatibilityInfo {
  canReceiveFrom: BloodGroup[];
  canDonateTo: BloodGroup[];
  plasmaCompatibleFrom: BloodGroup[];
  clinicalNote: string;
}

export const BLOOD_COMPATIBILITY: Record<BloodGroup, CompatibilityInfo> = {
  'O-': {
    canReceiveFrom: ['O-'],
    canDonateTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    plasmaCompatibleFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    clinicalNote: 'Universal red blood cell donor; receives only O- red cells.',
  },
  'O+': {
    canReceiveFrom: ['O-', 'O+'],
    canDonateTo: ['O+', 'A+', 'B+', 'AB+'],
    plasmaCompatibleFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    clinicalNote: 'Most common blood group; compatible with all Rh-positive recipients.',
  },
  'A-': {
    canReceiveFrom: ['O-', 'A-'],
    canDonateTo: ['A-', 'A+', 'AB-', 'AB+'],
    plasmaCompatibleFrom: ['A-', 'A+', 'AB-', 'AB+'],
    clinicalNote: 'Can donate red cells to A and AB groups; receives O- or A-.',
  },
  'A+': {
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+'],
    canDonateTo: ['A+', 'AB+'],
    plasmaCompatibleFrom: ['A-', 'A+', 'AB-', 'AB+'],
    clinicalNote: 'Second most common blood group; compatible with A+ and AB+ recipients.',
  },
  'B-': {
    canReceiveFrom: ['O-', 'B-'],
    canDonateTo: ['B-', 'B+', 'AB-', 'AB+'],
    plasmaCompatibleFrom: ['B-', 'B+', 'AB-', 'AB+'],
    clinicalNote: 'Rare Rh-negative group; vital for B- and B+ emergency transfusions.',
  },
  'B+': {
    canReceiveFrom: ['O-', 'O+', 'B-', 'B+'],
    canDonateTo: ['B+', 'AB+'],
    plasmaCompatibleFrom: ['B-', 'B+', 'AB-', 'AB+'],
    clinicalNote: 'Compatible with B+ and AB+ recipients; receives O and B groups.',
  },
  'AB-': {
    canReceiveFrom: ['O-', 'A-', 'B-', 'AB-'],
    canDonateTo: ['AB-', 'AB+'],
    plasmaCompatibleFrom: ['AB-', 'AB+'],
    clinicalNote: 'Universal Rh-negative plasma donor; receives all Rh-negative red cells.',
  },
  'AB+': {
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    canDonateTo: ['AB+'],
    plasmaCompatibleFrom: ['AB-', 'AB+'],
    clinicalNote: 'Universal red blood cell recipient; universal plasma donor.',
  },
};

export const BOOTSTRAPPED_ADMIN_EMAIL = 'thejaskm2007@gmail.com';
