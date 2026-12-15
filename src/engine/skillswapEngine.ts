import { createSeedState } from '../data/seed';
import {
  ActionResult,
  CreateOfferInput,
  LedgerEntry,
  Member,
  MentorLeaderboardRow,
  SessionBooking,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from '../types/skillswap';
import { formatSlotRange } from '../utils/formatters';

export const STORAGE_KEY = 'skillswap_platform_state_v1';
export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const SKILL_CATEGORIES = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Academics',
  'Data',
] as const;

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;

/**
 * Loads state from localStorage or generates fresh seed data if missing/corrupt.
 */
export function loadState(now: number = Date.now()): SkillSwapState {
  if (typeof window === 'undefined') {
    return createSeedState(now);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState(now);
      saveState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as SkillSwapState;
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.sessions) ||
      !Array.isArray(parsed.ledger)
    ) {
      const seeded = createSeedState(now);
      saveState(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    const seeded = createSeedState(now);
    saveState(seeded);
    return seeded;
  }
}

export function saveState(state: SkillSwapState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetDemoState(now: number = Date.now()): SkillSwapState {
  const fresh = createSeedState(now);
  saveState(fresh);
  return fresh;
}

/**
 * Enforces Balance = Starting Credits (10) + Sum(Member Ledger Entries).
 */
export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  const member = state.members.find((m) => m.id === memberId);
  const start = member ? member.startingCredits : STARTING_CREDITS;
  const ledgerSum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return start + ledgerSum;
}

export function getMemberLedgerSum(state: SkillSwapState, memberId: string): number {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

export function getMemberById(state: SkillSwapState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getActiveLearnerBookings(state: SkillSwapState, learnerId: string): SessionBooking[] {
  return state.sessions.filter((s) => s.learnerId === learnerId && s.status === 'Booked');
}

export function getOpenSlotsForOffer(offer: SkillOffer, now: number = Date.now()): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.bookedSessionId === null && slot.startTime > now)
    .sort((a, b) => a.startTime - b.startTime);
}

export function getOfferAverageRating(offer: SkillOffer): number {
  if (offer.ratingCount === 0) return 0;
  return offer.ratingSum / offer.ratingCount;
}

export function calculateCancellationRefund(
  creditCost: number,
  startTime: number,
  now: number = Date.now()
): { refundAmount: number; isFullRefund: boolean; msRemaining: number } {
  const msRemaining = startTime - now;
  const isFullRefund = msRemaining >= TWO_HOURS_MS;
  const refundAmount = isFullRefund ? creditCost : Math.floor(creditCost * 0.5);
  return { refundAmount, isFullRefund, msRemaining };
}

export function switchActiveMember(state: SkillSwapState, memberId: string): SkillSwapState {
  const exists = state.members.some((m) => m.id === memberId);
  if (!exists) return state;
  const next = { ...state, activeMemberId: memberId };
  saveState(next);
  return next;
}

/**
 * Centralized atomic booking handler.
 * Enforces all 5 booking blocks and keeps wallet, ledger, slots, and sessions consistent.
 */
