# GymPro Mobile

Expo app for the GymPro modular gym SaaS platform.

## What is built

- Expo Router app for four roles: Owner/Admin, Manager, Trainer, Member.
- Demo login (no backend needed) plus Supabase Auth sign-in/sign-up.
- Fully interactive demo backed by an in-memory store (`lib/store.ts`) that mirrors the
  Supabase schema:
  - **Admin:** live member directory, trainer & manager accounts, computed revenue/
    retention reports, gym-wide progress feed.
  - **Manager:** add member (auto-creates first invoice), fee tracking (mark paid/
    overdue with live totals), trainer assignment, editable member records.
  - **Trainer:** assigned members with health flags, create/assign exercise plans,
    review weekly progress.
  - **Member:** health record, weekly progress log + history, assigned workouts,
    notifications (read/unread), editable profile, n8n-backed AI coach.
- Dashboards show **live metrics computed from the store**, not static numbers.
- n8n-ready AI chat and app-event clients (`lib/n8n.ts`).
- Authoritative Supabase schema + RLS in `supabase/supabase.sql`.
- Single n8n import workflow in `n8n-workflows/workflow.json`.

See [`docs/README.md`](docs/README.md) for the full PRD / TRD / Architecture / Operations set.

## Run locally

Install dependencies:

```bash
npm install
```

Start Expo:

```bash
npm run start
```

Then press:

- `a` for Android emulator/device.
- `i` for iOS simulator on macOS.
- `w` for web preview.

Without environment variables, the app runs in demo mode.

To run on your Android phone, install Expo Go, make sure your PC and phone are on the same Wi-Fi network, then run:

```bash
npm run start:phone
```

Scan the QR code from the terminal or Expo Dev Tools with Expo Go.

## Connect Supabase and n8n

Create `.env` from `.env.example`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://api.yourdomain.com
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_N8N_BASE_URL=https://hooks.yourdomain.com
```

Use only public Expo values here. Keep service-role keys, AI keys, Meta tokens, and n8n secrets on the VPS.

Run `supabase.sql` once in Supabase SQL Editor before using real sign-up/sign-in.

Import `n8n-workflows/workflow.json` in n8n. Follow `n8n-workflows/GYMPRO_N8N_SETUP.md` for webhook and app integration steps.

## Build Android/iOS

```bash
npm install -g eas-cli
eas login
eas build:configure
npx expo install expo-dev-client
eas build --platform android
eas build --platform ios
```
