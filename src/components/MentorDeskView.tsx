import { FormEvent, useMemo, useState } from 'react';
import { AlertCircle, CalendarPlus, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { SKILL_CATEGORIES, SKILL_LEVELS } from '../engine/skillswapEngine';
import {
  ActionResult,
  CreateOfferInput,
  Member,
  SessionBooking,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillOffer,
} from '../types/skillswap';
import {
  formatRelativeTime,
  formatSlotRange,
  formatToDateTimeLocalInput,
} from '../utils/formatters';

interface MentorDeskViewProps {
  activeMember: Member;
  members: Member[];
  mentorOffers: SkillOffer[];
  mentorSessions: SessionBooking[];
  onCreateOffer: (input: CreateOfferInput) => ActionResult<SkillOffer>;
  onCompleteSession: (sessionId: string) => ActionResult;
}

export function MentorDeskView({
  activeMember,
  members,
  mentorOffers,
  mentorSessions,
  onCreateOffer,
  onCompleteSession,
}: MentorDeskViewProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [duration, setDuration] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<number>(2);

  const [slotInput, setSlotInput] = useState<string>(() =>
    formatToDateTimeLocalInput(Date.now() + 24 * 60 * 60 * 1000)
  );
  const [slotStartTimes, setSlotStartTimes] = useState<number[]>([]);
  const [formFeedback, setFormFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [sessionFeedback, setSessionFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) map.set(m.id, m.name);
    return map;
  }, [members]);

  const now = Date.now();

  // Mentor bookings sorted ascending by start time per spec
  const sortedBookings = useMemo(() => {
    return [...mentorSessions].sort((a, b) => a.startTime - b.startTime);
  }, [mentorSessions]);

  const handleAddSlotFromInput = () => {
    setFormFeedback(null);
    if (!slotInput) {
      setFormFeedback({ ok: false, text: 'Choose a date and time before adding a slot.' });
      return;
    }
    const ms = new Date(slotInput).getTime();
    if (!Number.isFinite(ms)) {
      setFormFeedback({ ok: false, text: 'Invalid date/time format.' });
      return;
    }
    if (ms <= Date.now()) {
      setFormFeedback({ ok: false, text: 'Slot must be scheduled in the future.' });
      return;
    }
    if (slotStartTimes.includes(ms)) {
      setFormFeedback({ ok: false, text: 'That exact slot is already in your list.' });
      return;
    }
    setSlotStartTimes((prev) => [...prev, ms].sort((a, b) => a - b));
  };

  const handleAddQuickSlot = (hoursFromNow: number) => {
    setFormFeedback(null);
    const ms = Date.now() + hoursFromNow * 60 * 60 * 1000;
    // Round to next clean minute to avoid duplicate ms collisions
    const rounded = Math.ceil(ms / 60000) * 60000;
    if (slotStartTimes.includes(rounded)) return;
    setSlotStartTimes((prev) => [...prev, rounded].sort((a, b) => a - b));
  };

  const handleRemoveSlot = (startMs: number) => {
    setSlotStartTimes((prev) => prev.filter((t) => t !== startMs));
  };

  const handleSubmitOffer = (e: FormEvent) => {
    e.preventDefault();
    const res = onCreateOffer({
      title,
      description,
      category,
      level,
      duration,
      creditCost,
      slotStartTimes,
    });

    if (res.ok) {
      setFormFeedback({ ok: true, text: res.message ?? 'Offer created.' });
      setTitle('');
      setDescription('');
      setSlotStartTimes([]);
    } else {
      setFormFeedback({ ok: false, text: res.error ?? 'Could not create offer.' });
    }
  };

  const handleComplete = (sessionId: string) => {
    const res = onCompleteSession(sessionId);
    setSessionFeedback({
      ok: res.ok,
      text: res.ok
        ? (res.message ?? 'Session marked completed.')
        : (res.error ?? 'Could not mark session completed.'),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Create New Offer Form */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Publish a Skill Offer</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create an offer as <span className="font-medium text-slate-700">{activeMember.name}</span>. Credits reach your wallet only after a session is marked Completed.
          </p>
        </div>

        {formFeedback && (
          <div
            role={formFeedback.ok ? 'status' : 'alert'}
            className={`flex items-start gap-2.5 p-3.5 rounded-lg border text-xs ${
              formFeedback.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {formFeedback.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{formFeedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmitOffer} className="space-y-4" noValidate>
          <div>
            <label htmlFor="offer-title" className="block text-xs font-medium text-slate-700 mb-1">
              Skill Title
            </label>
            <input
              id="offer-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Docker & Local Dev Containers"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="offer-category" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="offer-level" className="block text-xs font-medium text-slate-700 mb-1">
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {SKILL_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="offer-duration" className="block text-xs font-medium text-slate-700 mb-1">
                Duration
              </label>
              <select
                id="offer-duration"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) as SessionDuration)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div>
              <label htmlFor="offer-cost" className="block text-xs font-medium text-slate-700 mb-1">
                Credit Cost (1–5)
              </label>
              <select
                id="offer-cost"
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {[1, 2, 3, 4, 5].map((c) => (
                  <option key={c} value={c}>
                    {c} {c === 1 ? 'credit' : 'credits'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="offer-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Session Overview
            </label>
            <textarea
              id="offer-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will learners practice or build during this session?"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Time Slot Builder */}
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <label htmlFor="slot-datetime" className="block text-xs font-medium text-slate-700">
              Future Time Slots (within next 7 days)
            </label>
            <div className="flex gap-2">
              <input
                id="slot-datetime"
                type="datetime-local"
                value={slotInput}
                onChange={(e) => setSlotInput(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={handleAddSlotFromInput}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Slot
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Quick add:</span>
              <button
                type="button"
                onClick={() => handleAddQuickSlot(3)}
                className="px-2 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors"
              >
                +3 hours
              </button>
              <button
                type="button"
                onClick={() => handleAddQuickSlot(24)}
                className="px-2 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors"
              >
                +1 day
              </button>
              <button
                type="button"
                onClick={() => handleAddQuickSlot(48)}
                className="px-2 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors"
              >
                +2 days
              </button>
            </div>

            {slotStartTimes.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No slots added yet. Add at least 1 future slot to publish.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {slotStartTimes.map((startMs) => (
                  <li
                    key={startMs}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs bg-slate-50/50"
                  >
                    <span className="font-mono tabular-nums text-slate-800">
                      {formatSlotRange(startMs, startMs + duration * 60000)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(startMs)}
                      aria-label="Remove time slot"
                      className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            Publish Skill Offer
          </button>
        </form>
      </section>

      {/* Right: Bookings on Mentor's Offers & Owned Offers */}
      <div className="lg:col-span-7 space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Bookings on Your Offers
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sorted chronologically by start time. Sessions can be marked Completed only after they begin.
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-semibold text-slate-600 whitespace-nowrap">
              {sortedBookings.length} total
            </span>
          </div>

          {sessionFeedback && (
            <div
              role={sessionFeedback.ok ? 'status' : 'alert'}
              className={`mx-5 mt-4 flex items-start justify-between gap-3 p-3.5 rounded-lg border text-xs ${
                sessionFeedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <div className="flex items-start gap-2">
                {sessionFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{sessionFeedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setSessionFeedback(null)}
                className="underline underline-offset-2 shrink-0 font-medium"
              >
                Dismiss
              </button>
            </div>
          )}

          {sortedBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No learners have booked slots on your offers yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-5">Session</th>
                    <th className="py-2.5 px-4">Learner</th>
                    <th className="py-2.5 px-4">Start Time</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sortedBookings.map((session) => {
                    const learnerName = memberMap.get(session.learnerId) ?? 'Learner';
                    const hasStarted = now >= session.startTime;

                    return (
                      <tr key={session.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-slate-900">{session.skillTitle}</div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                            {session.id} · +{session.creditCost} cr on completion
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {learnerName}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-xs text-slate-800 tabular-nums">
                            {formatSlotRange(session.startTime, session.endTime)}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {hasStarted
                              ? `Started ${formatRelativeTime(session.startTime, now)}`
                              : `Starts ${formatRelativeTime(session.startTime, now)}`}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              session.status === 'Booked'
                                ? 'text-blue-700'
                                : session.status === 'Completed'
                                  ? 'text-emerald-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {session.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {session.status === 'Booked' ? (
                            <button
                              type="button"
                              onClick={() => handleComplete(session.id)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                                hasStarted
                                  ? 'text-white bg-emerald-700 hover:bg-emerald-800'
                                  : 'text-slate-700 bg-slate-100 border border-slate-300 hover:bg-slate-200'
                              }`}
                            >
                              {hasStarted ? 'Mark Completed' : 'Complete (Before Start)'}
                            </button>
                          ) : session.status === 'Completed' ? (
                            <span className="text-xs font-mono tabular-nums text-emerald-700 font-medium">
                              +{session.creditCost} cr paid
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Cancelled
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Summary of Active Member's Published Offers */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Your Published Offers ({mentorOffers.length})
            </h3>
          </div>
          {mentorOffers.length === 0 ? (
            <p className="text-xs text-slate-500">
              You have not published any skill offers yet. Use the form on the left to add one.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {mentorOffers.map((offer) => {
                const openCount = offer.slots.filter(
                  (sl) => sl.bookedSessionId === null && sl.startTime > now
                ).length;
                return (
                  <div
                    key={offer.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-sm bg-white"
                  >
                    <div>
                      <div className="font-medium text-slate-900">{offer.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {offer.category} · {offer.level} · {offer.duration} min ·{' '}
                        <span className="font-mono tabular-nums">{offer.creditCost} cr</span>
                      </div>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {openCount} / {offer.slots.length} open
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
