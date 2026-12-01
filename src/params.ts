/** Tracking parameters removed from every URL. Lowercase; matched case-insensitively. */
export const trackingParams: readonly string[] = Object.freeze([
  // Ad click IDs
  "fbclid", "gclid", "gclsrc", "dclid", "gbraid", "wbraid", "gad_source", "gad_campaignid",
  "msclkid", "yclid", "ysclid", "twclid", "ttclid", "li_fat_id", "epik", "sccid", "irclid",
  "rb_clickid", "s_kwcid", "ef_id", "fbadid", "tgclid", "iclid", "clckid", "pjclid", "loclid",
  "external_click_id", "unicorn_click_id", "ldtag_cl", "erid",
  // Affiliate networks' click IDs (Impact, CJ, Rakuten, Awin, ShareASale, Tradedoubler)
  "irclickid", "irgwc", "ir_adid", "ir_campaignid", "ir_partnerid", "cjevent", "cjdata",
  "ranmid", "raneaid", "ransiteid", "awc", "sscid", "tduid",
  // Mobile attribution (Adjust, AppsFlyer, myTarget)
  "adj_campaign", "adj_creative", "adj_label", "adj_t", "adjust_adgroup", "adjust_campaign",
  "adjust_creative", "adjust_referrer", "adjust_tracker", "adjust_tracker_limit",
  "af_ad", "af_adset", "af_click_lookback", "af_force_deeplink", "af_xp",
  "mt_adset", "mt_campaign", "mt_click_id", "mt_creative", "mt_link_id", "mt_medium", "mt_network",
  // Analytics and cross-domain IDs
  "_ga", "_gl", "srsltid", "_openstat", "xtor", "s_cid", "oly_anon_id", "oly_enc_id",
  "pk_campaign", "pk_kwd", "pk_keyword", "pk_source", "pk_medium", "pk_content", "pk_cid",
  "_branch_match_id", "_branch_referrer", "wickedid", "pk_vid", "adobe_mc_ref", "adobe_mc_sdid",
  "cmpid", "usqp", "ym_tracking_id", "guccounter", "guce_referrer", "guce_referrer_sig",
  "at_campaign", "at_campaign_type", "at_medium", "at_link", "at_link_id", "at_link_origin",
  "at_link_type", "at_creation", "at_emailtype", "at_ptr_name", "at_recipient_id",
  "at_recipient_list", "at_send_date",
  "itm_campaign", "itm_content", "itm_medium", "itm_source", "itm_term",
  "int_campaign", "int_content", "int_medium", "int_source", "int_term",
  "dpg_campaign", "dpg_content", "dpg_medium", "dpg_source",
  // Email and marketing tools
  "mc_cid", "mc_eid", "_hsenc", "_hsmi", "__hssc", "__hstc", "__hsfp", "hsctatracking",
  "mkt_tok", "vero_id", "vero_conv", "_kx", "ml_subscriber", "ml_subscriber_hash",
  "vgo_ee", "_bta_tid", "_bta_c", "elq", "elqaid", "elqak", "elqat", "elqcampaignid", "elqtrackid",
  "mindbox-click-id", "mindbox-message-key", "cstrackid", "sms_click", "sms_source",
  "spot_im_redirect_source",
  // Social share IDs
  "igshid", "fb_action_ids", "fb_action_types", "fb_ref", "fb_source",
  "action_object_map", "action_ref_map", "action_type_map",
]);

/** Prefixes removed from every URL: `utm_source`, `mtm_campaign`, `hsa_cam`, `bsft_eid`… */
export const trackingPrefixes: readonly string[] = Object.freeze(["utm_", "mtm_", "hsa_", "bsft_"]);

/** The date the parameter lists were last reviewed against the AdGuard URL Tracking filter. */
export const listUpdated = "2026-12-01";

export interface SiteRule {
  /** Matches the hostname, without a leading "www.". */
  host: RegExp;
  /** Parameters that only mean tracking on this site. */
  params: readonly string[];
  prefixes?: readonly string[];
  /** Affiliate parameters, removed only with `{ affiliates: true }`. */
  affiliate?: readonly string[];
  affiliatePrefixes?: readonly string[];
  /** Removes `/ref=…` path segments (Amazon). */
  refPath?: boolean;
}

const site = (domains: string) => new RegExp(`(^|\\.)(${domains.replace(/\./g, "\\.")})$`);

