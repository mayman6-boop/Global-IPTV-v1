import { User } from 'firebase/auth';

export interface Permissions {
  canCopy: boolean;
  canManageUsers: boolean;
  canManagePlaylists: boolean;
  canManageRoles: boolean;
  canBan: boolean;
}

export interface Role {
  id: string;
  name: string;
  permissions: Permissions;
  isSystem?: boolean;
}

export interface Recommendation {
  id?: string;
  name?: string;
  url?: string;
  logo?: string;
  group?: string;
  score: number;
  reason: string;
  type?: "channel" | "category";
  value?: string;
}

export interface UserProfile {
  email: string;
  role: string;
  canCopy: boolean;
  iuid?: string; // Integrated Unique Identifier (Combines User ID + Secure UUID)
  isBanned?: boolean;
  bannedUntil?: string;
  description?: string;
  totalWatchTime?: number;
  recommendations?: Recommendation[];
}

export interface M3UApplication {
  id: string;
  userId: string;
  userIuid?: string;
  userEmail: string;
  status: 'pending' | 'accepted' | 'declined';
  timestamp: string;
  reason?: string;
  intendedUse?: string;
  platform?: string;
  duration?: string;
  agreedToTerms?: boolean;
  experienceLevel?: string;
  referralSource?: string;
  technicalDetails?: string;
}

export interface WatchEvent {
  id?: string;
  channelName: string;
  category: string;
  timestamp: string;
  duration: number;
}

export interface Channel {
  id?: string;
  name: string;
  url: string;
  logo: string;
  group: string;
  country?: string;
  category?: string;
  language?: string;
  referrer?: string;
  description?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}
