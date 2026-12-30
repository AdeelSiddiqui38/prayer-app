# Islamic Prayer App: MVP Specification (v1.0)

Platform: Android first (Google Play, existing developer account)
Framework: React Native with Expo (confirmed; matches the existing Remedy Pills stack)
Budget: $0 beyond the one-time Google Play fee already paid

## 1. Goals

- Accurate prayer times and azaan, automatically adjusted to location and time zone
- Private "prayer footprints" on a map, with an optional prayer log
- Qibla compass
- Ask Imam: vetted answers by school of thought, with owner notification when no answer exists
- Usable immediately as a guest; accounts only where needed

Out of scope for MVP: travel blog/vlog, Quran audio, mosque finder, public sharing, iOS.

## 2. Design

- Direction: Calm Minimal (white, soft green accents, simple icons)
- Font: system default, with Arabic-capable font for Arabic text
- Support light and dark themes; right-to-left layout for Arabic and Urdu
- Minimum touch targets 48dp; text scales with system font size

### Navigation (bottom tabs)

| Tab | Purpose |
|---|---|
| Home | Next prayer countdown, today's times, azaan status |
| Qibla | Compass and direction |
| Footprints | Map of marked prayers and prayer log |
| Ask Imam | Submit a question, view answers |
| More | Settings, school of thought, account, about, privacy |

## 3. Screens

