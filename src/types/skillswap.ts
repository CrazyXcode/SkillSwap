export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Music'
  | 'Languages'
  | 'Academics'
  | 'Data';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type SessionStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export type AppTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export interface Member {
  id: string;
  name: string;
  major: string;
  year: string;
  startingCredits: number;
}

export interface TimeSlot {
  id: string;
  startTime: number; // Epoch ms
  endTime: number; // Epoch ms
  bookedSessionId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number; // Integer 1-5
  ratingSum: number;
  ratingCount: number;
  slots: TimeSlot[];
  createdAt: number;
}

export interface SessionBooking {
  id: string; // e.g. SS-1001
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  skillTitle: string;
  startTime: number;
  endTime: number;
  creditCost: number;
  status: SessionStatus;
  createdAt: number;
  completedAt: number | null;
  cancelledAt: number | null;
  refundAmount: number | null;
  rating: number | null; // 1-5 once Completed
  ratedAt: number | null;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // Negative for booking, positive for refund/earning
  timestamp: number;
  sessionId: string;
  skillTitle: string;
  counterpartyName: string;
  note: string;
}

export interface SkillSwapState {
  activeMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  sessions: SessionBooking[];
  ledger: LedgerEntry[];
  nextSessionNumber: number;
  nextOfferNumber: number;
  nextLedgerNumber: number;
  seededAt: number;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  message?: string;
  data?: T;
  state: SkillSwapState;
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number;
  slotStartTimes: number[];
}

export interface MentorLeaderboardRow {
  mentorId: string;
  mentorName: string;
  major: string;
  completedSessions: number;
  creditsEarned: number;
  averageRating: number;
  totalReviews: number;
  activeOffers: number;
}