/** Parameters that are only tracking on particular sites, because elsewhere they can mean something. */
export const siteRules: readonly Readonly<SiteRule>[] = Object.freeze(([
  // Social
  { host: site("youtube.com|youtu.be|youtube-nocookie.com|youtubekids.com"), params: ["si", "feature", "pp", "embeds_referring_euri", "embeds_referring_origin", "source_ve_path"] },
  { host: site("spotify.com"), params: ["si", "sp_cid", "dlsi", "pi", "referral"] },
  { host: site("x.com|twitter.com"), params: ["s", "t", "ref_src", "ref_url", "refsrc", "cxt"] },
  { host: site("instagram.com"), params: ["igsh", "igshid", "igsi", "ig_rid", "ndid", "dlrf", "psln", "cplk", "rpxt", "srtk", "obrf"] },
  { host: site("threads.net|threads.com"), params: ["xmt", "igshid"] },
  { host: site("facebook.com|fb.com|fb.watch"), params: ["mibextid", "__tn__", "sfnsn", "rdid", "extid", "ref"], prefixes: ["__cft__"] },
  { host: site("linkedin.com"), params: ["trk", "trkinfo", "trackingid", "lipi", "refid", "midtoken", "midsig", "eid"] },
  { host: site("tiktok.com"), params: ["_r", "_t", "is_from_webapp", "sender_device", "is_copy_url", "ug_btm", "share_region", "social_share_type", "share_app_id", "share_link_id", "share_author_id", "u_code", "tt_from", "referer_video_id", "enter_method", "enter_from"] },
  { host: site("reddit.com"), params: ["share_id", "rdt", "ref", "ref_source", "ref_campaign", "post_index"] },
  { host: site("quora.com"), params: ["share"] },
  { host: site("medium.com"), params: ["source"] },
  { host: site("substack.com"), params: ["r", "s", "triedredirect", "isfreemail"] },
  { host: site("github.com"), params: ["email_source", "reference_location"] },
  // Shopping
  {
    host: /(^|.)amazon.[a-z.]+$/,
    params: ["ref", "ref_", "crid", "sprefix", "qid", "sr", "dib", "dib_tag", "content-id", "_encoding", "spla", "smid"],
    prefixes: ["pd_rd_", "pf_rd_"],
    affiliate: ["tag", "linkcode", "linkid", "ascsubtag", "camp", "creative", "creativeasin"],
    refPath: true,
  },
  { host: site("ebay.com|ebay.co.uk|ebay.de|ebay.in"), params: ["_trkparms", "_trksid", "mkevt", "mkcid", "mkrid", "hash"], affiliate: ["campid", "toolid", "customid"] },
  { host: site("aliexpress.com|aliexpress.us"), params: ["spm", "scm", "pvid", "algo_pvid", "algo_exp_id", "gatewayadapt", "utparam-url"], affiliate: ["aff_platform", "aff_trace_key", "sk"] },
  { host: site("flipkart.com"), params: ["otracker", "otracker1", "srno", "ssid", "fm", "ppt", "ppn", "pageuid", "qh", "_refid", "iid", "cid"], affiliate: ["affid"], affiliatePrefixes: ["affextparam"] },
  { host: site("temu.com"), params: ["_p_jump_id", "_p_rfs", "_bg_fs", "adg_ctx", "mrk_rec", "top_gallery_url", "spec_gallery_id", "freesia_scene", "share_img", "from_share"], prefixes: ["_x_", "_oak_", "refer_"] },
  { host: /(^|.)shopee.[a-z.]+$/, params: ["sp_atk", "xptdk", "publish_id", "stm_medium", "stm_source"] },
  { host: site("etsy.com"), params: ["click_key", "click_sum", "ref"] },
  { host: site("target.com"), params: ["ref", "afid", "fndsrc", "dfa", "lnm", "adgroup", "cpng"] },
  { host: site("imdb.com"), params: ["ref_"], prefixes: ["pf_rd_"] },
  // Search
  { host: /(^|.)google.[a-z.]+$/, params: ["ved", "ei", "sa", "usg", "oq", "gs_lcrp", "gs_lp", "sclient", "sxsrf", "uact", "sca_esv", "sca_upv", "iflsig", "bih", "biw", "dpr", "rlz", "sourceid", "aqs", "pcampaignid"] },
  { host: site("bing.com"), params: ["form", "cvid", "pq", "sc", "sk", "ghsh", "ghacc", "ghpl"] },
] satisfies SiteRule[]).map((r) => Object.freeze(r)));
