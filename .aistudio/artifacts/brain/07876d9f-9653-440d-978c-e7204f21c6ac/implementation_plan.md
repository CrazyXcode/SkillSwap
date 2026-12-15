# SkillSwap — Peer Skill Exchange & Time-Credit Platform

SkillSwap is a client-side peer learning marketplace and time-credit ledger where students teach skills to earn time credits and book peer sessions to learn new ones—operating without login via instant demo member switching and persistent browser storage.

## User Review & Critical Decisions

> [!IMPORTANT]
> All Phase 1 preferences have been locked in below. Review the confirmed scope and design choices before approving to begin implementation.

- **Confirmed Aesthetic Direction**: Crisp campus marketplace using a high-contrast slate palette, unboxed typographic metadata, and tabular monospace figures.
- **Confirmed Optional Enhancements**: Exportable transaction ledger as CSV and a Mentor Leaderboard ranking top mentors by completed sessions.
- **Confirmed Time-Boundary Demo Strategy**: Seeded demo data dynamically generates timestamps relative to the user's real current clock (`Date.now()`), including pre-seeded sessions near the start-time and 2-hour cancellation boundaries so every rule can be demonstrated immediately without faking the system clock.
- **Enrolment Number Display**: Enrolment number **2601030168** will be prominently displayed in the main landing heading of the application.

---

## 1. Overview & Core Concept

- **What It Does**: Provides a five-module peer tutoring economy—**Skill Marketplace**, **Credit Wallet**, **Session Booking**, **My Sessions**, and **Mentor Desk**—backed by a single centralized domain engine so wallet balances, ledger entries, and time-slot availability never drift out of sync.
- **Target Audience / Persona**: University students and evaluators testing both learner and mentor workflows through pre-seeded demo member profiles without requiring authentication.
- **Key Value**: Enforces strict financial and scheduling invariants (10 starting credits, max 3 active learner bookings, overlap detection, exact 2-hour refund threshold with floored 50% calculation, and post-start mentor completion payouts) while keeping all state persistent across page refreshes.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Select Member & Identity**: The user opens the public app, sees the SkillSwap landing heading with enrolment number **2601030168**, and selects any seeded demo member from the top-bar member switcher. All views immediately scope to that member.
  2. **Browse & Filter Marketplace**: The learner searches by skill title or mentor name, filters simultaneously by category and level, and sorts by credit cost or average rating. Offers with zero remaining open slots display **Fully Booked** and block booking; the member's own offers are clearly marked and non-bookable.
  3. **Book a Session**: Clicking an offer opens its slot selector showing available future slots over the next 7 days. Selecting a slot runs atomic validation; on success, credits deduct immediately, a ledger entry is recorded, and a confirmation banner displays the unique Booking ID.
  4. **Manage & Cancel Sessions**: In **My Sessions**, the learner reviews upcoming, completed, and cancelled bookings. Cancelling a `Booked` session at least 2 hours before start issues a 100% refund; cancelling under 2 hours issues a 50% refund rounded down, frees the slot, and appends a refund ledger entry. Completed sessions allow exactly one 1–5 star rating, updating the offer's average rating.
  5. **Teach, Complete & Export**: In **Mentor Desk**, the member creates new offers (validated for required fields and at least one future slot), views bookings on their offers sorted by start time, and marks `Booked` sessions as `Completed` once their start time has passed—crediting the mentor's wallet with an earning ledger entry. In **Credit Wallet**, members inspect their live reconciled balance (`10 + ledger sum`) and export their full transaction history as a CSV file.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: High-contrast utilitarian campus marketplace with crisp 1px structural borders, generous whitespace, single-level surface depth, and zero decorative clutter.
  - *Color Palette & Mood*:
    - Dominant Canvas (`60%`): Crisp white (`#FFFFFF`) and cool slate tint (`#F8FAFC`).
    - Structural Surfaces (`30%`): Cool border lines (`#E2E8F0`), slate ink (`#0F172A`), and muted secondary text (`#475569`).
    - High-Intent Accent & Semantic States (`10%`): Deep slate-navy primary actions (`#0F172A`) paired with royal blue focus/active indicators (`#2563EB`), emerald green (`#16A34A`) for completed/earnings, amber (`#D97706`) for approaching 2-hour cancellation windows, and crimson (`#DC2626`) for validation errors and blocked actions—always accompanied by explicit text labels.
  - *Typography & Hierarchy*: `Plus Jakarta Sans` for display headings and navigation, `DM Sans` for body copy and descriptions, and `JetBrains Mono` with `tabular-nums` for credit amounts, booking IDs, timestamps, and ratings.
  - *Component Styling & Layout*: Strict three-zone top navigation bar (Wordmark — 4 concise navigation tabs — Demo Member Switcher), followed by a workspace sub-header displaying the enrolment heading (`2601030168`), live credit summary, and the **Reset Demo** action. Metadata on cards uses clean unboxed text with `·` separators rather than rounded pill badges.
- **Interactive Feedback & Motion**:
  - Sub-200ms transitions (`cubic-bezier(0.16, 1, 0.3, 1)`) for tab switches, slot selection drawers, and toast notifications.
  - Explicit inline error banners for every blocked action (insufficient credits, self-booking, taken/past slot, 3-booking cap, time overlap, pre-start completion, duplicate rating, invalid offer creation).
  - Purposeful empty states with clear recovery actions across filtered marketplace results, empty wallets, and session lists.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Centralized Atomic State Engine**:
  - *Chosen Approach*: All state mutations (booking, cancellation, completion, rating, offer creation) pass through pure, centralized validation and ledger-reconciliation functions before committing to React state and `localStorage`.
  - *Why*: Guarantees the wallet balance can never disagree with the transaction ledger, prevents partial mutations on validation failure, and protects against double-click duplicate entries.
  - *Alternatives Considered*: Handling deductions inside individual UI components—rejected because scattered logic risks race conditions and inconsistent balances.

