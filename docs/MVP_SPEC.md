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

## 18. Additional features from user research (added 30 Dec 2026)

Source: review of user complaints and feature requests for Muslim Pro, Muslim App, Daily Muslim, Everyday Muslim and similar apps. Prices and features change often; re-check before launch.

### Top user complaints to avoid
- Ads inside a religious app. Commitment: no ads in the free app.
- Privacy and location fears. Commitment: location used only for prayer times and Qibla; footprints stay on the phone unless the user chooses to sync.
- Prayer times that differ from the local mosque. Add a per-prayer adjustment (plus or minus minutes) in Settings.
- Basic features locked behind a paywall. Commitment: the core prayer, Qibla, log, footprints and Ask Imam stay free.

### Features users request (planned)
| Feature | Milestone | Notes |
|---|---|---|
| Check off each salah prayed (done / not done for today) | 5 | Already partly built as the prayer log; add a daily checklist view |
| Per-prayer time adjustment | 5 | Plus or minus 1 to 30 minutes per prayer |
| Group tracking (family or friends see each other's daily progress) | 6 | Needs accounts; opt-in, private by default |
| Prayer statistics (on time, late, qadha, streaks) | 5 | Built from the existing log |
| Fasting tracker, suhoor and iftar times | 6 (Ramadan) | Calculated on-device from location |
| Salawat reminders | 5 | Optional scheduled reminder |
| Quran reading goal (khatma tracker) | 7 | Tracks pages or juz read per day |
| Home screen widget for next prayer | 7 | Requires native widget work; check with Expo at that time |
| Nearby mosques and halal places | 7 | Uses OpenStreetMap data (free); no paid map API |
| Share card for footprints or stats (opt-in) | 7 | No location shown unless the user picks it |

### Attraction and retention plan
- Ramadan mode, timed for Ramadan 2027 launch window (iftar timers, suhoor reminders, Ramadan challenges).
- Monthly streak challenges.
- Trust message on the store page: no ads, footprints stay on the phone, Ask Imam answers come from reviewed sources.

## 19. Islamic Quiz tab (new, planned)

A separate "Quiz" tab in the bottom navigation. It has four parts: daily quiz (free), practice by topic (free), tournaments (sponsored, prizes), and teams (inside tournaments).

### 19.1 Modes

| Mode | Who | Needs account | Milestone |
|---|---|---|---|
| Daily quiz (5 questions, same for everyone each day) | All users | No | 6 |
| Practice by topic and level | All users | No | 6 |
| Solo leaderboard (local, then global) | Signed-in users | Yes (global only) | 6 |
| Tournament (timed rounds, one attempt, age groups) | Registered users | Yes | 7 |
| Team tournament (2 to 5 members, one captain) | Registered users | Yes | 7 |
| Sponsor-funded tournament with prizes | Registered users | Yes | 7 |

### 19.2 Age groups
Use four groups. Other competitions use similar splits: the SCMCO quiz uses 12 and under, 13 to 17, and 18 and over (islamicity.org, post 62961); the MAS AMA trivia (mymasjid.ca) uses 4 to 8, 9 to 12 and 13 to 18.
- Kids: 6 to 9
- Juniors: 10 to 12
- Teens: 13 to 17
- Adults: 18 and over

Rules:
- The app asks for an age group, not a date of birth. Do not store a minor's age (privacy rule).
- Tournaments are open to one age group per registration. Users can choose the group they fit.
- Under-18 users: no chat, no public profile name (display a nickname), and no direct messages. Use parental consent for accounts under 13 (check Google Play Families policy before launch).

### 19.3 Question bank and sources
- Questions come from a curated bank written by the team and reviewed by your scholar. No copying from other apps (copyright).
- Every question has a source reference: Quran (surah and ayah), hadith (collection and number), or a book reference. The app shows the source after each answer.
- Topics (from competition syllabi): Pillars of Islam, Seerah, Quran, Articles of Faith, Hadith, Companions, Islamic history, Prophets, Islamic months, and the Muslim world ([source](https://sites.google.com/view/azkharesources/aiqc)).
- Fiqh questions where scholars differ: tag with the school, or skip them. Mark questions "general" only when all schools agree.
- Scope note: the AIQC (Australia) states that its quiz is based on Sunni beliefs and practices ([source](https://sites.google.com/view/azkharesources/aiqc)). Decide your scope early and state it in the app.
- Levels: easy, medium, hard. Competition practice materials are usually shared in advance, so publish a practice bank for each tournament.
- Quran audio questions (name the surah) are a possible later feature.

### 19.4 Tournament format (proposed)
- Rounds: Round 1 (online, multiple choice, timed); Round 2 (rapid fire, fewer seconds per question); Finals (top scores from each age group).
- Competition formats seen in practice: multiple choice with a buzzer-style rapid round ([source](https://form.jotform.com/250547580059158)); a final round among top finalists ([source](https://bitly.com/3lFoptx)).
- Scoring: 1 point per correct answer, bonus for speed in rapid round. Ties: tiebreak by fastest finish time.
- Results: winner and runner-up per age group ([source](https://lrs.lums.edu.pk/img/Events/2023%20to%202024/LRF/competitions/Fehm-e-Islam.pdf)).
- Anti-cheat: questions served from the server during a live round; answers scored on the server; one attempt per user per tournament.

### 19.5 Teams
- Team size: 2 to 5 members, one captain who registers the team.
- Teams are formed in the app (invite code) or created by the organiser from a registration list.
- Team score = sum of member scores in the round (or top 3 scores, to reduce pressure).
- Team names are reviewed for appropriateness before the tournament opens.

### 19.6 Sponsors and prizes
- Sponsor name and logo appear on the tournament page and winners' screen (logo rules: written agreement with the sponsor).
- Sponsors can fund prizes. Past examples: Amazon gift cards for tournament winners (Sound Vision kids quiz) and prizes donated by Eid sponsors, sent to winners by email (mymasjid.ca). Prizes can be limited to eligible users, such as those in one country.
- Prizes are shipped or emailed by the organiser, not by the app.
- Gift card and cash prizes: check contest and giveaway rules for Canada and the sponsor's country before launch. Also check Google Play policy on contests and prizes. Do not assume these are allowed until verified.
- The app never holds prize money. Sponsorship payments are direct to you or to the sponsor's account. Confirm how that is recorded (invoice, agreement).
- Sponsor admin page (on the server): create tournament, set rules, upload questions, set prizes, publish results.

### 19.7 Data model (planned)
- Question: id, topic, level, ageGroups[], school (or "general"), question text, options[], correctIndex, explanation, sourceRef, reviewedBy, reviewedDate.
- Tournament: id, title, sponsorName, sponsorLogoUrl, ageGroups[], startsAt, endsAt, rounds[], prizes[], eligibility, rulesUrl, status.
- Team: id, name, captainUserId, members[] (max 5), ageGroup, tournamentId.
- Attempt: id, userId or teamId, tournamentId, roundId, score, timeTakenMs, submittedAt.

### 19.8 Technical notes
- Daily and practice quizzes: question bank bundled in the app (offline). No server needed.
- Tournaments and teams: need the server (Milestone 3 backend) plus accounts (Milestone 4).
- Tournament questions are not stored in the app before a round starts.
- Privacy: quiz results are stored with a nickname, not a full name, unless the user signs in.

### 19.9 Phases
- Phase A (Milestone 6): daily quiz, practice by topic, local score, question bank with sources (bundled).
- Phase B (Milestone 7): accounts-based leaderboard, teams, tournaments with server scoring, sponsor admin page.
- Phase C (later): live rounds with a scheduled start time, sponsor-branded tournaments, Quran audio questions.

### 19.10 Decisions needed
1. Age groups: confirm the four groups above.
2. Scope: Sunni-based questions only, or mixed with notes?
3. Who writes and checks questions? (You, your scholar, volunteers.)
4. Prize rules: which country, which prizes, and who ships them.
5. Quiz tab name: "Quiz" or "Islamic Quiz".

## 20. Paid service ideas (planned)

Keep the core app free and ad-free. Paid options are optional.

| Option | Price idea | Milestone | Notes |
|---|---|---|---|
| Plus subscription | About $2 to $4 per month, or $20 to $25 per year | 7 | Quran audio, cloud sync, widgets, statistics, themes |
| Ramadan Plus (seasonal) | One-time, about $4 to $8 | 7 | Fasting tracker, suhoor and iftar planner, challenges |
| Ad-free one-time unlock | About $7 to $15 | Later | Only if ads are ever added; no ads planned in the free version |
| Voice blog input | Part of the paid tier or separate | 1.2 | See section 15 |
| Mosque timetable service (B2B) | Monthly fee paid by mosques | Later | Mosques publish official iqamah times shown in the app |
| Sponsored tournaments | Paid by sponsors | 7 | Section 19.6 |

Competitor prices for reference (US, change often): Muslim Pro premium about $12.99 per month or $34.99 per year ([source](https://apps.apple.com/dz/app/id388389451)); a one-time premium of $7.99 ([source](https://apps.apple.com/us/app/id6742312396)).

Avoid: paid priority for scholar answers; paid removal of prayer alerts.

## 21. Updated milestone plan (proposed)

| Milestone | Content | Status |
|---|---|---|
| 1 | Prayer times, azaan, Qibla, mark prayed | Built (not device-tested) |
| 2 | Footprints map, prayer log | Built |
| 3 | Ask Imam (app + server) | Built, not deployed |
| 4 | Accounts, sign-out, delete account, privacy screens | Planned; decisions needed |
| 5 | Prayer check-off list, per-prayer time adjustment, statistics, salawat reminders | Planned |
| 6 | Islamic Quiz tab (daily, practice), Ramadan mode | Planned |
| 7 | Tournaments, teams, sponsors, group tracking, Plus features, widgets, mosque finder | Planned |
| 8 | Testing and Google Play launch (old milestone 5, renumbered) | Planned |
| 1.2 | Voice blog input (paid) | Planned |

### 19.11 Confirmed decisions (30 Dec 2026)
1. Age groups: Kids 6 to 9, Juniors 10 to 12, Teens 13 to 17, Adults 18 and over. Confirmed.
2. Scope: Sunni only. Questions follow the four Sunni schools where rulings differ, and the scope is stated in the app. Confirmed.
3. Question source: see 19.12. Confirmed in principle; content work starts after the source list is checked.
4. Prizes and gifts: Canada only. Sponsors may be limited to Canada. Contest rules to follow Canadian requirements (see 19.13).
5. Tab name: "ASAF Quiz". Confirmed. Use this name in the app and store listing.

### 19.12 Where questions and references can come from
- Hadith (Sunni, six canonical collections: Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, Ibn Majah): the hadith API on jsDelivr is marked Unlicense, covers 17+ collections in 15+ languages, and needs no key. Verify grading for each hadith before use.
- Hadith (translations and references): HadeethEnc API is free, allows offline storage, and permits commercial use in paid apps, as long as translations stay free to access.
- Sunnah.com: an official API exists, but it covers only part of its data and has its own terms. Read its reproduction and scraping rules before copying text.
- Seerah reference: "The Sealed Nectar" (Ar-Raheeq Al-Makhtoom) is free to download for children and parents (Athens Islamic Center quiz pages link the free PDF). Check the publisher's terms before quoting it in the app.
- Question banks on quiz websites (ProProfs, Wayground, FunTrivia, Sporcle): no licence is shown. Use them only for ideas about question style. Do not copy their questions.
- Research datasets (for example islamqa-based QA data): they exist, but their licences need checking. Not recommended for the app until checked.
- Rule for the bank: each question is written by the team, cited to a Quran verse or hadith number, and reviewed by the scholar. The source is shown after each answer.

### 19.13 Canada contest rules (to confirm with a lawyer before launch)
- Contests with prizes in Canada usually need a skill-testing question and a no-purchase entry method. Source: Chambers Advertising and Marketing 2025 guide.
- Rules must disclose the number and value of prizes, regional split, odds of winning, closing date, and a "no purchase necessary" statement. Source: Gowling WLG (2023).
- Quebec: promotional contests open to Quebec residents must be registered. Source: Osler.
- Entry must not require a fee or extra personal information, and entry tasks should take 5 to 10 minutes. Source: UVic contests fact sheet.
- Prize distribution must not be unduly delayed. Source: SFU promotional games guideline.
- Plan: a no-purchase quiz entry, one skill-testing question for winners, and published rules inside the app.
