# untrack

<p>
  <a href="https://www.npmjs.com/package/untrack"><img src="https://img.shields.io/npm/v/untrack" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/untrack"><img src="https://img.shields.io/npm/dm/untrack" alt="npm downloads per month"></a>
  <a href="https://bundlephobia.com/package/untrack"><img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="zero dependencies"></a>
  <a href="https://github.com/ckgiri/untrack/actions/workflows/check-sources.yml"><img src="https://img.shields.io/badge/list%20updated-2026--12--01-blue" alt="parameter list updated 2026-12-01"></a>
  <a href="https://github.com/ckgiri/untrack/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/untrack" alt="MIT license"></a>
</p>

**Remove tracking parameters from URLs.**

`utm_source`, `fbclid`, `gclid` and 300+ more, plus site rules for YouTube, Instagram, TikTok, Amazon, Flipkart and 19 other sites. Checked every week against the AdGuard URL Tracking filter. Everything else stays exactly as it was: the other parameters, their order and encoding, and the `#fragment`.

Zero dependencies. Works in Node, Bun, Deno, edge runtimes and browsers.

```bash
npm install untrack
```

```js
import { untrack } from "untrack";

untrack("https://example.com/post?id=7&utm_source=newsletter&fbclid=IwAR3x");
// "https://example.com/post?id=7"

untrack("https://youtu.be/dQw4w9WgXcQ?si=AbC123xyz&t=42");
// "https://youtu.be/dQw4w9WgXcQ?t=42"

untrack("https://www.amazon.in/dp/B0ABC12345/ref=sr_1_3?crid=2X&keywords=mouse&qid=17&sr=8-3");
// "https://www.amazon.in/dp/B0ABC12345?keywords=mouse"
```

Or from the terminal:

```bash
npx untrack "https://example.com/?id=7&utm_source=news&fbclid=abc"
# https://example.com/?id=7

npx untrack --clipboard
# Cleans the links you just copied, in place (Windows, macOS and Linux)
```

## Common tasks

| I want to… | Use |
|---|---|
| Clean one URL | `untrack(url)` |
| Clean every link in a message, Markdown or HTML | `untrackText(text)` |
| Know what would be removed | `findTracking(url)`: `["utm_source", "fbclid"]` |
| Check whether a URL has tracking | `hasTracking(url)` |
| Keep a parameter I need | `untrack(url, { keep: ["utm_source"] })` |
| Remove my own parameters too | `untrack(url, { remove: ["ref", "campaign_*"] })` |
| Remove affiliate tags as well | `untrack(url, { affiliates: true })` |
| Clean the links on my clipboard | `npx untrack --clipboard` |
| Remove `utm_*` from my site's address bar, so visitors share clean links | `cleanAddressBar()` |

## Where it's useful

- **Share buttons and "copy link":** give people clean links.
- **Chat apps and comments:** clean links before saving or displaying a message, with `untrackText`.
- **Analytics and logs:** group `/pricing?utm_source=a` and `/pricing?utm_source=b` as one page.
- **Canonical URLs and caching:** one cache key per page, not one per campaign.
- **Bookmarks, read-later apps and link shorteners:** store the real URL.
- **Privacy:** click IDs like `fbclid` and `gclid` identify the person who clicked.

## Clean links on your own site

Campaign links bring visitors to your site with `?utm_source=…&fbclid=…` in the address bar. When they copy the link to share it, the tracking goes with it, and your analytics then counts their friends as campaign visits.

`cleanAddressBar()` removes the tracking from the address bar without reloading the page:

```html
<script type="module">
  import { cleanAddressBar } from "https://cdn.jsdelivr.net/npm/untrack@1/+esm";
  // After analytics has recorded the page view (it reads utm_* then).
  window.addEventListener("load", () => cleanAddressBar());
</script>
```

It keeps the page's history state, does nothing on pages that are already clean, and is safe to call during server-side rendering.

## What it removes

**Everywhere:**

| Kind | Parameters |
|---|---|
| Campaign tags | `utm_*`, `mtm_*` (Matomo), `pk_campaign`, `pk_kwd`… (Piwik), `hsa_*` (HubSpot ads), `itm_*`, `int_*`, `at_*` (AT Internet), `cmpid` |
| Ad click IDs | `fbclid`, `gclid`, `gclsrc`, `dclid`, `gbraid`, `wbraid`, `gad_source`, `msclkid`, `yclid`, `ttclid`, `twclid`, `li_fat_id`, `epik`, `ScCid`, `irclid`, `fbadid`… |
| Affiliate networks' click IDs | `irclickid`, `irgwc` (Impact), `cjevent` (CJ), `ranMID`, `ranSiteID` (Rakuten), `awc` (Awin), `sscid` (ShareASale), `tduid` (Tradedoubler)… |
| Mobile attribution | `adjust_campaign`, `adj_t` (Adjust), `af_ad`, `af_adset`, `af_xp` (AppsFlyer), `mt_campaign` (myTarget)… |
| Analytics | `_ga`, `_gl`, `srsltid`, `xtor`, `s_cid`, `_openstat`, `_branch_match_id`, `adobe_mc_ref`, `guccounter` (Yahoo)… |
| Email tools | `mc_cid`, `mc_eid` (Mailchimp), `_hsenc`, `_hsmi`, `__hstc` (HubSpot), `mkt_tok` (Marketo), `_kx` (Klaviyo), `elq*` (Eloqua), `bsft_*` (Blueshift), `vero_id`… |
| Social | `igshid`, `fb_action_ids`, `fb_ref`, `fb_source`… |

**Only on the site where they mean tracking**, because elsewhere the same name can be a real parameter:

| Site | Parameters |
|---|---|
| YouTube | `si`, `feature`, `pp`, `embeds_referring_euri`… |
| Spotify | `si`, `sp_cid`, `pi`, `dlsi`, `referral` |
| X / Twitter | `s`, `t`, `ref_src`, `ref_url`, `cxt` |
| Instagram | `igsh`, `igshid`, `ig_rid`, `igsi`… |
| Threads | `xmt`, `igshid` |
| Facebook | `mibextid`, `__tn__`, `__cft__*`, `ref`… |
| LinkedIn | `trk`, `trkInfo`, `trackingId`, `lipi`, `refId`… |
| TikTok | `_r`, `_t`, `is_from_webapp`, `sender_device`, `share_app_id`, `u_code`… |
| Reddit | `share_id`, `rdt`, `ref`, `ref_source` |
| Medium, Substack, Quora, GitHub | `source`; `r`, `s`; `share`; `email_source` |
| Amazon | the `/ref=…` path segment, `crid`, `qid`, `sr`, `sprefix`, `pd_rd_*`, `pf_rd_*`… |
| Flipkart | `otracker`, `fm`, `ssid`, `srno`, `ppt`, `_refId`, `iid`… |
| eBay, AliExpress | `_trksid`, `_trkparms`, `mkevt`…; `spm`, `scm`, `pvid`… |
| Temu, Shopee | `_x_*`, `_oak_*`, `refer_*`…; `sp_atk`, `xptdk`… |
| Etsy, Target, IMDb | `click_key`, `ref`…; `afid`, `fndsrc`…; `ref_`, `pf_rd_*` |
| Google (search, Play), Bing | `ved`, `ei`, `sca_esv`, `oq`, `pcampaignid`…; `form`, `cvid`… |

The full lists are exported as `trackingParams`, `trackingPrefixes` and `siteRules`.

Parameters that can change what a page shows are left alone, even where some blockers remove them: for example TikTok's `q`, Temu's currency and region, Flipkart's `lid` (which seller) and Target's `location`.

**Affiliate tags stay by default.** Amazon's `tag`, eBay's `campid`, AliExpress's `aff_*` and Flipkart's `affid` pay the person who shared the link. Pass `{ affiliates: true }` (CLI: `--affiliates`) to remove them too.

## API

| Export | Returns |
|---|---|
| `untrack(url, options?)` | The URL without tracking. A string for a string, a `URL` for a `URL`. Relative URLs work. |
| `untrackText(text, options?)` | The text with every `http(s)` URL cleaned. Sentence punctuation after a link is left alone, and `&amp;` in HTML works. |
| `findTracking(url, options?)` | The removed parameter names, lowercased; `"/ref="` for Amazon's path segment. |
| `hasTracking(url, options?)` | `true` when `untrack` would change the URL. |
| `cleanAddressBar(options?)` | Removes tracking from the browser's address bar without a reload. `true` when it changed the URL. |
| `trackingParams`, `trackingPrefixes`, `siteRules` | The rules, frozen. |
| `listUpdated` | The date the lists were last reviewed, e.g. `"2026-12-01"`. |

Options:

| Option | Default | |
|---|---|---|
| `keep` | `[]` | Parameter names to keep anyway |
| `remove` | `[]` | More names to remove; `"name*"` removes every name starting with `name` |
| `affiliates` | `false` | Also remove affiliate parameters |
| `sites` | `true` | Apply the site rules |

Parameter names match case-insensitively, and encoded names (`utm%5Fsource`) are decoded first.

## CLI

```
untrack <url>...            Print each URL without tracking parameters
<text> | untrack            Clean every URL in text from standard input
untrack --clipboard         Clean the links on your clipboard, in place

--affiliates                Also remove affiliate parameters
--keep <names>              Parameters to keep, e.g. utm_source,ref
--remove <names>            More parameters to remove; "name*" removes a prefix
--no-sites                  Skip site rules
--explain                   Also list what was removed (to standard error)
```

Clipboard support uses the tools that come with your system: PowerShell on Windows, `pbpaste` and `pbcopy` on macOS, and `wl-clipboard`, `xclip` or `xsel` on Linux.

## How the list stays current

A GitHub Action runs every Monday:
- It compares the lists with the [AdGuard URL Tracking filter](https://github.com/AdguardTeam/AdguardFilters), the most complete public list.
- Parameters nobody has reviewed yet open an issue.
- Each one is added by hand, after checking that removing it doesn't change what the page shows.

Only names are compared; no rules are copied. Names left out on purpose are recorded in `scripts/reviewed.json`.

## FAQ

**Why not `new URL()` and `searchParams.delete()`?** That re-encodes the whole query: `a%20b` becomes `a+b`, and `?flag` becomes `?flag=`. Some servers and signed URLs treat those as different. untrack only removes parameters and leaves everything else byte for byte.

**A tracking parameter is missing.** Open an issue or a pull request with an example URL. Site-specific names need the site, so that a real parameter elsewhere isn't removed by mistake.

## Sponsors

**Free and open source, MIT-licensed.** If this project saves you or your team time, sponsoring is the best way to give back. It funds maintenance, security fixes and new features across all my open-source packages, so they stay reliable, independent and free for everyone.

<p>
  <a href="https://github.com/sponsors/ckgiri"><img src="https://img.shields.io/badge/Sponsor-ckgiri-ea4aaa?logo=githubsponsors&logoColor=white" alt="Sponsor ckgiri on GitHub"></a>
</p>

| Sponsor as | You get |
|---|---|
| **A company** | Your logo here, with a link to your site, and early answers on issues that affect you |
| **An individual** | Your name here, and my thanks |

Thank you to everyone who supports this work. Your logo or name could be the first one here: [become a sponsor](https://github.com/sponsors/ckgiri).

## License

MIT
