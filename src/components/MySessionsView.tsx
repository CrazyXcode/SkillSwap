import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Star } from 'lucide-react';
import { calculateCancellationRefund } from '../engine/skillswapEngine';
import { ActionResult, Member, SessionBooking, SessionStatus } from '../types/skillswap';
import { formatRelativeTime, formatSlotRange } from '../utils/formatters';

interface MySessionsViewProps {
  sessions: SessionBooking[];
  members: Member[];
  activeMember: Member;
  onCancelSession: (sessionId: string) => ActionResult<{ refundAmount: number; isFullRefund: boolean }>;
  onRateSession: (sessionId: string, rating: number) => ActionResult;
  onGoToMarketplace: () => void;
}

export function MySessionsView({
  sessions,
  members,
  activeMember,
  onCancelSession,
  onRateSession,
  onGoToMarketplace,
}: MySessionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | SessionStatus>('All');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [draftRatings, setDraftRatings] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) map.set(m.id, m.name);
    return map;
  }, [members]);

  const now = Date.now();

  const sortedSessions = useMemo(() => {
    return [...sessions]
      .filter((s) => statusFilter === 'All' || s.status === statusFilter)
      .sort((a, b) => b.startTime - a.startTime);
  }, [sessions, statusFilter]);

  const activeCount = sessions.filter((s) => s.status === 'Booked').length;

  const handleConfirmCancel = (sessionId: string) => {
    const res = onCancelSession(sessionId);
    setConfirmCancelId(null);
    setFeedback({
      ok: res.ok,
      text: res.ok ? (res.message ?? 'Session cancelled.') : (res.error ?? 'Cancellation failed.'),
    });
  };

  const handleSubmitRating = (sessionId: string) => {
    const chosen = draftRatings[sessionId] ?? 5;
    const res = onRateSession(sessionId, chosen);
    setFeedback({
      ok: res.ok,
      text: res.ok ? (res.message ?? 'Rating submitted.') : (res.error ?? 'Unable to submit rating.'),
    });
  };

  const statusColor = (status: SessionStatus) => {
    if (status === 'Booked') return 'text-blue-700';
    if (status === 'Completed') return 'text-emerald-700';
    return 'text-slate-500';
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Learner Sessions · {activeMember.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Active bookings: <span className="font-mono tabular-nums font-semibold text-slate-900">{activeCount} / 3</span> · Cancel ≥ 2h before start for 100% refund, &lt; 2h for 50% (rounded down).
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.ok ? 'status' : 'alert'}
          className={`flex items-start justify-between gap-3 p-4 rounded-xl border text-sm ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline underline-offset-2 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {sortedSessions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            {statusFilter === 'All' ? 'No learner sessions yet' : `No ${statusFilter.toLowerCase()} sessions`}
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Browse the Skill Marketplace to book an available time slot with a peer mentor.
          </p>
          <button
            type="button"
            onClick={onGoToMarketplace}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            Explore Skill Offers
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Booking ID</th>
                  <th className="py-2.5 px-4">Skill &amp; Mentor</th>
                  <th className="py-2.5 px-4">Date &amp; Time</th>
                  <th className="py-2.5 px-4 text-right">Credits</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedSessions.map((session) => {
                  const mentorName = memberMap.get(session.mentorId) ?? 'Mentor';
                  const refundPreview = calculateCancellationRefund(
                    session.creditCost,
                    session.startTime,
                    now
                  );
                  const isConfirming = confirmCancelId === session.id;
                  const draftStar = draftRatings[session.id] ?? 5;

                  return (
                    <tr key={session.id} className="hover:bg-slate-50/60 transition-colors align-top">
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {session.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{session.skillTitle}</div>
                        <div className="text-xs text-slate-500 mt-0.5">Mentor: {mentorName}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs text-slate-800 tabular-nums">
                          {formatSlotRange(session.startTime, session.endTime)}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {formatRelativeTime(session.startTime, now)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {session.creditCost} cr
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className={`text-xs font-semibold ${statusColor(session.status)}`}>
                          {session.status}
                        </div>
                        {session.status === 'Cancelled' && session.refundAmount !== null && (
                          <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                            Refunded {session.refundAmount} cr
                          </div>
                        )}
                        {session.status === 'Booked' && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {refundPreview.isFullRefund ? 'Full refund window' : '50% refund window'}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {session.status === 'Booked' && (
                          <div className="flex flex-col items-end gap-2">
                            {isConfirming ? (
                              <div className="flex flex-wrap items-center justify-end gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                                <span className="text-xs text-slate-700">
                                  Refund:{' '}
                                  <strong className="font-mono tabular-nums">
                                    +{refundPreview.refundAmount} cr
                                  </strong>{' '}
                                  ({refundPreview.isFullRefund ? '100%' : '50% floored'})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmCancel(session.id)}
                                  className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap"
                                >
                                  Confirm Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(session.id)}
                                className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
                              >
                                Cancel Session
                              </button>
                            )}
                          </div>
                        )}

                        {session.status === 'Completed' && (
                          <div className="flex items-center justify-end gap-2">
                            {session.rating !== null ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 font-mono tabular-nums">
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                                Rated {session.rating}/5
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-2">
                                <div className="inline-flex items-center gap-0.5" role="group" aria-label={`Rate ${session.skillTitle}`}>
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      onClick={() =>
                                        setDraftRatings((prev) => ({ ...prev, [session.id]: star }))
                                      }
                                      aria-label={`${star} star${star === 1 ? '' : 's'}`}
                                      className="p-0.5 hover:scale-110 transition-transform"
                                    >
                                      <Star
                                        className={`w-4 h-4 ${
                                          star <= draftStar
                                            ? 'text-amber-500 fill-amber-500'
                                            : 'text-slate-300'
                                        }`}
                                      />
                                    </button>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleSubmitRating(session.id)}
                                  className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                                >
                                  Submit Rating
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {session.status === 'Cancelled' && (
                          <span className="text-xs text-slate-400 whitespace-nowrap">
                            Slot released
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
