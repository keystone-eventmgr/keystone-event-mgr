# Keystone Event Manager — Features & Functions Detailed Guide

## 1. Executive Overview
Keystone Event Manager is a comprehensive B2B event management platform designed for service providers, aggregators, and administrators. It features a robust referral-based growth engine, advanced scheduling with conflict resolution, and a professional B2B service marketplace.

---

## 2. Core Product Areas

### 2.1 Onboarding & Account Management
*   **Multi-Role Auth:** Supports `Admin`, `Partner` (Provider), and `Aggregator` (Requester) roles.
*   **Business Profile:** Comprehensive setup for service providers including categories, rates, and verified status.
*   **Team Management:** Invite and manage team members with role-based access control.

### 2.2 Dashboard (Executive Option A)
*   **Upcoming Events:** Real-time list of confirmed bookings.
*   **Open Requests Bulletin:** Live feed of new service requests in the market.
*   **Milestone Metrics:** Quick-view cards for earnings, referral progress, and pending actions.
*   **Tier Tracker:** Visual indicator of the current commission tier (Bronze, Silver, Gold).

### 2.3 Calendar & Scheduling
*   **Multi-View Interface:** Switch between Month Grid, 24-hour Timeline, and Agenda View.
*   **Status Indicators:** Color-coded dots (🟢 Booked, 🔵 Available, 🟠 Pending).
*   **Availability Engine:** Partners can set recurring business hours or specific one-off availability slots.
*   **Conflict Detection:** Real-time alerts when bookings overlap with existing events or busy slots.

### 2.4 Service Catalog (8 Categories, 34 Services)
*   **Planning & Strategy:** Event Planning, Budgeting, Creative Direction.
*   **Venue & Facilities:** Venue Mgmt, Decorations, Power/Electrical.
*   **Catering & Hospitality:** Food Services, Bar, Travel/Accommodation.
*   **Technical & AV:** Sound, Lighting, Live Streaming.
*   **Entertainment:** Talent, Photography, Social Media.
*   **Operations:** Staffing, Logistics, Security.
*   **Marketing:** Promotion, Sponsorship, Guest List.
*   **Post-Event:** Teardown, Evaluation.

---

## 3. Specialized CalBridge B2B Components (X1–X12)

### 3.1 Scheduling Power
*   **X1 Conflict Resolver:** Interactive drawer to resolve overlapping bookings with 3 choices: Move event, request vendor adjustment, or explicitly keep both.
*   **X8 Agenda View:** Chronological scrollable list with conflict banners and multi-day headers.
*   **X9 Day Popover:** Compact summary for specific dates showing status tags `[B]`, `[O]`, `[R]`.

### 3.2 Booking & Negotiation
*   **X2 Booking Detail Drawer:** Full record access including setup/teardown windows and commercial terms.
*   **X3 Provider Profile:** Public-facing business card with 7-day availability strip.
*   **X4 Accept Confirmation:** Final review modal before booking with conflict intercept.
*   **X5 Counter-Offer Modal:** Propose new price or time terms with 72-hour validity.
*   **X6 Decline Reason Modal:** Mandatory feedback when rejecting gigs for platform analytics.

### 3.3 Communication & Search
*   **X10 Global Search:** Keyboard-first `/` shortcut overlay for Events, Requests, and Providers.
*   **X12 Message Thread:** Contextual chat bound to specific `BK-####` or `REQ-####` records with a "System Event" audit log.
*   **X11 Alert Preferences:** Matrix-style control for In-App vs. Email notifications with locked safety-critical conflict alerts.

---

## 4. Referral & Incentive Engine

### 4.1 Referral Rules
*   **Base Reward:** 5% commission on the first booking of any referred user.
*   **Tiered Growth:** 
    *   **Bronze:** 5% commission (0-9 referrals).
    *   **Silver:** 10% commission (10+ referrals).
    *   **Gold:** 15% commission (50+ referrals).
*   **Attribution:** 30-day cookie/link window.

### 4.2 Payments & Ledger
*   **Earnings Tracker:** Visual breakdown of Pending vs. Available balance.
*   **Payout Threshold:** Automated validation of the $100 minimum payout rule.
*   **Ledger:** Detailed history of all job-based and referral-based credits.

---

## 5. Responsive & Mobile-First Design

### 5.1 Adaptive Viewports
*   **Mobile:** Bottom navigation bar, native bottom sheets for drawers, 1-column layout.
*   **Tablet:** Dual-pane layouts (Calendar + Agenda), side drawers, 2-column grids.
*   **Web/Desktop:** Full horizontal navigation tabs, 480px drawers, 3+ column grids.

### 5.2 Device Emulation
*   **Mode Switcher:** In-app floating dock to test Mobile, Tablet, and Web layouts instantly.

---

## 6. Technical Functions & Integrations

### 6.1 Backend & Persistence
*   **Supabase:** Real-time database, Auth, and Storage.
*   **PostgreSQL RLS:** Row-Level Security ensuring data isolation between partners.
*   **ICS Feed:** Exportable calendar feeds for integration with Google/Outlook.

### 6.2 Frontend & Build
*   **Expo SDK 58:** Cross-platform React Native core.
*   **Expo Router:** Type-safe, file-based navigation.
*   **Stripe Integration:** Placeholder/ready for reward payouts.
*   **Analytics Engine:** Custom event tracking for referral conversion funnels.

---

## 7. Operational Workflow

1.  **Request Generation:** User posts a request using the Multi-step Wizard.
2.  **Discovery:** Providers find gings on the Noticeboard or via Search.
3.  **Negotiation:** Direct counter-offers and messaging context.
4.  **Booking:** Conflict-checked acceptance and automated calendar sync.
5.  **Execution:** Tracking through Booking Details and Message Threads.
6.  **Referral Payout:** Automatic credit calculation and ledger update upon first booking completion.
