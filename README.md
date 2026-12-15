# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Enrolment No.:** `2601030168`

## Completed Features

1. **Skill Marketplace**
   - 14 seeded skill offers across 6 categories (`Programming`, `Design`, `Music`, `Languages`, `Academics`, `Data`) and 3 levels (`Beginner`, `Intermediate`, `Advanced`).
   - Simultaneous search (title or mentor name), category filter, level filter, and sorting (average rating, credit cost ascending/descending).
   - Automatic `"Fully Booked"` state when 0 open future slots remain, disabling booking.
   - Self-booking prevention for the active member's own offers.
   - **Top Mentors Leaderboard** ranking mentors by completed sessions taught, credits earned, and average rating.

2. **Credit Wallet & Ledger**
   - Every member starts with `10` credits.
   - Live balance strictly enforced as `Starting Credits (10) + Sum(Ledger Entries)`.
   - Complete transaction ledger (`Booking`, `Refund`, `Earning`) showing entry ID, timestamp, related session ID, skill title, counterparty, and signed credit amount.
   - **Export CSV** action downloading the active member's full ledger.

3. **Centralized Atomic Session Booking**
   - Multiple future time slots per offer (next 7 days), single learner per slot.
   - Immediate credit deduction, ledger entry creation, and unique Booking ID (`SS-XXXX`) confirmation.
   - Enforces all 5 booking blocks centrally: insufficient credits, taken or past slot, 3 active booking cap, overlapping session time conflict, and self-booking.

4. **My Sessions**
   - Learner session list with status filtering (`All`, `Booked`, `Completed`, `Cancelled`).
   - Cancellation available only while `Booked` with the exact 2-hour rule: `>= 2 hours` before start gives 100% refund; `< 2 hours` gives 50% rounded down (`Math.floor(cost * 0.5)`). Frees the slot and logs a refund ledger entry.
   - Single `1–5★` rating allowed only once per `Completed` session, updating the offer's average rating.

5. **Mentor Desk**
   - Validated offer creation requiring title, overview, category, level, duration (`30`/`60` min), credit cost (`1–5`), and at least one future time slot within 7 days.
   - Chronological queue of bookings on the mentor's offers.
   - Post-start completion enforcement: mentors can mark `Booked` sessions `Completed` only after `startTime` has passed, crediting the mentor's wallet with an `earning` ledger entry.

6. **Persistence & Demo Switching**
   - All state persists across browser refreshes via `localStorage`.
   - Instant demo member switcher (no sign-in required) and **Reset Demo** button restoring dynamic relative-time seed data.

## Deployment Instructions (Static Hosting)

This app requires no backend or environment secrets:
1. Run `npm install`
2. Run `npm run build` (outputs static bundle to `dist/`)
3. Deploy `dist/` to Vercel, Netlify, or GitHub Pages.

## AI Tools Used

- Built with AI Studio Build coding assistant using React, TypeScript, Vite, and Tailwind CSS.

## Known Issues / Notes

- All data is stored client-side in `localStorage` per browser profile; switching browsers or clearing site storage resets to the initial seed.
