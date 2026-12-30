# IronLedger

An installable, offline training log for lifting, sports and body weight. It runs entirely in a browser, with no account, build step, remote database or subscription. The static app is in [dist](dist).

## Get through a session

1. Open **Today** and choose **Start workout**, or tap play on Push Day, Pull Day, Leg Day or one of your own routines.
2. Pick an exercise or type a new one. Enter weight and reps. Use a blank weight for bodyweight sets. Tap the checkmark to log each set and start the rest timer. Tap it again to unlock a set.
3. **Add set** copies the last row. The next time you do the exercise, its last logged sets are prefilled and remain unchecked. Only checked sets count.
4. Use **Finish** to review the date, duration and notes. You can save a routine at the same time. Set edits automatically save to a local draft. If you close the app, tap **Resume workout**.
5. Use **Log sport** to track activities by name, time and notes. Use **Log weight** for a daily weigh-in. Saving twice for a date updates that day's weight.

**History** lets you edit, delete or repeat a session. Tap a calendar day on Today to filter the log by date. **Progress** shows lift records and set history, body-weight trends and eight weeks of activity. Tap a point or bar to see its value.

Weeks start on Monday. Multiple sessions on a day count as one active day. Weigh-ins do not count as exercise. Volume is the sum of added weight × reps, so bodyweight sets contribute reps only. Choose a consistent convention for dumbbell weight and reps per side.

## Put it on your phone for $0

**Recommended option — Cloudflare Pages Free with GitHub integration**

This keeps the GitHub repository private. The deployed app is publicly accessible, and each installation has a separate local log. The app sends no training data to the host. Anyone visiting the URL can inspect the frontend files. Use a dedicated project URL and the free subdomain.

1. In Cloudflare, open **Workers & Pages → Create application → Pages** and choose the option to import an existing Git repository. Grant access to just IronLedger. [Connect GitHub](https://developers.cloudflare.com/pages/get-started/git-integration/)
2. Select `main`, framework preset **None**, build command `exit 0`, output directory `dist`. Leave the root directory at the repository root. No secrets, environment variables or Functions are needed. [Static HTML setup](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
3. Deploy, then open the production `https://<project>.pages.dev/` address on your phone. Keep that URL stable. Use the Free plan, with no paid domain or add-ons. Static asset requests are free and unlimited. The Free plan allows 500 builds per month. [Pricing](https://developers.cloudflare.com/pages/functions/pricing/) · [Limits](https://developers.cloudflare.com/pages/platform/limits/)

**Alternative — manual upload**. In [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), upload the contents of `dist/` as a folder or ZIP with `index.html` at the root. This avoids connecting GitHub but needs a new upload for every release. Switching a Direct Upload project to Git integration later requires a new project.

**Alternative — GitHub Pages**. On GitHub Free this requires a public source repository. If you choose that option, push the static directory to a dedicated branch with `git subtree push --prefix dist origin gh-pages`, then select **Settings → Pages → Deploy from a branch → gh-pages → /(root)**. Repeat the subtree push after updates. Project sites on the same host share a browser storage origin, so use only if you trust all sites on that host. [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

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

The production assets are tracked directly in `dist/`. When changing assets, update the file list and bump the cache version in `dist/sw.js`. Close all old tabs and reopen to activate a new version. For development, use a fresh port such as `node serve.js 8081` to test an uncached first load.

## Assets

Inter and Barlow Condensed are bundled locally with their [Inter](dist/assets/inter-license.txt) and [Barlow](dist/assets/barlow-license.txt) licenses. The app icon and routine graphics use original vectors. The [barbell banner](dist/assets/barbell.jpg) is a compressed JPEG produced with built-in ImageGen. [Image creation details](ARTWORK.md)
