# IronLedger

[Open IronLedger](https://luis-sierra-muntane.github.io/IronLedger/) · [Deployment status](https://github.com/luis-sierra-muntane/IronLedger/actions/workflows/pages.yml)

An installable, offline training log for lifting, sports and body weight. It runs entirely in a browser, with no account, build step, remote database or subscription. The static app is in [dist](dist).

## Get through a session

1. Open **Today** and choose **Start workout**, or tap play on Push Day, Pull Day, Leg Day or one of your own routines.
2. Pick an exercise or type a new one. Enter weight and reps. Use a blank weight for bodyweight sets. Tap the checkmark to log each set and start the rest timer. Tap it again to unlock a set.
3. **Add set** copies the last row. The next time you do the exercise, its last logged sets are prefilled and remain unchecked. Only checked sets count.
4. Use **Finish** to review the date, duration and notes. You can save a routine at the same time. Set edits automatically save to a local draft. If you close the app, tap **Resume workout**.
5. Use **Log sport** to track activities by name, time and notes. Use **Log weight** for a daily weigh-in. Saving twice for a date updates that day's weight.

**History** lets you edit, delete or repeat a session. Tap a calendar day on Today to filter the log by date. **Progress** shows lift records and set history, body-weight trends and eight weeks of activity. Tap a point or bar to see its value. Each lift has three records. They show the heaviest weight, most completed sets in one workout and highest session volume. Two workouts on the same day count separately for the sets record.

Weeks start on Monday. Multiple sessions on a day count as one active day. Weigh-ins do not count as exercise. Volume is the sum of added weight × reps, so bodyweight sets contribute reps only. Choose a consistent convention for dumbbell weight and reps per side.

## GitHub Pages and automatic updates

Open [IronLedger](https://luis-sierra-muntane.github.io/IronLedger/) on your phone. Use it in a browser or install it on your home screen. Each device keeps a separate log. To move records from a local preview, export them in the preview and restore the file in the app you plan to use.

The [Pages workflow](.github/workflows/pages.yml) runs on each push to `main`. It checks the JavaScript, runs the tests and publishes only `dist/` when they pass. GitHub Pages uses GitHub Actions as the publishing source. No additional server or paid service is needed.

The app checks for updates on launch and when returning to it online after 15 minutes. It downloads a release before switching the offline cache. An idle Today screen can refresh automatically. An active workout or open form stays in place. Reopen the app to pick up the latest version if needed.

The app sends no workout data to GitHub. Other pages on the same `luis-sierra-muntane.github.io` host share a browser storage origin. Only host trusted code there.

## Install before you start logging

- **iPhone** — In Safari tap Share, choose Add to Home Screen, enable Open as Web App and tap Add. [Apple guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)
- **Android** — In Chrome open the menu, select Install and create shortcut or Add to Home screen, then Install. [Chrome guide](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en)
- Launch the home-screen icon while online. Confirm **Ready offline on this device** in Settings, then try reopening in airplane mode. Use the same icon each time. Rest timers use elapsed time and update on return. They do not deliver lock-screen notifications.

## Backups and decisions for later

- **Data location**. The app uses local browser storage. There is no sync or server copy. Keep the phone as the main log unless you decide to build sync. The installed iPhone app can have separate storage from Safari. Clearing browser data, storage eviction or removing the app can lose records. [WebKit installation notes](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/#login-cookies) · [Storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)
- **Backup habit**. Use **Settings → Export** weekly and before changing browser, device, installation or hosting URL. Keep the JSON file private. It includes notes, routines, settings and any unfinished workout, in plain text. In the destination app use **Settings → Restore**. Restoring validates the file and asks before replacing the current log. It does not merge logs. Avoid editing from multiple windows.
- **Training preferences**. Defaults are kilograms, four active days per week and 90 seconds of rest. Adjust these in Settings. Switching between kg and lb converts existing records. The app supports one workout draft and one body-weight value per date.
- **Scope**. Sports use duration and notes. Distance, pace, wearable imports and automatic cross-device backups are possible future additions.

## Local development

Use Node.js 22 or newer. No dependency installation is required.

```sh
node serve.js
node --test tests/*.test.js
```

Open [the local preview](http://127.0.0.1:8080/). A local address works only on that computer. Use HTTPS for a phone installation. Opening the HTML file directly will not load the app modules.

The production assets are tracked directly in `dist/`. Keep the offline file list in `dist/sw.js` current when adding or removing assets. The deployment stamps a unique cache version into the published service worker using the Git commit ID. For development, use a fresh port such as `node serve.js 8081` to test an uncached first load.

## Assets

Inter and Barlow Condensed are bundled locally with their [Inter](dist/assets/inter-license.txt) and [Barlow](dist/assets/barlow-license.txt) licenses. The app icon and routine graphics use original vectors. The [barbell banner](dist/assets/barbell.jpg) is a compressed JPEG produced with built-in ImageGen. [Image creation details](ARTWORK.md)
