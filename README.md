# Countdown

[Open Countdown](https://peterkuo.github.io/countdown/) · [繁體中文](https://peterkuo.github.io/countdown/?lang=zh-TW) · [Explore the app directory](https://peterkuo.github.io/webApps/)

A quiet list of dates for phones, tablets and desktops. Today opens in the middle. Scroll up for earlier events and down for upcoming ones. Tap the calendar at the top to return to today. Larger gaps between events mean more days in between.

Choose **Add event**, enter a name and a date, and optionally mark it important. A red dot highlights that event without changing the order. The list counts local calendar days. Past events stay on the list. Tap any row to edit, reschedule or delete it. Undo is available for 12 seconds after deletion.

Use **? → Text size** to choose Small, Medium, Large (default) or Extra large. The list changes immediately and remembers your choice in this browser. On narrow screens, dates move under event names to leave room for the day count.

## Data and backups

This app stores event names, dates, importance and random IDs in IndexedDB on your device. It requests persistent storage where available. Browsers can decline the request. Private sessions, clearing site data or device storage pressure may cause data loss. If storage is unavailable the app warns you and can export temporary entries. A failed write leaves the editor open. Changes in another tab are checked before editing or deleting.

Use **? → Export backup** to save a private, unencrypted JSON file. Store this file somewhere safe, especially before changing devices, browsers or site addresses. **Import backup** validates the whole file, skips IDs already present and matches by name, date and importance against existing events. It keeps local changes. There is no account or automatic synchronization. Downloads of the app HTML contain no personal events. Browser support for saving data from local files varies. Keep a separate backup.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/countdown/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. If you have work in progress, reopen the app after finishing. Both modes can use their last complete copy offline. Clearing site data can remove cached versions.

To keep a version, download its offline HTML before updating. The saved file stays on that version even when connected to the internet. Keep the old file and download a new copy after updating the website.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open the saved file in a browser with JavaScript enabled. Download it again for updates.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen. Launch once online to cache the app.

Automatic uses the browser’s primary language or English if unsupported. Choose from 18 languages. A manual language choice is stored locally. A language in the URL applies to the current visit.

## Version history

Open Help (?) and expand **Version history** while online. The three most recent older releases appear first. Choose **Open** to try a fixed version in a separate tab or **Download** to keep its standalone HTML. Each archived release stores its own preferences and events. Your current tab and installed version stay in place.

On an authorized release, `node tools/publish.mjs` archives the previous published build and keeps the preview number. Verify the previous deployment first. To backfill a reviewed release, run `node tools/history.mjs <full-commit-id>` with its confirmed Git ID on the history of `origin/main`. Check the resulting `history/index.json`, matching HTML, license and isolated storage. Exclude unsafe versions in `tools/blocked-versions.json` and remove their files and index entries.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs tools/countdown.test.mjs
node tools/preview.mjs
```

For optional end-to-end checks, make Playwright available to Node and install Microsoft Edge. Run `node tools/browser.cjs http://127.0.0.1:4173/` against the local preview in another terminal. The test uses fresh profiles and writes sample screenshots to a temporary folder.

Check that origin/main reflects the last push. The first preview uses v001. Changes after a release use its next number. Starting the preview server also prepares the version and offline build. Repeat the preparation command after edits to regenerate the download without advancing the number. An unchanged published checkout keeps its original version.

Open [the preview](http://127.0.0.1:4173/). A different port can be passed as the last argument. After release authorization, use `node tools/publish.mjs` on clean main with the confirmed origin. The 18 localized directory names are in `tools/directory-names.json`. The publisher always checks the names before archiving or pushing and verifies the preview number against the remote. The publisher uses the sibling webapp-kit and webApps checkouts and authenticated GitHub CLI to verify the public deployment and update the shared directory. Retry the same command after fixing a failed sync. Check the live UI separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
