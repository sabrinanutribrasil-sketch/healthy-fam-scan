# Project memory

## Product intent & audience

- **NutriCasa**: nutrition-focused mobile app (with web counterpart) targeting Brazilian users.
- Core features: receipt/nota fiscal scanning via AI (OpenAI), gamification, premium subscription, account management with self-service deletion.
- Monetization: freemium model with Premium subscriptions (monthly/annual) via RevenueCat (Android) and Stripe (web).
- Goal: publish native Android app to Google Play.

## Brand personality & voice

- Language: Portuguese (pt-BR). All user-facing copy and support guidance in Brazilian Portuguese.
- Tone: practical, step-by-step, encouraging; simplifies complex bureaucratic processes.

## Visual design & UX direction

- Web routes already exist: `/privacidade` (privacy policy), `/exclusao-de-conta` (account/data deletion).
- App must provide in-app account deletion alongside the web deletion page (Google Play requirement).

## Decisions, constraints & rationale

- Native Android build uses Capacitor; builds must be done locally (Android Studio), not in Bolt environment.
- Google Play requirements already satisfied: privacy policy page and account deletion page are built and will be deployed as public URLs before Play Console submission.
- RevenueCat handles Android in-app subscriptions; matching subscription products must be created in Play Console and linked to RevenueCat.
- Upload keystore must be generated once and preserved for all future updates.
- App bundle format: `.aab` (required by Google Play).
- New personal Google Play developer accounts require 20-tester closed testing before production release (2023 policy).

## Open questions & assumptions

- Whether to register as personal or organization Google Play developer account (affects testing requirements).
- Web deployment URL not yet published — needed for privacy policy and account deletion links in Play Console.
- Android app icon and final display name not yet finalized.
- Store listing assets (screenshots, 512x512 icon, feature graphic, descriptions) not yet prepared.
- Data Safety declarations need to be finalized based on data collected: email, receipt images (OpenAI processing), financial data via Stripe/RevenueCat.
- Subscription product IDs and pricing tiers for Play Console not yet defined.