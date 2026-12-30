# HeatSafe — Personal Heat & Air Safety

HeatSafe is an Expo / React Native mobile app that turns local heat and air-quality conditions into separate, profile-aware risk signals, practical next steps, nearby cooling places, and an on-device safety check-in.

**Track:** Environmental Development (with healthcare access and prevention impact)  
**Platforms:** Android, iOS, and web  
**Data:** Open-Meteo weather + US AQI, OpenStreetMap nearby public places, optional GPS and reverse geocoding

## Download and install on Android

**[Get the HeatSafe Android APK](https://expo.dev/accounts/sheefaaa/projects/heatsafe/builds/9e7ec0cf-fbd8-4bed-928b-be384ccf88fc)**

Open this link on an Android phone, tap **Install** on the Expo build page, then open the downloaded APK. If Android asks, allow your browser to install unknown apps and retry. On a computer, open the same link and use the build page’s download action, then transfer the APK to your Android device. This is a direct-install preview build, not a Google Play listing.

## Why HeatSafe

A generic hot-weather alert does not answer: *Is this dangerous for me? Is the air safe? What should I do? Where can I cool down?* HeatSafe combines public weather data with a small, locally stored profile to make these answers easier to act on.

## Independent safety signals

The app keeps three results separate so a low heat score cannot hide unsafe air:

1. **Personal heat risk** uses apparent temperature, humidity, UV exposure, and profile factors. AQI is not part of this score. The documented feels-like reference bands are below 27°C (low heat stress), 27–31.9°C (warm), 32–38.9°C (heat watch), 39–44.9°C (heat warning), and 45°C+ (extreme heat). Profile-related factors can raise the personal score.
2. **Air-quality risk** uses the **US EPA AQI scale**: 0–50 Good, 51–100 Moderate, 101–150 Unhealthy for Sensitive Groups, 151–200 Unhealthy, 201–300 Very Unhealthy, and 301+ Hazardous. AQI 151–200 is at least High for everyone, regardless of temperature.
3. **Overall environmental status** takes the more severe of the heat and air results. Missing live measurements are shown as unavailable rather than replaced with a made-up live value.

Each result includes a plain-language explanation and actions. “Hot,” “Poor air,” and “Mild” controls are clearly labeled **demo simulations**; they are not current measurements.

## Features

- **Live conditions:** Open-Meteo current weather and US AQI, using granted device location or the city selected in Profile. GPS location is reverse-geocoded for display; Toronto is only the default city, not a live-location assumption.
- **Risk dashboard:** Separate animated heat, air-quality, and overall indicators; warning banners; accessible reduced-motion support; weather visualization; last-updated time; and actionable explanations.
- **Cooling radar:** Nearby libraries, community centres, cooling centres, and shaded parks from OpenStreetMap Overpass, with directions and an offline map-search fallback.
- **Safety check-in:** “I’m safe” saves a timestamp locally and shows the next suggested check-in time. Opening an SMS composer is recorded as **SMS opened**, never as delivered; this app cannot confirm delivery.
- **Profile:** Optional age group, health sensitivities, living situation, cooling access, trusted contact, city, and editable emergency number.
- **Responsive navigation:** Bottom tabs on mobile and a sidebar on wide web layouts.

## Run locally

```bash
npm ci
npx expo start
```

Open with Expo Go on iOS/Android, or press `w` for web. To verify the project:

```bash
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
npx expo export --platform android
npx expo export --platform web
```

## Build a directly installable Android APK

The EAS `preview` profile creates an APK suitable for sharing and direct installation (it is not a Play Store bundle):

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

EAS prints a build page and, when complete, an artifact URL. Download the `.apk` there and share it. On Android, the recipient may need to allow installing apps from that download source. Keep signing credentials private; `.gitignore` excludes keystores and EAS credential files.

For Google Play submission, use the `production` profile, which creates an Android App Bundle (`.aab`) rather than an APK.

## GitHub source and APK release

Source repository: [github.com/sheefaaa/HeatSafe](https://github.com/sheefaaa/HeatSafe). The source is on the `main` branch. Keep build artifacts out of Git history; upload the APK as a GitHub Release asset instead. After downloading the APK from EAS, open the repository’s **Releases → Draft a new release**, choose a tag such as `v1.0.0`, and attach the `.apk`. If GitHub CLI is installed and authenticated, the same step is:

```bash
gh release create v1.0.0 HeatSafe-android.apk --title "HeatSafe 1.0.0" --notes "Android preview APK"
```

Do not commit `node_modules`, `dist`, generated native folders, `.env` files, signing keystores, or credentials.

## 3-minute demo outline

1. Set a profile with relevant sensitivities, a city, and an emergency number.
2. On Dashboard, show live conditions and the three separate results. Switch to **Poor air** to demonstrate US AQI 176 as **Unhealthy** while personal heat risk remains Low; show the air warning and higher overall status.
3. Switch to **Hot** and then **Mild** to demonstrate the heat scoring and transitions.
4. Open Cooling to show nearby OpenStreetMap spaces and directions.
5. Save an “I’m safe” check-in. Explain that it is stored locally, and that HeatSafe never claims a trusted contact was notified unless delivery could actually be confirmed.

## Privacy and data sources

- **Weather and US AQI:** [Open-Meteo](https://open-meteo.com/)
- **Nearby public places:** [OpenStreetMap Overpass API](https://overpass-api.de/) (© OpenStreetMap contributors)
- **Reverse geocoding:** BigDataCloud client API for display only
- **Profile and check-ins:** stored on-device with AsyncStorage. This app does not add application-layer encryption, so do not treat it as a secure medical record; device backups or a compromised/unlocked device may expose it. Clear the app’s storage (or uninstall it) to remove local data.
- **Location:** when GPS permission is granted, coordinates are sent over HTTPS to Open-Meteo (weather/AQI), BigDataCloud (place-name display), and OpenStreetMap Overpass (nearby places). HeatSafe has no app-operated backend, analytics, or background location tracking; those providers still receive their API requests.
- **Health guidance:** general public-health information, not medical advice

## Medical disclaimer

HeatSafe provides general public-health information only. It does not diagnose or replace professional medical advice. In an emergency, call your local emergency number.
