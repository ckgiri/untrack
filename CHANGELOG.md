# Changelog

## 1.0.0

- First release.
- `untrack(url)` removes `utm_*`, click IDs (`fbclid`, `gclid`, `msclkid`…), analytics and email-tool parameters, keeping every other parameter, its order and encoding, and the fragment.
- Site rules for YouTube, Spotify, X, Instagram, Facebook, LinkedIn, TikTok, Reddit, Medium, Substack, Amazon (including `/ref=` paths), eBay, AliExpress, Flipkart, Google and Bing.
- Affiliate parameters stay unless `{ affiliates: true }`.
- `untrackText()` for messages, Markdown and HTML; `findTracking()` and `hasTracking()`.
- Options: `keep`, `remove` (with `name*` prefixes), `affiliates`, `sites`.
- CLI: `npx untrack <url>` or pipe text in.
- Zero dependencies; ESM and CommonJS with types.
