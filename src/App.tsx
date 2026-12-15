import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { MySessionsView } from './components/MySessionsView';
import { WalletView } from './components/WalletView';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getActiveLearnerBookings,
  getMemberBalance,
  getMemberById,
  getMemberLedgerSum,
  getMentorLeaderboard,
  loadState,
  rateSession,
  resetDemoState,
  switchActiveMember,
} from './engine/skillswapEngine';
import { AppTab, CreateOfferInput, SkillSwapState } from './types/skillswap';

const NAV_TABS: { id: AppTab; label: string }[] = [
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'mentor', label: 'Mentor Desk' },
];

export default function App() {
  const [state, setState] = useState<SkillSwapState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('marketplace');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const activeMember = useMemo(
    () => getMemberById(state, state.activeMemberId) ?? state.members[0],
    [state]
  );

  const activeBalance = useMemo(
    () => getMemberBalance(state, activeMember.id),
    [state, activeMember.id]
  );

  const activeLedgerSum = useMemo(
    () => getMemberLedgerSum(state, activeMember.id),
    [state, activeMember.id]
  );

  const activeLedgerEntries = useMemo(
    () => state.ledger.filter((e) => e.memberId === activeMember.id),
    [state.ledger, activeMember.id]
  );

  const activeLearnerSessions = useMemo(
    () => state.sessions.filter((s) => s.learnerId === activeMember.id),
    [state.sessions, activeMember.id]
  );

  const activeBookingCount = useMemo(
    () => getActiveLearnerBookings(state, activeMember.id).length,
    [state, activeMember.id]
  );

  const activeMentorOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id]
  );

  const activeMentorSessions = useMemo(
    () => state.sessions.filter((s) => s.mentorId === activeMember.id),
    [state.sessions, activeMember.id]
  );

  const leaderboardRows = useMemo(() => getMentorLeaderboard(state), [state]);

  const handleMemberSwitch = (memberId: string) => {
    setState((prev) => switchActiveMember(prev, memberId));
    const chosen = state.members.find((m) => m.id === memberId);
    if (chosen) {
      setBannerMsg(`Switched active demo member to ${chosen.name}.`);
    }
  };

  const handleResetDemo = () => {
    const fresh = resetDemoState(Date.now());
    setState(fresh);
    setBannerMsg('Demo data restored to initial seeded state with fresh time slots.');
  };

  const handleBookSlot = (offerId: string, slotId: string) => {
    const result = bookSession(state, activeMember.id, offerId, slotId, Date.now());
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleCancelSession = (sessionId: string) => {
    const result = cancelSession(state, activeMember.id, sessionId, Date.now());
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleRateSession = (sessionId: string, rating: number) => {
    const result = rateSession(state, activeMember.id, sessionId, rating, Date.now());
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleCreateOffer = (input: CreateOfferInput) => {
    const result = createOffer(state, activeMember.id, input, Date.now());
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  const handleCompleteSession = (sessionId: string) => {
    const result = completeSession(state, activeMember.id, sessionId, Date.now());
    if (result.ok) {
      setState(result.state);
    }
    return result;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('marketplace')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
          >
            SkillSwap
          </button>

          {/* Zone 2: Concise Navigation Links (Desktop) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-blue-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Control (Demo Member Switcher) */}
          <div className="flex items-center shrink-0">
            <label htmlFor="member-switcher" className="sr-only">
              Switch demo member
            </label>
            <select
              id="member-switcher"
              value={activeMember.id}
              onChange={(e) => handleMemberSwitch(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 max-w-[230px] truncate"
            >
              {state.members.map((member) => {
                const bal = getMemberBalance(state, member.id);
                return (
                  <option key={member.id} value={member.id}>
                    {member.name} ({bal} cr)
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-100 px-4 flex items-center gap-4 overflow-x-auto"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-blue-600 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Landing Heading & Workspace Toolbar */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
              SkillSwap Peer Exchange · Enrolment No.{' '}
              <span className="font-mono tabular-nums text-blue-700">2601030168</span>
            </h1>
            <p className="text-sm text-slate-600">
              Teach one hour. Learn one hour. Keep every credit honest.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            <div className="text-xs text-slate-600 space-y-0.5">
              <div>
                Active Member:{' '}
                <span className="font-semibold text-slate-900">{activeMember.name}</span>
              </div>
              <div className="font-mono tabular-nums">
                Balance: <strong className="text-slate-900">{activeBalance} credits</strong> ·{' '}
                Active Bookings: <strong className="text-slate-900">{activeBookingCount}/3</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Demo
            </button>
          </div>
        </section>

        {bannerMsg && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-950"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              <span>{bannerMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-xs font-medium underline underline-offset-2 shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Module Content */}
        {activeTab === 'marketplace' && (
          <MarketplaceView
            offers={state.offers}
            members={state.members}
            activeMemberId={activeMember.id}
            activeBalance={activeBalance}
            activeBookingCount={activeBookingCount}
            leaderboardRows={leaderboardRows}
            onBookSlot={handleBookSlot}
            onGoToSessions={() => setActiveTab('sessions')}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            state={state}
            activeMember={activeMember}
            balance={activeBalance}
            ledgerSum={activeLedgerSum}
            entries={activeLedgerEntries}
            onGoToMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'sessions' && (
          <MySessionsView
            sessions={activeLearnerSessions}
            members={state.members}
            activeMember={activeMember}
            onCancelSession={handleCancelSession}
            onRateSession={handleRateSession}
            onGoToMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            activeMember={activeMember}
            members={state.members}
            mentorOffers={activeMentorOffers}
            mentorSessions={activeMentorSessions}
            onCreateOffer={handleCreateOffer}
            onCompleteSession={handleCompleteSession}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>SkillSwap · Enrolment No. 2601030168</span>
          <div className="flex flex-wrap items-center gap-4">
            <span>All balances, bookings, and ratings persist locally in browser storage.</span>
            <a
              href="/skillswap-2601030168.zip"
              download="skillswap-2601030168.zip"
              className="font-medium text-blue-700 hover:text-blue-800 underline underline-offset-2 whitespace-nowrap"
            >
              Download Static ZIP
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
