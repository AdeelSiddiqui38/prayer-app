# Prayer App (Milestone 1)

Expo (React Native) app: onboarding, prayer times, azaan reminders, Qibla.
Stack: Expo Router, adhan (prayer times, on-device), expo-location, expo-notifications, expo-sensors not used (heading comes from expo-location).

## Run
    npm install
    npx expo start            # scan QR with Expo Go, or press a for Android emulator

## Build an Android test APK (needs an Expo account; free)
    npx eas-cli@latest build -p android --profile preview

## Check
    npx tsc --noEmit          # type-check (passes)
    npx expo export --platform android --output-dir /tmp/out   # bundle check (passes)

## Milestone 2 status (built)
- [x] Mark prayed from Home (status + place, optional location)
- [x] Footprints map (Leaflet + OpenStreetMap)
- [x] Prayer log with monthly summary, qadha entries, delete
- [x] Settings: calculation method, delete data
- [ ] Footprints stored in AsyncStorage (encryption is a follow-up)

## Milestone 1 status
- [x] Onboarding (school of thought, location, start as guest)
- [x] Prayer times via adhan (Hanafi Asr vs other schools; NorthAmerica or MuslimWorldLeague method)
- [x] Next-prayer countdown and today's list
- [x] Azaan notifications (7 days ahead; re-scheduled on toggle and school change)
- [x] Qibla compass (true heading, magnetic fallback)
- [ ] Prayer times checked against a trusted local timetable (do this on a real phone before release)
- [ ] Azaan tested on Xiaomi/Samsung with battery saver (help screen still to add)

## Known gaps
- Calculation method is chosen automatically (North America box vs world default). Let the user pick in M2.
- Package ID is placeholder: com.example.prayerapp (change before publishing).
- Footprints, Ask Imam and More (beyond school setting) are placeholders for M2/M3.