export function bookSession(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: number = Date.now()
): ActionResult<SessionBooking> {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member profile could not be found.', state };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer no longer exists.', state };
  }

  const mentor = state.members.find((m) => m.id === offer.mentorId);
  if (!mentor) {
    return { ok: false, error: 'Offer mentor profile could not be found.', state };
  }

  // Block 1: Self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      error: 'You cannot book your own skill offer.',
      state,
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.', state };
  }

  // Block 2a: Already taken slot (check both slot pointer and active sessions for idempotency)
  const slotHasActiveBooking = state.sessions.some(
    (s) => s.slotId === slotId && s.status === 'Booked'
  );
  if (slot.bookedSessionId !== null || slotHasActiveBooking) {
    return {
      ok: false,
      error: 'This time slot is already taken by another learner.',
      state,
    };
  }

  // Block 2b: Slot in the past
  if (slot.startTime <= now) {
    return {
      ok: false,
      error: 'This time slot is in the past and cannot be booked.',
      state,
    };
  }

  // Block 3: Maximum 3 active bookings per learner
  const activeBookings = getActiveLearnerBookings(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: you already hold ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel an existing session first.`,
      state,
    };
  }

  // Block 4: Overlapping session for learner
  const overlapping = activeBookings.find(
    (s) => slot.startTime < s.endTime && s.startTime < slot.endTime
  );
  if (overlapping) {
    return {
      ok: false,
      error: `Time conflict: this slot overlaps with your active session "${overlapping.skillTitle}" (${overlapping.id}, ${formatSlotRange(overlapping.startTime, overlapping.endTime)}).`,
      state,
    };
  }

  // Block 5: Insufficient credits
  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      error: `Insufficient credits: this session costs ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'}, but your balance is ${balance}.`,
      state,
    };
  }

  // Atomic state commit
  const sessionId = `SS-${state.nextSessionNumber}`;
  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const newSession: SessionBooking = {
    id: sessionId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    skillTitle: offer.title,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: now,
    completedAt: null,
    cancelledAt: null,
    refundAmount: null,
    rating: null,
    ratedAt: null,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'booking',
    amount: -offer.creditCost,
    timestamp: now,
    sessionId,
    skillTitle: offer.title,
    counterpartyName: mentor.name,
    note: `Booked session with ${mentor.name}`,
  };

  const updatedOffers = state.offers.map((o) =>
    o.id !== offer.id
      ? o
      : {
          ...o,
          slots: o.slots.map((sl) =>
            sl.id === slot.id ? { ...sl, bookedSessionId: sessionId } : sl
          ),
        }
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    sessions: [newSession, ...state.sessions],
    ledger: [newLedgerEntry, ...state.ledger],
    nextSessionNumber: state.nextSessionNumber + 1,
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  saveState(nextState);
  return {
    ok: true,
    message: `Booking confirmed (${sessionId}). ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} deducted.`,
    data: newSession,
    state: nextState,
  };
}

/**
 * Centralized atomic cancellation handler.
 * Enforces status === 'Booked' and the exact 2-hour refund threshold (rounded down).
 */