1. **Onboarding (3 screens):** Welcome; choose school of thought (Hanafi, Shafi'i, Maliki, Hanbali, General); location permission explained in one sentence. Then "Start as guest" or "Sign in."
2. **Home:** Next prayer and countdown; list of today's five prayers; "Mark prayed" button on the current prayer; azaan on/off toggle.
3. **Prayer detail:** Time, calculation method, manual override, notification sound.
4. **Qibla:** Compass with degree readout; warning if the phone needs calibration.
5. **Footprints map:** Markers for each saved prayer (private, on-device). Tap a marker to see date, prayer, and place type (masjid, home, workplace, travelling).
6. **Prayer log:** Per-day list; mark as on time, late, qadha; place type; monthly summary.
7. **Ask Imam:** Ask a question (topic, optional anonymous); list of previous questions with status (answered, pending).
8. **Answer view:** Answer text, school of thought, source link, date, disclaimer.
9. **More / Settings:** School of thought; calculation method; azaan sound and volume; language; privacy; sign in/out; delete account and data; about.
10. **Sign in:** Google sign-in; email as backup.

## 4. Prayer times and azaan

- Times are calculated on-device using an open-source prayer-time library. Works offline.
- Recalculate when location changes by more than a set distance, or when time zone changes.
- Calculation method and Asr method follow the chosen school of thought, and can be overridden.
- Azaan notifications use a dedicated notification channel so the sound can be set separately.
- Settings screen includes a help page for battery optimisation (Xiaomi, Samsung, Huawei) so alarms are not silenced.

## 5. Footprints and prayer log

- Footprints are stored on the phone by default, in an encrypted local database.
- Location is requested only while the app is in use. No background location.
- Footprint data is never sent to a server in MVP.
- Each footprint stores: prayer, date and time, approximate coordinates (with user-chosen accuracy radius), place type, optional note.
- Users can delete one footprint, a day's records, or all data.

## 6. Ask Imam

### User flow
1. User writes a question and chooses a topic (prayer, fasting, zakat, family, business, other).
2. App searches the vetted library by topic and keywords.
3. If a match is found: show the answer with school of thought, source, date.
4. If no match: save the question, tell the user "Your question has been sent to a scholar. You'll be notified when it's answered."

### Owner side
- Owner receives a push notification and email for each new unanswered question.
- Owner dashboard (web, simple): list of questions, status (new, assigned, answered), answer editor, school-of-thought tags, source link, approve-and-publish.
- Published answers join the vetted library.

### Safety rules
- Medical, abuse, or emergency keywords trigger an immediate message: contact a doctor, emergency services, or a trusted person. These questions are not placed in the normal queue.
- AI is not used to generate rulings in MVP. Only the owner and approved scholar publish answers.
- Each answer shows: "General guidance. For personal matters, consult a qualified local imam."

### Data
- Questions stored without name or contact details unless the user signed in.
- Guests receive notifications via an anonymous device token tied to that question only.
- Users can delete their own questions.

## 7. Accounts and privacy

- Guest mode is the default. Accounts are optional.
- Sign-in (Google or email) is needed only for: posting blogs (future), sync across devices (future), sharing footprints (future), and keeping Ask Imam history across devices.
- Account deletion is available in Settings and removes the account and related data.
- Privacy policy and data safety form must match actual data collection.
- No third-party advertising SDKs. No sale or sharing of location data.

## 8. Data model (MVP)

- **Settings:** school_of_thought, calculation_method, asr_method, azaan_sound, volume, language, theme, location_accuracy_radius
- **Footprint:** id, prayer, timestamp, latitude, longitude, accuracy_m, place_type, note
- **PrayerLog:** id, date, prayer, status (on_time, late, qadha), footprint_id (optional)
- **Question:** id, topic, text, school, status, created_at, answered_at, device_token (guest), user_id (if signed in)
- **Answer:** id, question_id or library_id, text, school, source_url, approved_by, approved_at
- **Owner:** account used for dashboard access

## 9. Notifications

- Azaan: scheduled local notifications, based on calculated times.
- Ask Imam answers: push via Firebase Cloud Messaging.
- Owner alerts: push and email for new questions.

## 10. Testing

- Prayer times compared with two trusted sources for at least five cities (Calgary, Karachi, Mecca, London, Jakarta), plus travel across time zones.
- Notifications after phone restart and with battery saver on.
- Android 9 to latest; at least four phone brands; one low-end device.
- Footprints: accuracy, deletion, offline behaviour.
- Ask Imam: no-match flow, owner notification, anonymous token delivery, emergency keyword trigger.
- Accessibility: screen reader labels, font scaling, contrast in both themes.
- Privacy check: no location leaves the device; account deletion removes all data.

## 11. Launch checklist

- Privacy policy and data safety form
- Store listing: title, short and full description, screenshots, feature graphic
- Closed testing track before production (confirm current Google requirements in Play Console)
- Scholar approval of the first 30–50 library answers
- Owner dashboard live and tested
- Support email and FAQ

## 12. Milestones

| Milestone | Scope |
|---|---|
| M1 | Project setup, onboarding, prayer times, azaan, Qibla |
| M2 | Prayer log, footprints map, settings |
| M3 | Ask Imam (library search, submit, owner notification, dashboard) |
| M4 | Accounts (Google sign-in), account deletion, privacy screens |
| M5 | Testing, fixes, closed beta, launch |

## 13. Open items

- Owner dashboard hosting: free tier of Firebase or Supabase (confirm limits)
- Final app name and package ID

## 14. Milestone 2 status (built)

- Home: "Mark [prayer] as prayed" with status (on time within 60 minutes, otherwise late) and place (masjid, home, work, travelling, other). Location is saved only if permission is given.
- Footprints: map of saved locations (OpenStreetMap via Leaflet, no API key) and a log grouped by day.
- Log: monthly summary, qadha entries for up to 7 days back, delete one record (tap Delete or press and hold).
- Settings: school of thought, calculation method (automatic or fixed), delete log/footprints, delete all app data.
- Deviation from section 5: footprints are stored in AsyncStorage (plain on-device storage), not an encrypted database yet. Encryption is a follow-up task.

## 15. Version 1.2 (planned): travel blog with voice input (paid)

- Travellers can write a full blog post by speaking into the phone microphone. Typing is still available and stays free.
- Voice input is a paid feature. Plan: a paid subscription or a one-time purchase, sold through Google Play Billing. Confirm the price and pricing model before launch.
- Voice-to-text: test the phone's built-in speech recognition first (no cost, works offline on some phones). Use a cloud speech service only if accuracy for Urdu, Arabic or accents is not good enough, and only after checking its per-minute cost.
- Posts are moderated before public display (see section 6 and the travel blog notes in earlier planning).
- Requires accounts (section 7) for posting and billing.

## 16. Milestone 3 status (built, not yet deployed)

- App: Ask Imam screen with topic, question box (min 10, max 1000 characters), emergency message, answers from the library, "My questions" with status, delete.
- Backend (`server/` in the repo): questions stored without names, emergency screen before queuing, 10 questions per device per day, owner page at `/owner` (password), answers published only by the owner.
- Owner alert: optional push via the free ntfy app. Replaces the FCM push in section 6 for MVP.
- Deviation: the app checks for answers when Ask Imam is opened, instead of push. Push to the phone comes with account work in Milestone 4.
- Library starts empty. Nothing is published until your scholar approves answers.
- Still needed before it works on a phone: deploy the server, set `EXPO_PUBLIC_IMAM_API_URL` in the build, and set up the ntfy topic.

## 17. Milestone 4 plan (accounts, account deletion, privacy)

Goal: optional sign-in with Google, so users can keep Ask Imam history and (later) sync footprints and the prayer log across phones. Guests keep full use of the app.

### Scope
- Sign in with Google (email as backup is parked for later; keep one method first).
- Sign out, and "Delete account" in More > Account. Deleting removes the account and synced data.
- Privacy screens: privacy policy (in-app link), data summary, and a link to the same policy in Google Play.
- Link guest data to an account when the user signs in (move Ask Imam history; offer to sync prayer log).

### Technical choices (recommended)
| Item | Choice | Why |
|---|---|---|
| Auth provider | Firebase Authentication (free Spark plan) | Google sign-in, free tier, well documented |
| Google sign-in library | @react-native-google-signin/google-signin | Works in Expo with a development build |
| Account data | Firestore (free tier) for sync, later milestone | Keep M4 to sign-in and deletion |
| Privacy policy host | GitHub Pages from the repo's `docs/` folder | Free, and a public URL for Google Play |

### Prerequisites (must be done before coding)
1. **A working cloud build.** Google sign-in needs a custom build, not Expo Go. The GitHub build is still queued, so this is the main blocker.
2. **A Firebase project** (free) and the Google sign-in provider turned on.
3. **A Google Cloud OAuth client for Android.** This needs the app's signing key fingerprint (SHA-1), which EAS creates during the first build.
4. **Privacy policy URL.** Turn on GitHub Pages for the repo (Settings > Pages, source: `main` branch, `/docs` folder). The draft is `docs/privacy-policy.md`; fill in the bracketed fields first.

### Deliverables
- Auth module (sign in, sign out, current user) and an account section in More.
- Delete account flow: deletes Firebase user, server records for that account, and local sign-in state. Keeps working offline with a clear message.
- Privacy policy link in More and in onboarding.
- Data safety form answers that match the app's real data use (draft in section 11 launch checklist).

### Risks
- Google Play requires that an app with accounts lets users delete their account from inside the app. This is in the M4 scope.
- Changing sign-in later is harder than starting with it, so confirm the choice of provider before building.

### Decisions needed
1. Firebase (recommended) or Supabase for sign-in?
2. Sign-in method: Google only, or Google plus email?
3. Privacy policy: keep the draft as-is for now, or get a lawyer to review it before publishing?
4. Contact email and app name for the policy (replace the bracketed fields).
