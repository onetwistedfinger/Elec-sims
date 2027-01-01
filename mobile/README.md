# Elec Sims mobile release preflight

This branch wraps the existing root PWA (v1.1.199 at the base commit) with Capacitor 8. The original deployed PWA, index, service worker and cache are untouched. The native web bundle is generated from the current root source on every build; do not edit the generated www directory.

## Before buying any developer membership

- [x] Confirm source/version and isolate changes on a separate release branch.
- [x] Prepare Capacitor config; proposed application ID com.onetwistedfinger.elecsims (owner must confirm).
- [x] Local Three.js r128 and bundled web assets, store-managed updates, native backup/image sharing and clipboard.
- [x] Source marker and JavaScript syntax check; account-free CI build definitions.
- [x] Android build passed: debug APK and unsigned release AAB; browser smoke test loaded Three.js locally, created a plan, rendered 3D, retained the plan on reload and exported a backup with no remote requests.
- [ ] iOS simulator and unsigned physical-device IPA builds: wait for a macOS runner.
- [x] Commit generated npm lock from successful Android run; future runs use npm ci (retest both platforms).
- [ ] Install and test Android APK on physical phone; verify Android 16 layout/edge-to-edge, Android back behavior, 2D/3D, power simulation, plan autosave, restoration, export/import, file picker, aircraft mode, process kill/relaunch and app update.
- [ ] Test iOS simulator and real iPhone (requires Xcode on Mac or signed cloud build). Check iPhone safe areas, iPad layout if supported, native share, rotation, keyboard, touch and persistence. Unsigned simulator build cannot be installed on an iPhone.
- [ ] Verify existing plans migrate via PWA Settings > Export library; native app Settings > Import library. Browser/PWA and native storage are separate. Do not delete the PWA until imported plans have been verified.
- [ ] Audit electrical educational content against applicable standards; label simulation as learning only.
- [ ] Review all icons, graphics and their licenses; inspect existing icon at 1024 px and Google Play 512 px. Provide actual device screenshots, not mockups. Capture 2D, 3D, panel, wiring, simulation and learning.
- [ ] Confirm app title, publisher, public support contact, privacy policy URL, languages, pricing and countries; finalize store/ drafts. Do not claim English app UI until localized.
- [ ] Publish actual non-placeholder HTML privacy policy and support page at an accessible public HTTPS URL; add privacy policy access to final native settings. Verify data handling and answer both store questionnaires; audit SDK privacy manifests, permissions and device logs. No accounts, ads or analytics assumed.
- [ ] Create complete listing assets: Apple app icon + required iPhone/iPad screenshot sizes if supported; Google icon, screenshot set and 1024x500 feature graphic. Verify exact requirements in consoles when registering.
- [ ] Recruit at least 12 real Android testers before paying; new personal Google Play accounts require a qualifying closed test of at least 12 opted-in testers continuously for 14 days.

## Windows Android
Install Node.js 22+ and Android Studio (with Android SDK 36, Build-Tools 36 and platform tools, and JDK 21).
From the repository:
```powershell
cd mobile
npm ci
npm run android
npm test
npx cap open android
```
In Android Studio run the debug app on a USB-debuggable Android device or emulator. APK: android/app/build/outputs/apk/debug. AAB: android/app/build/outputs/bundle/release; unsigned release is not upload-ready. The build code is derived from the app version; set ELEC_BUILD_NUMBER on later builds to a monotonically increasing number when necessary.

## macOS / iOS
Requires macOS, Xcode 26+ with the iOS 26+ SDK, simulator runtime and the xcodeproj Ruby gem:
```sh
cd mobile
npm ci
gem install xcodeproj
npm run ios
npm test
npx cap open ios
```
The Actions job compiles an unsigned simulator app and an unsigned physical-device IPA. The latter requires valid signing/provisioning before it can be installed and is not an App Store submission artifact. With a Mac, free Apple ID personal-team signing may support limited physical-device testing. For App Store distribution and TestFlight, purchase Apple Developer Program membership only when ready.

## Cloud build
GitHub Actions > Mobile preflight (no store accounts). The workflow triggers on release/mobile-preflight. It builds test artifacts using standard public-repository GitHub hosted runners. Monitor available runner quotas. No signing certificates, keystores, store uploads, billing configuration or paid membership required.

## Final publishing (needs owner)
1. Apple: enroll (US$99/year or local price); register bundle ID, create App Store Connect record, complete identity and EU trader status where applicable, sign/archive using distribution certificate/profile or Xcode automatic signing, upload to TestFlight/App Store Connect. Provide privacy policy, support URL, age rating, export compliance, screenshots, review notes and pricing. Submit to review.
2. Google: register Play Console (US$25 one time or local amount), verify identity and Android device if required, create app, create and securely back up upload key (never put keys/passwords in Git), enable Play App Signing, build/sign the AAB, upload to closed test, complete 12 testers/14 days if applicable, apply for production access, complete content rating, data safety, privacy policy and listing, submit production release.
3. Re-check current policies at submission. Do not publish until actual native build and device checks pass.

Official references:
- https://developer.apple.com/support/upcoming-requirements/
- https://developer.apple.com/app-store/review/guidelines/
- https://support.google.com/googleplay/android-developer/answer/11926878
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://capacitorjs.com/docs/v8/
