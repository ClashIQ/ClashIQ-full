# Google sign-in setup

Google sign-in is implemented on the student app's login and registration screens.
Android and iOS use the Google native SDK; web uses Google's rendered Identity
Services button. The app exchanges the Google ID token at `POST /api/v1/auth/google`
for the API's access and refresh tokens, then loads the user profile. Users without
an active exam go to exam selection; returning users go to their dashboard.

The integration ships without OAuth client IDs. Email/password sign-in continues
to work. Google sign-in never submits a simulated credential, including in mock
mode. A real account round trip requires the configuration below.

## 1. Create Google OAuth clients

Use one Google Cloud project for all clients. Configure the OAuth consent screen;
if the app is in testing, add the Google accounts that will test sign-in.

Create these OAuth client types in Google Cloud Console:

| Client | Configuration |
| --- | --- |
| Web application | Used as the server client ID for every platform. Add each web origin, including `http://localhost:8081` for local Expo web development. Use the actual web port if different. |
| Android | Package `com.examarena.app` and the SHA-1 fingerprint of the signing certificate. Register development and Google Play signing certificates as applicable. |
| iOS | Bundle ID `com.examarena.app`. Copy the iOS client ID. |

Use a Web client ID for `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, even on Android and
iOS. Android's registered client is selected by the package and signing
certificate; its client ID does not need to be embedded in the JavaScript app.
No OAuth client secret is needed or accepted by this integration.

## 2. Configure the app and backend

Copy `frontend/mobile/.env.example` to `frontend/mobile/.env.local` and set:

```dotenv
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=YOUR_IOS_CLIENT_ID.apps.googleusercontent.com
EXPO_PUBLIC_USE_MOCK=false
```

Set the matching backend environment variable:

```dotenv
GOOGLE_CLIENT_ID_WEB=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
```

`GOOGLE_CLIENT_ID_IOS` and `GOOGLE_CLIENT_ID_ANDROID` can also allow additional
native token audiences if required. The normal SDK flow requests tokens for the
Web server client ID. The API rejects Google sign-in while no allowed client ID
is configured, and rejects wrong audiences, expired tokens, and unverified emails.
An allowed `azp` does not override an incorrect `aud`.

For local API development, use `backend/.env`. For the hosted Cloud Run API, set
the environment variables on that service and deploy the updated backend. Merely
updating the mobile environment does not configure or deploy the backend.

For Expo cloud builds, set the public client IDs in the selected Expo environment
(`development`, `preview`, or `production`) as well. Public client IDs are build
configuration, not secrets. Do not put private OAuth credentials in `EXPO_PUBLIC_*`.

`app.config.ts` derives the Google iOS callback URL scheme from the iOS client ID.
Rebuild the native app after adding or changing it; Metro reload alone cannot
change an installed app's URL schemes. Without an iOS client ID, the app still
loads and Google sign-in explains that it is unavailable.

## 3. Build and run

Expo Go does not include the Google native module. It remains usable for the other
features; use email/password there. Test native Google sign-in in an installed
development or production build.

From `frontend/mobile/`, create a development build:

```sh
npx eas-cli@latest build --profile development --platform android
# For a registered iOS device and an Apple developer account:
npx eas-cli@latest build --profile development --platform ios
```

Install the resulting build, then start Metro from the repository root:

```sh
npm run mobile:dev:tunnel
```

For web, run from `frontend/mobile/`:

```sh
npx expo start --web --port 8081
```

If port 8081 is occupied, choose another port and add its exact origin to the Web
OAuth client. The browser button uses a popup and Google's own rendered UI;
closing the popup does not create an app session.

## 4. Verify with real OAuth configuration

- A new Google account creates a user and opens exam selection.
- An existing verified email links to that user's account instead of duplicating it.
- A returning account with an active exam opens the dashboard.
- Canceling sign-in leaves the user signed out and the button available.
- Signing out clears both the app session and Google's remembered app session.
- An account with an unverified email, a wrong-audience token, or an expired token
  is rejected without creating a session.
- Missing IDs and Expo Go display a useful message and preserve email/password
  sign-in.

Automated backend tests cover token rejection and HTTP error status codes without
contacting Google. Run `npm run test:google` for the native adapter and browser
loader regression tests (Node.js 24+). A device test of the native account chooser still requires
your client IDs, signing certificates, and an installed native build.

References: [Expo Google authentication](https://docs.expo.dev/guides/google-authentication/),
[native SDK configuration](https://react-native-google-signin.github.io/docs/setting-up/expo),
[Google web setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
