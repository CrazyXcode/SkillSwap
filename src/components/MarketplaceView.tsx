import { useMemo, useState } from 'react';
import { ArrowUpDown, Search, Star } from 'lucide-react';
import {
  getOfferAverageRating,
  getOpenSlotsForOffer,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
} from '../engine/skillswapEngine';
import {
  ActionResult,
  Member,
  MentorLeaderboardRow,
  SessionBooking,
  SkillOffer,
} from '../types/skillswap';
import { formatAverageRating } from '../utils/formatters';
import { BookingModal } from './BookingModal';
import { LeaderboardPanel } from './LeaderboardPanel';

type SortOption = 'rating-desc' | 'cost-asc' | 'cost-desc';

interface MarketplaceViewProps {
  offers: SkillOffer[];
  members: Member[];
  activeMemberId: string;
  activeBalance: number;
  activeBookingCount: number;
  leaderboardRows: MentorLeaderboardRow[];
  onBookSlot: (offerId: string, slotId: string) => ActionResult<SessionBooking>;
  onGoToSessions: () => void;
}

export function MarketplaceView({
  offers,
  members,
  activeMemberId,
  activeBalance,
  activeBookingCount,
  leaderboardRows,
  onBookSlot,
  onGoToSessions,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('rating-desc');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) {
      map.set(m.id, m.name);
    }
    return map;
  }, [members]);

  const now = Date.now();

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return offers
      .filter((offer) => {
        const mentorName = (memberNameMap.get(offer.mentorId) ?? '').toLowerCase();
        const matchesSearch =
          q === '' ||
          offer.title.toLowerCase().includes(q) ||
          mentorName.includes(q);
        const matchesCategory =
          selectedCategory === 'All' || offer.category === selectedCategory;
        const matchesLevel = selectedLevel === 'All' || offer.level === selectedLevel;
        return matchesSearch && matchesCategory && matchesLevel;
      })
      .sort((a, b) => {
        if (sortBy === 'cost-asc') {
          return a.creditCost - b.creditCost || getOfferAverageRating(b) - getOfferAverageRating(a);
        }
        if (sortBy === 'cost-desc') {
          return b.creditCost - a.creditCost || getOfferAverageRating(b) - getOfferAverageRating(a);
        }
        return getOfferAverageRating(b) - getOfferAverageRating(a) || a.creditCost - b.creditCost;
      });
  }, [offers, memberNameMap, searchQuery, selectedCategory, selectedLevel, sortBy]);

  const selectedOffer = offers.find((o) => o.id === selectedOfferId) ?? null;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSortBy('rating-desc');
  };

  return (
    <div className="space-y-8">
      {/* Search, Filters & Sort Controls */}
      <section
        aria-label="Search and filter skill offers"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label htmlFor="marketplace-search" className="block text-xs font-medium text-slate-700 mb-1.5">
              Search by skill title or mentor
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="marketplace-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. TypeScript, Guitar, Maya Lin..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="category-filter" className="block text-xs font-medium text-slate-700 mb-1.5">
              Category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="All">All Categories</option>
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="level-filter" className="block text-xs font-medium text-slate-700 mb-1.5">
              Level
            </label>
            <select
              id="level-filter"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="All">All Levels</option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="sort-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              Sort by
            </label>
            <div className="relative">
              <ArrowUpDown
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="rating-desc">Average Rating (High to Low)</option>
                <option value="cost-asc">Credit Cost (Low to High)</option>
                <option value="cost-desc">Credit Cost (High to Low)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs text-slate-500">
          <span>
            Showing <span className="font-mono tabular-nums font-semibold text-slate-900">{filteredOffers.length}</span> of{' '}
            <span className="font-mono tabular-nums">{offers.length}</span> skill offers
          </span>
          {(searchQuery !== '' || selectedCategory !== 'All' || selectedLevel !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-blue-700 hover:text-blue-800 font-medium underline underline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Offers Grid */}
      {filteredOffers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h3 className="text-base font-semibold text-slate-900">No matching skill offers found</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try clearing your search query or adjusting the category and level filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOffers.map((offer) => {
            const mentorName = memberNameMap.get(offer.mentorId) ?? 'Unknown Mentor';
            const openSlots = getOpenSlotsForOffer(offer, now);
            const isFullyBooked = openSlots.length === 0;
            const isOwnOffer = offer.mentorId === activeMemberId;
            const avgText = formatAverageRating(offer.ratingSum, offer.ratingCount);

            return (
              <article
                key={offer.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2.5">
                  {/* Unboxed typographic metadata kicker (Zero-pill discipline) */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">
                      {offer.category} · {offer.level} · {offer.duration} min
                    </span>
                    {isOwnOffer && (
                      <span className="font-medium text-blue-700 whitespace-nowrap shrink-0">
                        Your Offer
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {offer.title}
                  </h3>

                  <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {offer.description}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-600">
                    <span className="truncate">
                      Mentor: <span className="font-medium text-slate-900">{mentorName}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap shrink-0 text-slate-800">
                      <Star
                        className={`w-3.5 h-3.5 ${
                          offer.ratingCount > 0
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{avgText}</span>
                      {offer.ratingCount > 0 && (
                        <span className="text-slate-400">({offer.ratingCount})</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono tabular-nums text-sm font-bold text-slate-900">
                      {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                    </div>
                    <div
                      className={`text-xs font-medium mt-0.5 tabular-nums ${
                        isFullyBooked ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {isFullyBooked
                        ? 'Fully Booked'
                        : `${openSlots.length} open ${openSlots.length === 1 ? 'slot' : 'slots'}`}
                    </div>
                  </div>

                  {isFullyBooked ? (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="px-4 py-2 text-xs font-medium text-slate-500 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed whitespace-nowrap shrink-0"
                    >
                      Fully Booked
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedOfferId(offer.id)}
                      className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        isOwnOffer
                          ? 'text-slate-700 bg-slate-100 border border-slate-300 hover:bg-slate-200'
                          : 'text-white bg-slate-900 hover:bg-slate-800'
                      }`}
                    >
                      {isOwnOffer ? 'Manage / View Slots' : 'Select Time Slot'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Optional Enhancement: Top Mentors Leaderboard */}
      <LeaderboardPanel rows={leaderboardRows} activeMemberId={activeMemberId} />

      {selectedOffer && (
        <BookingModal
          offer={selectedOffer}
          mentorName={memberNameMap.get(selectedOffer.mentorId) ?? 'Mentor'}
          activeMemberId={activeMemberId}
          activeBalance={activeBalance}
          activeBookingCount={activeBookingCount}
          onClose={() => setSelectedOfferId(null)}
          onBookSlot={onBookSlot}
          onGoToSessions={() => {
            setSelectedOfferId(null);
            onGoToSessions();
          }}
        />
      )}
    </div>
  );
}
