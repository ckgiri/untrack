# Changelog

## 1.1.0

- **300+ tracking parameters** (was 150+): Eloqua, Blueshift, Impact, CJ, Rakuten, Awin, ShareASale, Tradedoubler, Adjust, AppsFlyer, myTarget, Adobe, Yahoo, AT Internet and more.
- **24 sites** (was 16): new rules for Threads, Temu, Shopee, Etsy, Target, IMDb, Quora, GitHub and Google Play, and more parameters for YouTube, Spotify, X, Instagram, Facebook, TikTok, Reddit, Substack, AliExpress and Flipkart.
- **`cleanAddressBar()`** removes tracking from the browser's address bar without a reload, so visitors share clean links.
- **`npx untrack --clipboard`** cleans the links on your clipboard in place, on Windows, macOS and Linux.
- `listUpdated`: the date the lists were last reviewed.
- The lists are checked every week against the AdGuard URL Tracking filter; new parameters open an issue for review.

## 1.0.0

- First release.
- `untrack(url)` removes `utm_*`, click IDs (`fbclid`, `gclid`, `msclkid`…), analytics and email-tool parameters, keeping every other parameter, its order and encoding, and the fragment.
- Site rules for YouTube, Spotify, X, Instagram, Facebook, LinkedIn, TikTok, Reddit, Medium, Substack, Amazon (including `/ref=` paths), eBay, AliExpress, Flipkart, Google and Bing.
- Affiliate parameters stay unless `{ affiliates: true }`.
- `untrackText()` for messages, Markdown and HTML; `findTracking()` and `hasTracking()`.
- Options: `keep`, `remove` (with `name*` prefixes), `affiliates`, `sites`.
- CLI: `npx untrack <url>` or pipe text in.
- Zero dependencies; ESM and CommonJS with types.