export function cancelSession(
  state: SkillSwapState,
  learnerId: string,
  sessionId: string,
  now: number = Date.now()
): ActionResult<{ refundAmount: number; isFullRefund: boolean }> {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Session booking could not be found.', state };
  }

  if (session.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.', state };
  }

  if (session.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot cancel: this session is already ${session.status}.`,
      state,
    };
  }

  // Prevent duplicate refund ledger entries
  const alreadyRefunded = state.ledger.some(
    (l) => l.sessionId === sessionId && l.type === 'refund'
  );
  if (alreadyRefunded) {
    return { ok: false, error: 'A refund has already been issued for this session.', state };
  }

  const { refundAmount, isFullRefund } = calculateCancellationRefund(
    session.creditCost,
    session.startTime,
    now
  );

  const mentor = state.members.find((m) => m.id === session.mentorId);
  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const refundEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'refund',
    amount: refundAmount,
    timestamp: now,
    sessionId: session.id,
    skillTitle: session.skillTitle,
    counterpartyName: mentor?.name ?? 'Mentor',
    note: isFullRefund
      ? 'Full cancellation refund (>= 2 hours before start)'
      : '50% cancellation refund (< 2 hours before start, rounded down)',
  };

  const updatedSessions = state.sessions.map((s) =>
    s.id === sessionId
      ? {
          ...s,
          status: 'Cancelled' as const,
          cancelledAt: now,
          refundAmount,
        }
      : s
  );

  // Free the slot so it becomes bookable again
  const updatedOffers = state.offers.map((o) =>
    o.id !== session.offerId
      ? o
      : {
          ...o,
          slots: o.slots.map((sl) =>
            sl.id === session.slotId ? { ...sl, bookedSessionId: null } : sl
          ),
        }
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    sessions: updatedSessions,
    ledger: [refundEntry, ...state.ledger],
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  saveState(nextState);
  return {
    ok: true,
    message: isFullRefund
      ? `Session ${session.id} cancelled (>= 2h notice). Full refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} credited and slot reopened.`
      : `Session ${session.id} cancelled (< 2h notice). 50% rounded-down refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} credited and slot reopened.`,
    data: { refundAmount, isFullRefund },
    state: nextState,
  };
}

/**
 * Centralized atomic completion handler for mentors.
 * Enforces status === 'Booked' and now >= startTime before transferring credits to mentor.
 */
export function completeSession(
  state: SkillSwapState,
  mentorId: string,
  sessionId: string,
  now: number = Date.now()
): ActionResult {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Session booking could not be found.', state };
  }

  if (session.mentorId !== mentorId) {
    return { ok: false, error: 'Only the offer mentor can mark this session completed.', state };
  }

  if (session.status === 'Cancelled') {
    return { ok: false, error: 'Cancelled sessions cannot be marked as completed.', state };
  }

  if (session.status === 'Completed') {
    return { ok: false, error: 'This session is already marked as completed.', state };
  }

  if (now < session.startTime) {
    return {
      ok: false,
      error: 'Too early: a session can only be marked Completed after its scheduled start time.',
      state,
    };
  }

  // Prevent duplicate mentor payouts
  const alreadyPaid = state.ledger.some(
    (l) => l.sessionId === sessionId && l.type === 'earning'
  );
  if (alreadyPaid) {
    return { ok: false, error: 'Earnings have already been credited for this session.', state };
  }

  const learner = state.members.find((m) => m.id === session.learnerId);
  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: mentorId,
    type: 'earning',
    amount: session.creditCost,
    timestamp: now,
    sessionId: session.id,
    skillTitle: session.skillTitle,
    counterpartyName: learner?.name ?? 'Learner',
    note: `Completed session taught to ${learner?.name ?? 'Learner'}`,
  };

  const updatedSessions = state.sessions.map((s) =>
    s.id === sessionId
      ? {
          ...s,
          status: 'Completed' as const,
          completedAt: now,
        }
      : s
  );

  const nextState: SkillSwapState = {
    ...state,
    sessions: updatedSessions,
    ledger: [earningEntry, ...state.ledger],
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  saveState(nextState);
  return {
    ok: true,
    message: `Session ${session.id} completed. +${session.creditCost} credit${session.creditCost === 1 ? '' : 's'} added to your wallet.`,
    state: nextState,
  };
}

/**
 * Centralized single-rating handler for Completed sessions.
 */
export function rateSession(
  state: SkillSwapState,
  learnerId: string,
  sessionId: string,
  rating: number,
  now: number = Date.now()
): ActionResult {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Session could not be found.', state };
  }

  if (session.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner who attended can rate this session.', state };
  }

  if (session.status !== 'Completed') {
    return { ok: false, error: 'You can only rate a session after it is Completed.', state };
  }

  if (session.rating !== null) {
    return {
      ok: false,
      error: 'Rating already submitted: you may only rate a completed session once.',
      state,
    };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Rating must be a whole number between 1 and 5.', state };
  }

  const updatedSessions = state.sessions.map((s) =>
    s.id === sessionId ? { ...s, rating, ratedAt: now } : s
  );

  const updatedOffers = state.offers.map((o) =>
    o.id === session.offerId
      ? {
          ...o,
          ratingSum: o.ratingSum + rating,
          ratingCount: o.ratingCount + 1,
        }
      : o
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    sessions: updatedSessions,
  };

  saveState(nextState);
  return {
    ok: true,
    message: `Thanks! Rated "${session.skillTitle}" ${rating}/5 stars.`,
    state: nextState,
  };
}

/**
 * Centralized offer creation validator & mutator for Mentor Desk.
 */
export function createOffer(
  state: SkillSwapState,
  mentorId: string,
  input: CreateOfferInput,
  now: number = Date.now()
): ActionResult<SkillOffer> {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Active mentor profile not found.', state };
  }

  const trimmedTitle = input.title.trim();
  const trimmedDesc = input.description.trim();

  if (trimmedTitle.length < 3) {
    return { ok: false, error: 'Offer title must be at least 3 characters long.', state };
  }

  if (trimmedDesc.length < 10) {
    return { ok: false, error: 'Please provide a brief description (at least 10 characters).', state };
  }

  if (!SKILL_CATEGORIES.includes(input.category)) {
    return { ok: false, error: 'Select a valid skill category.', state };
  }

  if (!SKILL_LEVELS.includes(input.level)) {
    return { ok: false, error: 'Select a valid skill level.', state };
  }

  if (input.duration !== 30 && input.duration !== 60) {
    return { ok: false, error: 'Session duration must be 30 or 60 minutes.', state };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return { ok: false, error: 'Credit cost must be a whole number from 1 to 5.', state };
  }

  if (!Array.isArray(input.slotStartTimes) || input.slotStartTimes.length === 0) {
    return {
      ok: false,
      error: 'At least one future time slot is required to publish an offer.',
      state,
    };
  }

  const durationMs = input.duration * 60 * 1000;
  const sortedStarts = [...input.slotStartTimes].sort((a, b) => a - b);

  for (let i = 0; i < sortedStarts.length; i++) {
    const start = sortedStarts[i];
    if (!Number.isFinite(start) || start <= now) {
      return {
        ok: false,
        error: 'All time slots must be scheduled in the future.',
        state,
      };
    }
    if (start > now + SEVEN_DAYS_MS) {
      return {
        ok: false,
        error: 'Time slots must be scheduled within the next 7 days.',
        state,
      };
    }
    if (i > 0 && start < sortedStarts[i - 1] + durationMs) {
      return {
        ok: false,
        error: 'Two time slots on the same offer cannot overlap each other.',
        state,
      };
    }
  }

  const offerId = `o${state.nextOfferNumber}`;
  const slots: TimeSlot[] = sortedStarts.map((start, idx) => ({
    id: `s-${offerId}-${idx + 1}`,
    startTime: start,
    endTime: start + durationMs,
    bookedSessionId: null,
  }));

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId,
    title: trimmedTitle,
    description: trimmedDesc,
    category: input.category,
    level: input.level,
    duration: input.duration,
    creditCost: input.creditCost,
    ratingSum: 0,
    ratingCount: 0,
    slots,
    createdAt: now,
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferNumber: state.nextOfferNumber + 1,
  };

  saveState(nextState);
  return {
    ok: true,
    message: `Published offer "${newOffer.title}" with ${slots.length} open slot${slots.length === 1 ? '' : 's'}.`,
    data: newOffer,
    state: nextState,
  };
}

/**
 * Computes leaderboard of mentors ranked by completed sessions taught, then credits earned.
 */
export function getMentorLeaderboard(state: SkillSwapState): MentorLeaderboardRow[] {
  return state.members
    .map((member) => {
      const completedTaught = state.sessions.filter(
        (s) => s.mentorId === member.id && s.status === 'Completed'
      );
      const creditsEarned = state.ledger
        .filter((l) => l.memberId === member.id && l.type === 'earning')
        .reduce((sum, l) => sum + l.amount, 0);

      const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
      const totalRatingSum = mentorOffers.reduce((sum, o) => sum + o.ratingSum, 0);
      const totalReviews = mentorOffers.reduce((sum, o) => sum + o.ratingCount, 0);

      return {
        mentorId: member.id,
        mentorName: member.name,
        major: member.major,
        completedSessions: completedTaught.length,
        creditsEarned,
        averageRating: totalReviews > 0 ? totalRatingSum / totalReviews : 0,
        totalReviews,
        activeOffers: mentorOffers.length,
      };
    })
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      if (b.creditsEarned !== a.creditsEarned) {
        return b.creditsEarned - a.creditsEarned;
      }
      return b.averageRating - a.averageRating;
    });
}

/**
 * Generates RFC-4180 CSV content for a member's credit ledger.
 */
export function buildLedgerCsv(state: SkillSwapState, memberId: string): string {
  const member = getMemberById(state, memberId);
  const entries = state.ledger
    .filter((l) => l.memberId === memberId)
    .sort((a, b) => b.timestamp - a.timestamp);

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = ['Ledger ID', 'Member', 'Date/Time (ISO)', 'Type', 'Amount (Credits)', 'Session ID', 'Skill Title', 'Counterparty', 'Note'];
  const rows = entries.map((e) => [
    e.id,
    member?.name ?? memberId,
    new Date(e.timestamp).toISOString(),
    e.type,
    e.amount > 0 ? `+${e.amount}` : String(e.amount),
    e.sessionId,
    e.skillTitle,
    e.counterpartyName,
    e.note,
  ]);

  return [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
}
