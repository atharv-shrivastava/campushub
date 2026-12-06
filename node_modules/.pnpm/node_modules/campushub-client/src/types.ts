export type UserRole = 'STUDENT' | 'CLUB' | 'BUSINESS' | 'ADMIN';

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  year: number;
  semester: number;
  credits: number;
}

export interface DepartmentItem {
  id: string;
  code: string;
  name: string;
  subjects: SubjectItem[];
}

export interface CollegeItem {
  id: string;
  name: string;
  shortName: string;
  city: string;
  state: string;
  domain?: string;
  accentColor: string;
  departments: DepartmentItem[];
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  verificationStatus: string;
  karmaPoints: number;
  karmaLevel: string;
  avatarUrl?: string | null;
  notificationPrefs?: Record<string, boolean>;
  privacyPrefs?: Record<string, boolean>;
  studentProfile?: {
    id: string;
    collegeId: string;
    branchCode: string;
    branchName: string;
    academicYear: number;
    semester: number;
    bio: string;
    college?: CollegeItem;
  } | null;
  ownedClubs?: {
    id: string;
    collegeId: string;
    name: string;
    verificationStatus: string;
    college?: CollegeItem;
  }[];
  businessProfile?: {
    id: string;
    businessName: string;
    verificationStatus: string;
    subscription?: {
      planTier: 'FREE' | 'PLUS' | 'PREMIUM';
      maxOffers: number;
    };
  } | null;
}

export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  body: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number | null;
  percentage: number | null;
}

export interface PollItem {
  id: string;
  question: string;
  closesAt: string;
  isClosed: boolean;
  visibility: string;
  showResultsBeforeEnd: boolean;
  club?: { id: string; name: string } | null;
  totalVotes: number;
  myVote: string | null;
  canSeeResults: boolean;
  options: PollOption[];
}
