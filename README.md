# Milke (मिलके) — Shared Group Payments

**Milke** (*"together"* in Hindi) is an **Expo (React Native)** mobile app for India built around **locked, conditional group wallets ("pots")**. One codebase targets both **Google Play Store (Android)** and **Apple App Store (iOS)** — plus Expo Web for instant previews.

![Milke App Icon](./assets/icon.png)

## Why Milke?
Group money in India is messy — trips, flat rent, hostel mess pools, college fests, and wedding gifts all turn into WhatsApp screenshots and awkward follow-ups. Expense splitters only track IOUs; **Milke pools and protects the money** until everyone is in:

- **Conditional release:** Funds stay locked until the pot hits 100% **and** the required number of members approve releasing money to the vendor or organiser.
- **Auto-refunds:** If the deadline passes before the goal is met, every paid share automatically refunds.
- **One-tap UPI flow:** Interactive UPI sheet supporting **Google Pay, PhonePe, Paytm, and BHIM** (demo lock-in by default, optional live `upi://pay` deep links on real devices).
- **Auto-reminders:** Nudge pending members without being the awkward friend.
- **Transparent ledger:** Every contribution, approval, release, refund, and reminder is logged with timestamps and UPI reference IDs.
- **Recurring pots:** Weekly or monthly pots for rent, Wi-Fi, subscriptions, or mess bills.
- **Invite codes:** Share or paste codes like `MILKE-GOA26` or `milke://join/MILKE-WEDD5`.

## Design & Branding
- **Color palette:** Electric Purple (`#2E1065` → `#6D28D9` → `#7C3AED`) + Vibrant Orange (`#FF6B2B` → `#EA580C`) with crisp light surfaces (`#F6F4FF`).
- **Stable Hindi logo approach:** App icons (`icon.png`, Android adaptive layers, `splash-icon.png`) and the in-app header badge (`brand-mark.png`) bake the Devanagari monogram **`म`** and **`मिलके`** wordmark as high-resolution rendered graphics so there are zero missing-glyph or font-fallback issues across iOS, Android, or Web.

## Project Structure
```text
├── App.tsx                       # Root navigation (Tabs + PotDetail stack)
├── app.json                      # Store-ready Expo config (com.milke.app)
├── eas.json                      # EAS Build profiles (APK / AAB / IPA)
├── assets/                       # Generated icons, adaptive layers, splash & badge
├── src/
│   ├── theme/colors.ts           # Electric purple + orange design tokens
│   ├── types/pot.ts              # Domain TypeScript interfaces
│   ├── utils/potEngine.ts        # Pure payment/approval/refund/UPI logic engine
│   ├── data/seedData.ts          # Realistic sample pots & invite preview data
│   ├── context/MilkeContext.tsx  # AsyncStorage-persisted state + haptics + toasts
│   ├── navigation/types.ts       # Typed React Navigation params
│   ├── components/
│   │   ├── MilkeLogo.tsx         # Bilingual मिलके · MILKE wordmark
│   │   ├── PotCard.tsx           # Progress card with avatars, status & countdown
│   │   ├── UpiPaymentSheet.tsx   # GPay / PhonePe / Paytm / BHIM bottom sheet
│   │   └── JoinPotModal.tsx      # Invite-code & deep-link modal
│   └── screens/
│       ├── HomeScreen.tsx        # Locked balance hero, filters & pots feed
│       ├── PotDetailScreen.tsx   # Full pot lifecycle + demo simulator controls
│       ├── CreatePotScreen.tsx   # Guided pot creator with live preview
│       ├── ActivityScreen.tsx    # Unified filterable ledger across all pots
│       └── ProfileScreen.tsx     # Profile, live UPI toggle & RBI compliance note
└── tests/
    └── potEngine.test.ts         # Unit tests for potEngine state transitions
```

## Getting Started

```bash
npm install
npx expo start
```

- Scan the QR code with **Expo Go** on Android or iOS, or press `a` (Android), `i` (iOS), or `w` (Web).
- **Try the full lifecycle right away:** Open **Goa Trip**, tap **Pay ₹8,000 with UPI**, then use the dashed **Interactive Demo Controls** to simulate **Everyone else pays** (triggers multi-sig approval flow) or **Deadline passes** (triggers auto-refund).
- **Try joining by code:** Tap **Join** on the Home screen and use sample code `MILKE-WEDD5`.

## Verification Scripts

```bash
npm run typecheck    # Strict TypeScript check
npm test             # Unit tests for potEngine financial rules
npm run export:web   # Verify production Expo web bundle builds cleanly
```

## Building for Play Store & App Store (EAS)

1. Install EAS CLI and log in:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Preview APK (install directly on Android devices for campus testing):
   ```bash
   eas build -p android --profile preview
   ```
3. Production store builds (Play Store `.aab` & App Store `.ipa`):
   ```bash
   eas build -p android --profile production
   eas build -p ios --profile production
   ```
4. Submit to stores:
   ```bash
   eas submit -p android --profile production
   eas submit -p ios --profile production
   ```

## Regulatory & Production Roadmap (India)
This build runs in **safe local demo mode** (`AsyncStorage`) so you can test UX and demand without holding real money. In India, holding third-party funds is regulated by the **RBI**. Before launching real-money pots:
1. Partner with an RBI-licensed payment aggregator / escrow bank (e.g., **Razorpay Route/Escrow** or **Cashfree Escrow/Nodal Accounts**).
2. Add authenticated backend APIs (e.g., Supabase / Firebase / Node + PostgreSQL), KYC verification, webhook-verified UPI intent status, automated payout release, and refund cron jobs.
3. Replace `com.milke.app` placeholder IDs only after confirming name/trademark availability on Google Play, App Store, `.in`/`.com` domains, and Instagram.
