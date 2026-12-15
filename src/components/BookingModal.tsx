import { useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, X } from 'lucide-react';
import { ActionResult, SessionBooking, SkillOffer } from '../types/skillswap';
import { formatRelativeTime, formatSlotRange } from '../utils/formatters';

interface BookingModalProps {
  offer: SkillOffer;
  mentorName: string;
  activeMemberId: string;
  activeBalance: number;
  activeBookingCount: number;
  onClose: () => void;
  onBookSlot: (offerId: string, slotId: string) => ActionResult<SessionBooking>;
  onGoToSessions: () => void;
}

export function BookingModal({
  offer,
  mentorName,
  activeMemberId,
  activeBalance,
  activeBookingCount,
  onClose,
  onBookSlot,
  onGoToSessions,
}: BookingModalProps) {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedSession, setConfirmedSession] = useState<SessionBooking | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const now = Date.now();
  const isOwnOffer = offer.mentorId === activeMemberId;

  // Show future slots plus any active upcoming booked slots so taken-slot validation can also be inspected/tested
  const visibleSlots = [...offer.slots]
    .filter((s) => s.endTime > now)
    .sort((a, b) => a.startTime - b.startTime);

  const handleBook = (slotId: string) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSelectedSlotId(slotId);
    setErrorMsg(null);

    const result = onBookSlot(offer.id, slotId);
    if (result.ok && result.data) {
      setConfirmedSession(result.data);
    } else {
      setErrorMsg(result.error ?? 'Unable to complete booking.');
    }
    setIsSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              {offer.category} · {offer.level} · {offer.duration} min
            </p>
            <h2 id="booking-modal-title" className="text-lg font-semibold text-slate-900 mt-0.5">
              {offer.title}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">Mentor: {mentorName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Account & Cost Summary */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-sm">
            <div>
              <div className="text-xs text-slate-500">Session Cost</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Your Balance</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {activeBalance} {activeBalance === 1 ? 'credit' : 'credits'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Active Bookings</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {activeBookingCount} / 3
              </div>
            </div>
          </div>

          {isOwnOffer && !confirmedSession && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                You are the mentor for this offer. Members cannot book their own skill offers.
              </span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold">Booking Rejected</div>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {confirmedSession ? (
            <div className="p-5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-semibold text-emerald-950">
                    Session Booked Successfully
                  </h3>
                  <p className="text-sm text-emerald-900 mt-1">
                    Booking ID:{' '}
                    <span className="font-mono font-bold tabular-nums">{confirmedSession.id}</span>
                  </p>
                  <p className="text-sm text-emerald-800 mt-1">
                    {formatSlotRange(confirmedSession.startTime, confirmedSession.endTime)} ·{' '}
                    <span className="font-mono tabular-nums">
                      -{confirmedSession.creditCost} credits
                    </span>{' '}
                    recorded in your ledger.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onGoToSessions}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  View in My Sessions
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  Back to Marketplace
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900">
                Available Time Slots (Next 7 Days)
              </h3>
              {visibleSlots.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                  No upcoming slots are scheduled for this offer.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                  {visibleSlots.map((slot) => {
                    const isTaken = slot.bookedSessionId !== null;
                    const isPast = slot.startTime <= now;
                    const isSelected = selectedSlotId === slot.id;

                    return (
                      <div
                        key={slot.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 ${
                          isSelected ? 'bg-slate-50' : 'bg-white'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                            <Calendar className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="tabular-nums">
                              {formatSlotRange(slot.startTime, slot.endTime)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 pl-6">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            <span>Starts {formatRelativeTime(slot.startTime, now)}</span>
                            <span aria-hidden="true">·</span>
                            {isTaken ? (
                              <span className="font-medium text-red-700">Taken</span>
                            ) : isPast ? (
                              <span className="font-medium text-slate-500">Past</span>
                            ) : (
                              <span className="font-medium text-emerald-700">Open (1 seat)</span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleBook(slot.id)}
                          disabled={isSubmitting}
                          className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            isTaken || isPast || isOwnOffer
                              ? 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {isTaken
                            ? 'Attempt Taken Slot'
                            : isPast
                              ? 'Slot Started'
                              : isOwnOffer
                                ? 'Test Self-Book Block'
                                : `Book (${offer.creditCost} cr)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
