/** Tracking parameters removed from every URL. Lowercase; matched case-insensitively. */
export const trackingParams: readonly string[] = Object.freeze([
  // Ad click IDs
  "fbclid", "gclid", "gclsrc", "dclid", "gbraid", "wbraid", "gad_source", "gad_campaignid",
  "msclkid", "yclid", "ysclid", "twclid", "ttclid", "li_fat_id", "epik", "sccid", "irclid",
  "rb_clickid", "s_kwcid", "ef_id",
  // Analytics and cross-domain IDs
  "_ga", "_gl", "srsltid", "_openstat", "xtor", "s_cid", "oly_anon_id", "oly_enc_id",
  "pk_campaign", "pk_kwd", "pk_keyword", "pk_source", "pk_medium", "pk_content", "pk_cid",
  "_branch_match_id", "wickedid",
  // Email and marketing tools
  "mc_cid", "mc_eid", "_hsenc", "_hsmi", "__hssc", "__hstc", "__hsfp", "hsctatracking",
  "mkt_tok", "vero_id", "vero_conv", "_kx", "ml_subscriber", "ml_subscriber_hash",
  "vgo_ee", "_bta_tid", "_bta_c",
  // Social share IDs
  "igshid", "fb_action_ids", "fb_action_types", "fb_ref", "fb_source",
]);

/** Prefixes removed from every URL: `utm_source`, `mtm_campaign`, `hsa_cam`… */
export const trackingPrefixes: readonly string[] = Object.freeze(["utm_", "mtm_", "hsa_"]);

export interface SiteRule {
  /** Matches the hostname, without a leading "www.". */
  host: RegExp;
  /** Parameters that only mean tracking on this site. */
  params: readonly string[];
  prefixes?: readonly string[];
  /** Affiliate parameters, removed only with `{ affiliates: true }`. */
  affiliate?: readonly string[];
  /** Removes `/ref=…` path segments (Amazon). */
  refPath?: boolean;
}

const site = (domains: string) => new RegExp(`(^|\\.)(${domains.replace(/\./g, "\\.")})$`);

/** Parameters that are only tracking on particular sites, because elsewhere they can mean something. */
export const siteRules: readonly Readonly<SiteRule>[] = Object.freeze(([
  { host: site("youtube.com|youtu.be"), params: ["si", "feature", "pp"] },
  { host: site("spotify.com"), params: ["si"] },
  { host: site("x.com|twitter.com"), params: ["s", "t", "ref_src", "ref_url"] },
  { host: site("instagram.com"), params: ["igsh", "igshid"] },
  { host: site("facebook.com|fb.com|fb.watch"), params: ["mibextid", "__tn__", "sfnsn", "rdid", "ref"], prefixes: ["__cft__"] },
  { host: site("linkedin.com"), params: ["trk", "trkinfo", "trackingid", "lipi", "refid", "midtoken", "midsig", "eid"] },
  { host: site("tiktok.com"), params: ["_r", "_t", "is_from_webapp", "sender_device", "is_copy_url"] },
  { host: site("reddit.com"), params: ["share_id", "rdt", "ref", "ref_source", "ref_campaign"] },
  { host: site("medium.com"), params: ["source"] },
  { host: site("substack.com"), params: ["r", "s", "triedredirect"] },
  {
    host: /(^|\.)amazon\.[a-z.]+$/,
    params: ["ref", "ref_", "crid", "sprefix", "qid", "sr", "dib", "dib_tag", "content-id", "_encoding", "pd_rd_r", "pd_rd_w", "pd_rd_wg", "pd_rd_i", "pf_rd_p", "pf_rd_r", "spla", "smid"],
    prefixes: ["pd_rd_", "pf_rd_"],
    affiliate: ["tag", "linkcode", "linkid", "ascsubtag", "camp", "creative", "creativeasin"],
    refPath: true,
  },
  { host: site("ebay.com|ebay.co.uk|ebay.de|ebay.in"), params: ["_trkparms", "_trksid", "mkevt", "mkcid", "mkrid", "hash"], affiliate: ["campid", "toolid", "customid"] },
  { host: site("aliexpress.com|aliexpress.us"), params: ["spm", "scm", "pvid", "algo_pvid", "algo_exp_id", "gatewayadapt"], affiliate: ["aff_platform", "aff_trace_key", "sk"] },
  { host: site("flipkart.com"), params: ["otracker", "otracker1", "srno", "ssid", "fm", "ppt", "ppn", "pageuid", "qh"], affiliate: ["affid", "affextparam1", "affextparam2"] },
  { host: /(^|\.)google\.[a-z.]+$/, params: ["ved", "ei", "sa", "usg", "oq", "gs_lcrp", "gs_lp", "sclient", "sxsrf", "uact", "sca_esv", "sca_upv", "iflsig", "bih", "biw", "dpr", "rlz", "sourceid", "aqs"] },
  { host: site("bing.com"), params: ["form", "cvid", "pq", "sc", "sk", "ghsh", "ghacc", "ghpl"] },
] satisfies SiteRule[]).map((r) => Object.freeze(r)));