- **Decision 2 — Browser `localStorage` with Relative-Time Seeding**:
  - *Chosen Approach*: Persist all members, offers, slots, sessions, ledger entries, and ratings in browser `localStorage`, initialized from a deterministic seed generator anchored to `Date.now()`.
  - *Why*: Enables zero-login public deployment with instant state persistence across refreshes while ensuring time-sensitive rules (2-hour refund boundary, post-start completion) work immediately whenever the app is opened or reset.
  - *Alternatives Considered*: Hardcoded calendar dates or a remote database—rejected because hardcoded dates expire quickly and a backend adds unnecessary deployment complexity for a client-accessible demo.

- **Decision 3 — Relative Boundary Seed Layout**:
  - *Chosen Approach*: Seed 5 demo members, 14 diverse skill offers (including 1 fully booked offer), and a small set of reconciled initial sessions—including an active learner session ~5h out, one ~1h out, and one started ~15m ago—all backed by matching initial ledger entries.
  - *Why*: Lets an evaluator verify the 100% refund, 50% rounded-down refund, pre-start block, and post-start completion payout right away using real clock checks, while keeping every member's balance strictly equal to `10 + sum(ledger)`.
  - *Alternatives Considered*: Providing a manual time-travel slider—rejected per user preference to rely strictly on real current time checks.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Flow

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       Persistent Storage (localStorage)                 │
│     Members · Skill Offers & Slots · Bookings · Ledger · Ratings        │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ Load / Save / Reset Seed
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 Centralized Domain & Validation Engine                  │
│  · Balance = 10 + Sum(Ledger)     · 5 Atomic Booking Guards             │
│  · Exact 2-Hr Refund Calculator   · Post-Start Mentor Completion Guard  │
│  · Single-Rating Guard            · Double-Submission Idempotency       │
└──────┬─────────────────┬──────────────────┬─────────────────┬───────────┘
       │                 │                  │                 │
       ▼                 ▼                  ▼                 ▼
┌─────────────┐   ┌─────────────┐    ┌─────────────┐   ┌─────────────────┐
│ Marketplace │   │Credit Wallet│    │ My Sessions │   │   Mentor Desk   │
│ Search,     │   │ Live Balance│    │ Status,     │   │ Create Offer,   │
│ Filter,     │   │ Ledger Table│    │ 2-Hr Cancel,│   │ Bookings Queue, │
│ Sort, Book  │   │ CSV Export  │    │ 1-5★ Rating │   │ Mark Completed  │
└─────────────┘   └─────────────┘    └─────────────┘   └─────────────────┘
       │                                                      │
       └──────────────► Shared Mentor Leaderboard ◄───────────┘
```

### Data Model & State

- **Member**: Unique ID, display name, major/department, starting credits (`10`). Balance is always derived/verified from `10 + sum(memberLedgerEntries)`.
- **SkillOffer**: Unique ID, mentor ID, title, description, category (`Programming`, `Design`, `Music`, `Languages`, `Academics`, `Data`), level (`Beginner`, `Intermediate`, `Advanced`), duration (`30` or `60` minutes), credit cost (`1`–`5`), and list of time slots. Average rating is computed dynamically from submitted session ratings (plus optional baseline seeded ratings tied to seeded completed sessions).
- **TimeSlot**: Unique ID, `startTime` (epoch ms), `endTime` (`startTime + duration * 60000`), and `bookedSessionId` (`null` when open).
- **SessionBooking**: Unique Booking ID (`SS-1001` onward), offer ID, slot ID, learner ID, mentor ID, skill title snapshot, `startTime`, `endTime`, `creditCost`, status (`Booked` | `Completed` | `Cancelled`), `createdAt`, optional `rating` (`1`–`5`), and `refundAmount`.
- **LedgerEntry**: Unique ID, `memberId`, `type` (`booking` | `refund` | `earning`), `amount` (negative for booking, positive for refund/earning), `timestamp`, `sessionId`, and `description`.

### Interactive Component & State Mapping

- **Top Navigation & Member Switcher**: Switching the active demo member updates the active member context across all four modules immediately without losing unsaved navigation context, and recalculates mentor ownership checks (`offer.mentorId === currentMemberId`).
- **Marketplace & Booking Modal/Drawer**: Filters offers in real time by combined search query (title or mentor), category, and level, then sorts by credit cost or average rating. Selecting an open slot triggers the centralized `bookSession()` transaction, returning either a structured error reason or a booking confirmation with the new Booking ID.
- **My Sessions View**: Displays learner bookings sorted chronologically. Clicking **Cancel** previews the exact refund calculation (`100%` if `>= 2h` remaining, `Math.floor(cost * 0.5)` if `< 2h`) and executes `cancelSession()`, freeing the slot and appending the refund ledger entry. Completed sessions expose an interactive 1–5 star selector that locks after a single submission via `rateSession()`.
- **Mentor Desk View**: Features a validated offer-creation form requiring at least one valid future time slot (`createOffer()`), a chronological queue of bookings on the mentor's offers, and a **Mark Completed** action (`completeSession()`) that verifies `Date.now() >= session.startTime` before releasing credits to the mentor's ledger.
- **Credit Wallet & Leaderboard**: Displays the balance reconciliation formula (`10 Starting + Net Ledger = Current Balance`), full transaction ledger table, a working **Export CSV** download trigger, and the **Top Mentors Leaderboard** ranked by completed sessions taught.
