export interface SharedSubjectStat {
  name: string;
  seconds: number;
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  username: string;
  photoURL: string;
  friendCode: string;
  shareTotalTime: boolean;
  shareSubjects: boolean;
  allowRequests: boolean;
  todayDate: string; // YYYY-MM-DD
  todayTotalSeconds: number;
  todaySubjects: SharedSubjectStat[];
  updatedAt: unknown;
}

export interface FriendCodeIndex {
  code: string;
  uid: string;
  username: string;
  displayName: string;
  createdAt: unknown;
}

export interface UsernameIndex {
  username: string;
  uid: string;
  friendCode: string;
  displayName: string;
  createdAt: unknown;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected';

export interface FriendRequestRecord {
  id: string;
  fromUid: string;
  fromName: string;
  fromUsername: string;
  fromPhotoURL: string;
  toUid: string;
  toName: string;
  toUsername: string;
  status: FriendRequestStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface FriendshipRecord {
  id: string;
  memberA: string;
  memberB: string;
  requestId: string;
  createdAt: unknown;
}

export interface FriendDisplayStats {
  totalSeconds: number;
  subjects: SharedSubjectStat[];
  isStaleDay: boolean;
  showTotal: boolean;
  showSubjects: boolean;
}

export interface FriendSummary {
  friendshipId: string;
  friendUid: string;
  profile: PublicProfile | null;
  stats: FriendDisplayStats;
}
