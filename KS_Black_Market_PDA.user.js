// ==UserScript==
// @name         KS Black Market PDA
// @namespace    kingshade.ks-black-market
// @version      0.5.1
// @description  Travel advisor: the best runs abroad for every item sold abroad, and when to leave Torn to land right after a restock, for members of Politically Incorrect. Reads from the KS Black Market server and, for your cash, travel method and item slots, from the Torn page you have open. Never clicks, navigates or contacts Torn.
// @author       Kingshade
// @match        https://www.torn.com/*
// @noframes
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      blackmarket.kingshadeprotocol.com
// @downloadURL  https://raw.githubusercontent.com/Hjunez/kingshade-leader-tools/main/KS_Black_Market_PDA.user.js
// @updateURL    https://raw.githubusercontent.com/Hjunez/kingshade-leader-tools/main/KS_Black_Market_PDA.user.js
// ==/UserScript==
/*
 * KS Black Market 0.5.1 (PDA) — disclosure
 * What it does : your travel advisor. It lists the best runs abroad for every item sold abroad, not only drugs (best
 *                trips, sell abroad, bring home) for the travel method and the number of item slots you pick, strictly
 *                ordered by the profit you can expect per hour of flying. For goods you bring home it also says WHEN to
 *                leave Torn to land right after a restock, and how likely it is that the stock is still there when you
 *                land. Black Market goods come with a profit range (q10 / q50 / q90); goods from an ordinary shop (which
 *                buys back at 75% of its price, a fixed price) come with a certain profit. Four buttons filter the
 *                lists: All, Drugs, Black Market, Shop items. A "Sort:" menu orders the lists: most profit per hour, safest
 *                landing, leaving soonest, or most per trip. Tap a row for the details, including the cash you need (and, when your cash is known, what is
 *                missing); there you can also star a row (it goes first) or hide it. Goods you bring home that you would buy
 *                in larger numbers than are listed near the price at home are shown apart, as "Thin market".
 *                Day plan — a chain of flights from a start time to an end time, with the chance the stock is there at each landing.
 *                Each item is planned once per country and direction. The start and the end (TCT) are set in Settings.
 *                It also shows the KS server's own track record: how often the stock was really there when we said it
 *                would be (a line under Best trips and the section "How accurate are we?" in Settings).
 *                The numbers (also the restock times) are calculated by the KS server from public price and stock data
 *                and sent to this script. For members of Politically Incorrect only. Measurement, not advice; there
 *                are no buy or travel buttons, and no sound or notification.
 * Requests     : only https://blackmarket.kingshadeprotocol.com — POST /login (your Torn key, once per sign-in) and
 *                POST /latest when you open the panel and then every 60 seconds, but only while the panel is open and
 *                the tab is visible. While the sidebar box is shown it also asks the KS Black Market server for new prices:
 *                at most once every 5 minutes, and it signs in again at most once every 10 minutes. The server asks Torn
 *                once per sign-in whose key it is (/v2/key/info). This script itself makes no request to torn.com or api.torn.com.
 * Reads        : from the Torn page you have open and are looking at, only while the tab is visible, nothing else and never
 *                a captcha: (1) your cash, the data-money number of the sidebar (kept in memory, never saved or sent);
 *                (2) on the Travel Agency page (page.php?sid=travel): the travel method that is picked, which methods can
 *                be picked, the flight times to the destination that is picked, the number of inventory slots and how many
 *                are in use. This is saved on your device (ksBm.v1.travel) and used for your travel method, your item
 *                slots (slots minus what is in use) and, when Torn's flight times differ from the table (an event), for
 *                the flight times. It is never sent anywhere. (3) The colours and the font of Torn's own page and sidebar, so
 *                that the panel looks like Torn and follows its light or dark mode (kept in memory only, never saved or sent).
 * Clicks       : none. It never clicks, submits or navigates. Besides what is listed under "Reads" and the place of its own
 *                box or row (Torn's sidebar, or Torn's bars on a phone), the only thing it looks for on the page is whether a
 *                captcha is VISIBLE; then its own button hides (and nothing is read) until the captcha is gone. It never
 *                touches a captcha.
 *                It runs in the top page only, never inside iframes. On PC it adds a small 'KS Black Market' box to Torn's
 *                left sidebar on your own screen. It never clicks or changes anything else on Torn's page. On Torn PDA it adds
 *                one 'Black Market' row under Torn's bars when the panel is minimized, on your own screen only.
 * Storage      : script manager storage, keys starting with "ksBm.v1." (your Torn key, travel method, item slots, list
 *                filter, selected tab, sort order, whether the sidebar box is folded, whether Torn's values or your own are used, the last reading of the
 *                Travel Agency page, your starred and hidden rows (at most 200 each), the start and the end of your Day plan, the sign-in (valid 10 minutes) and the
 *                latest prices, so the box works on every page). Your cash is kept in memory only. Nothing is stored in
 *                Torn's page or in localStorage.
 * Sharing      : your Torn key is sent to the KS Black Market server (a Cloudflare Worker) when you sign in. The server
 *                checks it with Torn, does not store it and does not log it. Nothing else is sent anywhere.
 * API key      : your own Torn key at access level Public is enough (no selections needed). It is used only for the
 *                faction membership check. If Torn rejects the key, or it does not belong to the faction, the saved
 *                key is removed and not tried again.
 *
 * CHANGELOG 0.5.1
 * FIXED        : For a trip that both sells abroad and brings goods home, 'needs $X more' now counts the goods you buy in Torn first; it
 *                showed only the cost of the goods you bring home.
 *
 * CHANGELOG 0.5.0
 * ADDED        : Day plan — a chain of flights from a start time to an end time, with the chance the stock is there at each landing.
 *                Each item is planned once per country and direction. Settings has the start and the end of the plan; they are saved on
 *                your device (ksBm.v1.planStart, ksBm.v1.planEnd). Nothing changes in what the script requests or shares.
 * KNOWN ISSUES : Flights more than about 11 hours ahead count only what is known now; the home leg is filled in as the forecast reaches it.
 *                Later flights use today's prices. The plan is a good chain, not always the best possible one.
 *
 * CHANGELOG 0.4.6
 * ADDED        : Shows the KS server's own track record: how often the stock was really there when we said it would be.
 *                Nothing changes in what the script requests, stores or shares.
 *
 * CHANGELOG 0.4.5
 * FIXED (Torn PDA): the Black Market row keeps a space between the destination and the amount.
 * FIXED        : Sell abroad no longer suggests items that Torn does not let you take abroad (suitcases, cars,
 *                parcels, presents, Halloween baskets).
 *
 * CHANGELOG 0.4.4
 * CHANGED (Torn PDA): minimized, KS Black Market now sits as one row under Torn's bars (Energy, Nerve, Happy, Life,
 *                Chain) instead of a floating button. PC is unchanged.
 * FIXED        : the sidebar box keeps its look on pages where Torn's sidebar is different (for example while
 *                travelling).
 *
 * CHANGELOG 0.4.3
 * CHANGED      : KS Black Market now looks like Torn and follows Torn's light or dark mode. On PC, when minimized it
 *                sits as a box in Torn's left sidebar with the 3 best trips. The box updates itself every 5 minutes.
 *
 * CHANGELOG 0.4.2
 * CHANGED      : ONE MAIN CHANGE: the KS server address is now blackmarket.kingshadeprotocol.com. Nothing else changed.
 *
 * CHANGELOG 0.4.1
 * CHANGED      : sorting is now a 'Sort:' menu with four choices: most profit per hour, safest landing,
 *                leaving soonest and most per trip. Reading the Travel Agency page is now verified on Torn PDA too.
 *
 * CHANGELOG 0.4.0
 * ADDED        : version number, sort by most profit or leaving soonest, cash check from Torn's sidebar, travel method and
 *                item slots read from the Travel Agency page, star and hide, thin market group.
 *                The script now reads two things from the page you have open (see "Reads"); what it requests from the server,
 *                and what is shared, is unchanged.
 *
 * CHANGELOG 0.3.1
 * ADDED        : items that rarely sell out now show a chance instead of 'stock timing unknown'.
 *                Nothing changes in what the script requests, stores or shares.
 *
 * CHANGELOG 0.3.0
 * ADDED        : restock timer — when to leave Torn to land right after a restock, and the chance the stock is still there.
 * CHANGED      : simpler panel with tabs, two-line rows sorted by expected profit per hour.
 *                Nothing changes in what the script requests or shares; it also saves which tab you picked (ksBm.v1.tab).
 *
 * CHANGELOG 0.2.0
 * ADDED        : every item sold abroad, not only drugs; filter buttons; cash needed.
 * CHANGED      : reads the server's new file format (schema 3) and still reads the old one (schema 2). Nothing changes in
 *                what the script requests, stores or shares, except that it also saves your list filter.
 *
 * CHANGELOG 0.1.4
 * CHANGED      : published on Kingshade Leader Tools with automatic updates.
 *
 * CHANGELOG 0.1.3
 * CHANGED      : the panel is written in plain words: clearer headings, one sentence per line and a short explanation
 *                under the lists. "Seats" is now "Item slots" (1 to 43, the most a traveller can carry; standard 26). A
 *                saved value above 43 is set to 43. The calculations are unchanged.
 *
 * CHANGELOG 0.1.2
 * CHANGED      : the BM button and the panel moved to the bottom left, so they never cover Torn's chat windows
 *                (bottom right).
 *
 * CHANGELOG 0.1.1
 * FIXED        : the script no longer starts inside Torn's iframes (@noframes). A hidden element with "captcha" in its
 *                class or id no longer hides the BM button; only a visible one does. When the browser puts the page
 *                in its back/forward cache, the panel closes and the timers stop but the script stays, so the BM
 *                button is still there when you go back (before, it was removed for good).
 * CHANGED      : nothing in what the script requests, stores or shares. The server now signs its upload to the
 *                worker; this script is not involved in that.
 *
 * CHANGELOG 0.1.0
 * ADDED        : first version. Panel with a BM button (own shadow DOM), settings for key, travel method and seats,
 *                export top 10, import top 10, round trip top 5, STALE after 10 minutes, readable server states.
 * KNOWN ISSUES : travel method and seats are chosen by you; the script does not read them from Torn. Rows without
 *                enough price history are shown as "no window" after the rows that have one.
 * VERIFICATION : CANDIDATE. Unit tests against numbers from the server's Python code, and a browser run in Chromium
 *                with a fake server. Not run against the real server, real Torn pages or Torn PDA.
 */
(function () {
'use strict';
var KSBM_VERSION = '0.5.1';
var KSBM_PLATFORM = 'PDA';

/* ================= KS Black Market — core (shared by PC and PDA) =================
 * Pure functions only: no DOM, no network, no storage, no clock (time is passed in).
 * The calculations are a port of ks_blackmarket/analysis.py and model.py (schema 2 and 3) and are tested against
 * numbers produced by the Python code from the same latest.json (userscript/test/fixtures).
 * Everything that comes from the server is untrusted: sanitizeEnvelope() runs before anything is shown.
 */
var KSBM_CORE = (function () {
  'use strict';

  var STALE_S = 600;                 // data older than this is STALE: no recommendations
  var SELL_FEE = 0.05;               // Item Market fee (same constant as the server)
  var GRID_PROBS = [];               // 0.05, 0.10, ... 0.95  (q05 ... q95)
  for (var g = 1; g <= 19; g++) GRID_PROBS.push(g / 20);
  var CUM_UNITS = 50;
  var MAX_SEATS = 43;                // highest possible item slots: 15 base + suitcase 3 + Excursion 10 + job special 5 + book 10
  var DEFAULT_SEATS = 26;
  var DEFAULT_METHOD = 'standard';
  var MAX_ROWS = 400;                // schema 2 (drugs only)
  var MAX_ROWS_V3 = 2000;            // schema 3 (every item sold abroad)
  var MAX_ITEMS_V3 = 2000;
  var SCHEMAS = [2, 3];
  var BM = 'BLACK_MARKET';
  var STD = 'STANDARD';
  var SHOP_TYPES = [BM, STD];
  var SELL_RULE = { BLACK_MARKET: 'current', STANDARD: '75pct' };
  var WINDOW_SOURCES = ['book', 'market_value'];
  // An item name from the server: text only, 1-60 characters, no markup. (The same rule as ks_blackmarket/output.py.)
  var NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 .'&(),\/-]{0,59}$/;
  var GROUP_RE = /^[A-Za-z][A-Za-z0-9 _&\/'-]{0,39}$/;
  // The filter buttons above the lists: the key is what is saved under ksBm.v1.group.
  var GROUPS = ['all', 'drugs', 'bm', 'shop'];
  var GROUP_LABEL = { all: 'All', drugs: 'Drugs', bm: 'Black Market', shop: 'Shop items' };
  var DEFAULT_GROUP = 'all';
  // The four tabs under the filter buttons: the key is what is saved under ksBm.v1.tab. (0.5.0: Day plan after Best trips)
  var TABS = ['trips', 'plan', 'export', 'import'];
  var TAB_LABEL = { trips: 'Best trips', plan: 'Day plan', export: 'Sell abroad', import: 'Bring home' };
  var DEFAULT_TAB = 'trips';
  // 0.5.0: the Day plan span. ksBm.v1.planStart = 'now' | 'HH:MM', ksBm.v1.planEnd = '24h' | 'HH:MM' (TCT = UTC); anything else is the default.
  var PLAN_START_DEFAULT = 'now';
  var PLAN_END_DEFAULT = '24h';
  var PLAN_HM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  var PLAN_MAX_S = 86400;            // a plan never spans more than 24 hours
  var PLAN_NOTHING = 'Nothing pays in this time span.';
  var PLAN_NOTE = 'Later flights use today\'s prices. Each item is planned once.';
  var LIST_MAX = 10;                 // every tab shows its ten best
  var UNKNOWN_MAX = 5;               // and at most five more whose chance is not known yet
  var RESTOCK_STATES = ['EMPTY', 'IN_STOCK', 'STEADY', 'UNKNOWN'];
  var RESTOCK_REASONS = ['few_events', 'late', 'no_events'];
  var GRID_N = 19;
  var LEAVE_NOW_S = 60;              // "LEAVE NOW" when the departure is at most this far away
  var LEAVE_SOON_S = 3600;           // "Leave in <m> min" within the hour, "Leave at <hh:mm> TCT" after that
  var SURE_P = 0.5;                  // below this chance (even with the best landing) the stock sells out first
  var HIDE_P = 0.20;                 // below this chance a run is no advice: it is not listed at all
  var BIN_S = 120;                   // the curve of a row has one value per 2 minutes
  var CURVE_LEN = 330;
  var LANDING_WINDOW_S = 360 * 60;   // the best landing is looked for in [now + F, now + F + 360 min]
  var SELLBACK_CAP = 100;            // a few units left by a sell-back still count as empty
  var STEADY_MIN_QTY = 26;           // a STEADY row has at least this many in stock (the server's CANDIDATE_SLOTS)
  var RATE_MAX = 1e9;
  // 0.4.0 (stage 5)
  // 0.4.1: the "Sort:" menu. The key is what is saved under ksBm.v1.sort; the labels are the texts of the four choices, in this order.
  var SORTS = ['profit', 'safe', 'soon', 'trip'];
  var SORT_LABEL = { profit: 'Most profit per hour', safe: 'Safest landing', soon: 'Leaving soonest', trip: 'Most per trip' };
  var SORT_HELP = { profit: 'Sorted by expected profit per hour of flying.', safe: 'The 10 most profitable runs, safest landing first.',
    soon: 'The 10 most profitable runs, soonest departure first.', trip: 'Sorted by expected profit per trip.' };
  var DEFAULT_SORT = 'profit';
  var THIN_MAX = 5;                  // the group "Thin market" shows at most this many rows (like the group of unknown chances)
  var KEYS_MAX = 200;                // starred and hidden rows: at most this many of each (the oldest one is dropped)
  var MODES = ['torn', 'manual'];    // item slots and travel method: read from Torn's Travel Agency page, or the user's own values
  var DEFAULT_MODE = 'torn';
  var TRAVEL_MAX_AGE_S = 7 * 86400;  // an older reading of the Travel Agency page is not used
  var TRAVEL_V = 1;
  var CAPACITY_MAX = 200;
  var FACTOR_MIN = 0.2;              // flight times read from Torn: the factor against the table must lie in this range, otherwise ignored
  var FACTOR_MAX = 1.2;
  var FACTOR_TOLERANCE_MIN = 1;      // a difference of at most this many minutes in the standard time is no event
  var MAX_MONEY = 1e15;

  var METHODS = ['standard', 'airstrip', 'wlt', 'business'];
  var METHOD_LABEL = { standard: 'Standard', airstrip: 'Airstrip', wlt: 'WLT', business: 'Business' };
  var DRUGS = ['Cannabis', 'Ecstasy', 'Ketamine', 'LSD', 'Opium', 'PCP', 'Shrooms', 'Speed', 'Vicodin', 'Xanax'];
  var COUNTRY_NAMES = {
    mex: 'Mexico', cay: 'Cayman Islands', can: 'Canada', haw: 'Hawaii', uni: 'United Kingdom', arg: 'Argentina',
    swi: 'Switzerland', jap: 'Japan', chi: 'China', uae: 'UAE', sou: 'South Africa'
  };
  var STATUSES = ['OK', 'COLLECTOR_STALE', 'KEY_STOPPED', 'STARTING'];
  var IM_STATUSES = ['OK', 'IM_STALE', 'UNKNOWN'];
  var STATUS_TEXT = {
    OK: 'OK',
    COLLECTOR_STALE: 'The server\'s price feed is delayed. No suggestions until it is back.',
    KEY_STOPPED: 'The server has paused price collection. No suggestions until it is back.',
    STARTING: 'The server is starting up. Suggestions appear within a few minutes.'
  };
  var HEADLINE = { OK: 'LIVE', STALE: 'OLD DATA', NO_DATA: 'NO DATA YET', COLLECTOR_STALE: 'PRICE FEED DELAYED',
    KEY_STOPPED: 'SERVER PAUSED', STARTING: 'STARTING UP' };
  var STALE_TEXT = 'Prices are more than 10 minutes old, so no suggestions are shown until fresh prices arrive.';
  var NO_DATA_TEXT = 'The server has not received any prices yet.';

  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function isNumOrNull(x) { return x === null || isNum(x); }
  function has(list, v) { return list.indexOf(v) >= 0; }
  function isPlainObject(o) { return typeof o === 'object' && o !== null && !Array.isArray(o); }

  /* ---------- Python-compatible rounding (round half to even) so results match analysis.py digit for digit ---------- */
  function pyRound(x) {
    var f = Math.floor(x);
    var d = x - f;
    if (d < 0.5) return f;
    if (d > 0.5) return f + 1;
    return f % 2 === 0 ? f : f + 1;
  }

  /* ---------- sanitising the server answer ---------- */

  function sanitizeWindow(w) {
    if (w === null) return { ok: true, value: null };
    if (!isPlainObject(w) || !Array.isArray(w.grid) || w.grid.length !== 19) return { ok: false };
    for (var i = 0; i < 19; i++) {
      if (!isNum(w.grid[i])) return { ok: false };
      if (i > 0 && w.grid[i] < w.grid[i - 1]) return { ok: false };
    }
    if (!isNum(w.q10) || !isNum(w.q50) || !isNum(w.q90) || !isNum(w.n) || w.n < 1) return { ok: false };
    if (w.q10 !== w.grid[1] || w.q50 !== w.grid[9] || w.q90 !== w.grid[17]) return { ok: false };
    return { ok: true, value: { q10: w.q10, q50: w.q50, q90: w.q90, n: w.n, grid: w.grid.slice() } };
  }

  function sanitizeDrug(d) {
    if (!isPlainObject(d)) return null;
    if (!has(IM_STATUSES, d.im_status)) return null;
    if (!isNumOrNull(d.im_lowest) || !isNumOrNull(d.sell_net_per_unit) || !isNumOrNull(d.im_age_s) || !isNumOrNull(d.market_price)) return null;
    if (!Array.isArray(d.buy_cost_cum) || d.buy_cost_cum.length !== CUM_UNITS) return null;
    for (var i = 0; i < CUM_UNITS; i++) if (!isNumOrNull(d.buy_cost_cum[i])) return null;
    // im_depth10 (server 0.4.2): units listed at most 10 % above the lowest price. A server before 0.4.2 does not send it: unknown (null).
    var depth = d.im_depth10 === undefined ? null : d.im_depth10;
    if (!(depth === null || (isInt(depth) && depth >= 0))) return null;
    return { im_status: d.im_status, im_lowest: d.im_lowest, sell_net_per_unit: d.sell_net_per_unit,
      im_age_s: d.im_age_s, market_price: d.market_price, buy_cost_cum: d.buy_cost_cum.slice(), im_depth10: depth };
  }

  /* The restock forecast of a row (server 0.4.0; STEADY since 0.4.1). A row without it, or with one that does not pass, is simply "Stock timing
   * unknown" - never a guess. Checked as strictly as ks_blackmarket/output.py checks it. Returns the clean copy or null. */
  function isInt(x) { return isNum(x) && Math.floor(x) === x; }
  function sanitizeGrid(g) {
    if (g === null) return { ok: true, value: null };
    if (!Array.isArray(g) || g.length !== GRID_N) return { ok: false };
    for (var i = 0; i < GRID_N; i++) {
      if (!isInt(g[i]) || g[i] < 0) return { ok: false };
      if (i > 0 && g[i] < g[i - 1]) return { ok: false };
    }
    return { ok: true, value: g.slice() };
  }
  function sanitizeRestock(rs, qty) {
    if (!isPlainObject(rs)) return null;
    if (!has(RESTOCK_STATES, rs.state)) return null;
    if (rs.reason !== null && !has(RESTOCK_REASONS, rs.reason)) return null;
    if ((rs.state === 'UNKNOWN') !== (rs.reason !== null)) return null;
    if (rs.since !== null && !(isInt(rs.since) && rs.since > 0)) return null;
    var a = sanitizeGrid(rs.a_grid), b = sanitizeGrid(rs.b_grid);
    if (!a.ok || !b.ok) return null;
    if (!isInt(rs.n_a) || rs.n_a < 0 || !isInt(rs.n_b) || rs.n_b < 0) return null;
    var curve = null;
    if (rs.curve !== null) {
      if (!Array.isArray(rs.curve) || rs.curve.length !== CURVE_LEN) return null;
      for (var ci = 0; ci < CURVE_LEN; ci++) if (!isInt(rs.curve[ci]) || rs.curve[ci] < 0 || rs.curve[ci] > 1000) return null;
      curve = rs.curve.slice();
    }
    if ((curve === null) !== (rs.state === 'UNKNOWN')) return null;           // EMPTY / IN_STOCK / STEADY have a curve, UNKNOWN has none
    var rate = null;
    if (rs.state === 'STEADY') {                                              // only STEADY has a rate, one decimal, and never a grid or a hit
      if (!isNum(rs.rate_per_h) || rs.rate_per_h < 0 || rs.rate_per_h > RATE_MAX || Math.abs(rs.rate_per_h * 10 - Math.round(rs.rate_per_h * 10)) > 1e-9) return null;
      if (a.value !== null || b.value !== null || rs.hit !== null) return null;
      rate = rs.rate_per_h;
    } else if (Object.prototype.hasOwnProperty.call(rs, 'rate_per_h')) return null;
    var hit = null;
    if (rs.hit !== null) {
      var h = rs.hit;
      if (!isPlainObject(h) || !isInt(h.n) || !isInt(h.within_120) || !isInt(h.within_300)) return null;
      if (!(h.n > 0 && h.within_120 >= 0 && h.within_120 <= h.within_300 && h.within_300 <= h.n)) return null;
      hit = { n: h.n, within_120: h.within_120, within_300: h.within_300 };
    }
    if (rs.state === 'EMPTY' || rs.state === 'IN_STOCK') {
      if (rs.since === null || a.value === null || b.value === null) return null;
      if (rs.state === 'EMPTY' && !(isNum(qty) && qty <= SELLBACK_CAP)) return null;      // what the row says must match
      if (rs.state === 'IN_STOCK' && !(isNum(qty) && qty > 0)) return null;
    }
    if (rs.state === 'STEADY' && !(isNum(qty) && qty >= STEADY_MIN_QTY)) return null;
    var out = { state: rs.state, since: rs.since, a_grid: a.value, b_grid: b.value, n_a: rs.n_a, n_b: rs.n_b, hit: hit, reason: rs.reason, curve: curve };
    if (rate !== null) out.rate_per_h = rate;
    return out;
  }

  /* The KS server's own track record (server 0.4.5, userscript 0.4.6): how often the stock was really there when the server said it would be. Whole numbers only.
   *   {v:1, facit_slots, since (epoch seconds of the first published advice, or null), windows: {"7": {<method>: W}, "30": {<method>: W}}}
   *   W = {advised: S, timed: S, in_stock: S, buckets: [S, S, S, S], no_facit}      S = {n, said, real}  (said / real in promille, null when n = 0)
   * Checked strictly; anything that does not pass is null and nothing about it is shown (fail-closed). A server before 0.4.5 sends none: null. */
  var TRACK_V = 1;
  var TRACK_WINDOW_KEYS = ['7', '30'];
  var TRACK_N_MAX = 10000000;
  var TRACK_MIN_CHECKS = 100;        // fewer checks than this in 7 days: the row says that we are still collecting
  function sameKeys(o, keys) {
    var have = Object.keys(o);
    if (have.length !== keys.length) return false;
    for (var i = 0; i < keys.length; i++) if (!Object.prototype.hasOwnProperty.call(o, keys[i])) return false;
    return true;
  }
  function sanitizeTrackStat(s) {
    if (!isPlainObject(s) || !sameKeys(s, ['n', 'said', 'real'])) return null;
    if (!isInt(s.n) || s.n < 0 || s.n > TRACK_N_MAX) return null;
    if (s.n === 0) return s.said === null && s.real === null ? { n: 0, said: null, real: null } : null;
    if (!isInt(s.said) || s.said < 0 || s.said > 1000 || !isInt(s.real) || s.real < 0 || s.real > 1000) return null;
    return { n: s.n, said: s.said, real: s.real };
  }
  function sanitizeTrackWindow(w) {
    if (!isPlainObject(w) || !sameKeys(w, ['advised', 'timed', 'in_stock', 'buckets', 'no_facit'])) return null;
    var out = { advised: sanitizeTrackStat(w.advised), timed: sanitizeTrackStat(w.timed), in_stock: sanitizeTrackStat(w.in_stock), buckets: [], no_facit: w.no_facit };
    if (out.advised === null || out.timed === null || out.in_stock === null) return null;
    if (!Array.isArray(w.buckets) || w.buckets.length !== 4) return null;
    for (var b = 0; b < 4; b++) {
      var sb = sanitizeTrackStat(w.buckets[b]);
      if (sb === null) return null;
      out.buckets.push(sb);
    }
    if (!isInt(w.no_facit) || w.no_facit < 0 || w.no_facit > TRACK_N_MAX) return null;
    return out;
  }
  function sanitizeTrackRecord(t) {
    if (!isPlainObject(t) || !sameKeys(t, ['v', 'facit_slots', 'since', 'windows'])) return null;
    if (t.v !== TRACK_V || !isInt(t.facit_slots) || t.facit_slots < 1 || t.facit_slots > MAX_SEATS) return null;
    if (t.since !== null && !(isInt(t.since) && t.since > 0)) return null;
    if (!isPlainObject(t.windows) || !sameKeys(t.windows, TRACK_WINDOW_KEYS)) return null;
    var windows = {};
    for (var i = 0; i < TRACK_WINDOW_KEYS.length; i++) {
      var key = TRACK_WINDOW_KEYS[i];
      var per = t.windows[key];
      if (!isPlainObject(per)) return null;
      var clean = {};
      var methods = Object.keys(per);
      for (var j = 0; j < methods.length; j++) {
        if (!has(METHODS, methods[j])) return null;                         // only known travel methods
        var w = sanitizeTrackWindow(per[methods[j]]);
        if (w === null) return null;
        clean[methods[j]] = w;
      }
      windows[key] = clean;
    }
    return { v: TRACK_V, facit_slots: t.facit_slots, since: t.since, windows: windows };
  }

  // ---- one row. schema 2: a drug, always Black Market (the old server knew nothing else). schema 3: any item.
  function sanitizeRow(r, schema) {
    if (!isPlainObject(r)) return null;
    var v3 = schema === 3;
    if (v3 ? !(typeof r.drug === 'string' && NAME_RE.test(r.drug)) : !has(DRUGS, r.drug)) return null;
    if (!COUNTRY_NAMES.hasOwnProperty(r.country)) return null;
    if (r.bm_status !== 'OK' && r.bm_status !== 'STALE') return null;
    if (!isNumOrNull(r.bm_price) || !isNumOrNull(r.bm_qty) || !isNumOrNull(r.bm_age_s)) return null;
    if (r.bm_status === 'OK' && !(isNum(r.bm_price) && r.bm_price > 0)) return null;
    var shop = BM, group = 'Drug', stock = r.bm_qty;
    if (v3) {
      if (!has(SHOP_TYPES, r.shop_type) || r.sell_rule !== SELL_RULE[r.shop_type]) return null;
      if (typeof r.group !== 'string' || !GROUP_RE.test(r.group)) return null;
      if (!isNumOrNull(r.stock) || r.stock !== r.bm_qty) return null;
      // A fixed-price shop is calculated with integers (floor of 75 %): a price with decimals is not a price we know.
      if (r.shop_type === STD && r.bm_status === 'OK' && Math.floor(r.bm_price) !== r.bm_price) return null;
      shop = r.shop_type;
      group = r.group;
      stock = r.stock;
    }
    var pm = {};
    if (!isPlainObject(r.per_method)) return null;
    for (var i = 0; i < METHODS.length; i++) {
      var m = METHODS[i];
      var v = r.per_method[m];
      if (v === undefined) continue;
      if (!isPlainObject(v) || !isNum(v.flight_min) || v.flight_min < 1 || v.flight_min > 2000) return null;
      var ew = sanitizeWindow(v.export_r === undefined ? null : v.export_r);
      var iw = sanitizeWindow(v.import_r === undefined ? null : v.import_r);
      if (!ew.ok || !iw.ok) return null;
      var source = null;
      if (v3) {
        source = v.im_window_source === undefined ? undefined : v.im_window_source;
        if (source !== null && !has(WINDOW_SOURCES, source)) return null;
        if ((source === null) !== (iw.value === null)) return null;
        if (shop === STD && ew.value !== null) return null;           // a fixed price has no export window
      } else if (iw.value !== null) {
        source = 'book';                                              // the old server only knew the order book
      }
      pm[m] = { flight_min: v.flight_min, export_r: ew.value, import_r: iw.value, im_window_source: source };
    }
    return { drug: r.drug, country: r.country, bm_status: r.bm_status, bm_price: r.bm_price, bm_qty: r.bm_qty,
      bm_age_s: r.bm_age_s, shop_type: shop, sell_rule: SELL_RULE[shop], stock: stock, group: group, per_method: pm,
      restock: v3 ? sanitizeRestock(r.restock, r.bm_qty) : null };
  }

  /* The /latest answer {ok, receivedAt, serverAge, data}. Returns {ok:true, env} or {ok:false, reason}.
   * A row that does not pass is dropped and counted; a structural problem rejects the whole answer (fail closed).
   * schema 2 (older server) and schema 3 are both read. */
  function sanitizeEnvelope(raw) {
    if (!isPlainObject(raw) || raw.ok !== true) return { ok: false, reason: 'not an ok answer' };
    if (!isNum(raw.receivedAt) || raw.receivedAt <= 0) return { ok: false, reason: 'receivedAt' };
    if (!isNum(raw.serverAge) || raw.serverAge < 0) return { ok: false, reason: 'serverAge' };
    var d = raw.data;
    if (!isPlainObject(d) || !has(SCHEMAS, d.schema)) return { ok: false, reason: 'schema' };
    var schema = d.schema;
    if (!has(STATUSES, d.status)) return { ok: false, reason: 'status' };
    if (!isNum(d.generated_at) || d.generated_at <= 0 || Math.floor(d.generated_at) !== d.generated_at) return { ok: false, reason: 'generated_at' };
    if (!isPlainObject(d.drugs) || !Array.isArray(d.rows)) return { ok: false, reason: 'drugs/rows' };
    // A map without a prototype: an item called "constructor" or "toString" must not find Object's own members.
    var drugs = Object.create(null);
    var names = [];
    if (schema === 2) {
      for (var i = 0; i < DRUGS.length; i++) if (d.drugs[DRUGS[i]] !== undefined) names.push(DRUGS[i]);
    } else {
      var keys = Object.keys(d.drugs);
      if (keys.length > MAX_ITEMS_V3) return { ok: false, reason: 'too many items' };
      for (var k = 0; k < keys.length; k++) {
        if (!NAME_RE.test(keys[k])) return { ok: false, reason: 'item name' };
        names.push(keys[k]);
      }
    }
    for (var n = 0; n < names.length; n++) {
      var sd = sanitizeDrug(d.drugs[names[n]]);
      if (sd === null) return { ok: false, reason: 'item ' + names[n] };
      drugs[names[n]] = sd;
    }
    var rows = [];
    var dropped = 0;
    var cap = schema === 3 ? MAX_ROWS_V3 : MAX_ROWS;
    var limit = Math.min(d.rows.length, cap);
    for (var j = 0; j < limit; j++) {
      var row = sanitizeRow(d.rows[j], schema);
      if (row === null || !drugs[row.drug]) dropped++;
      else rows.push(row);
    }
    dropped += d.rows.length - limit;
    // The track record (server 0.4.5): a server before that has none; one that does not pass the check gives none either - the rest is read as before.
    var track = d.track_record === undefined ? null : sanitizeTrackRecord(d.track_record);
    return { ok: true, env: { receivedAt: raw.receivedAt, serverAge: raw.serverAge,
      latest: { schema: schema, status: d.status, generated_at: d.generated_at, drugs: drugs, rows: rows, track_record: track }, dropped: dropped } };
  }

  /* ---------- age ---------- */

  // Seconds old at this moment: the age the server reported, plus the time the file waited on the server before it
  // arrived there (receivedAt - generated_at, never negative), plus the time since this answer was fetched here.
  function dataAgeS(env, elapsedS) {
    var wait = Math.max(0, env.receivedAt / 1000 - env.latest.generated_at);
    return env.serverAge + wait + Math.max(0, elapsedS || 0);
  }

  /* ---------- profit calculation (port of analysis.py) ---------- */

  function sellNetPerUnit(lowest) { return Math.max(1, lowest - 1) * (1.0 - SELL_FEE); }

  function pAboveGrid(grid, rStar) {
    if (rStar < grid[0]) return { p: 0.95, bound: 'ge' };
    var i = 0;
    for (var k = 0; k < grid.length; k++) if (grid[k] <= rStar) i = k;
    if (i === grid.length - 1) return { p: 0.05, bound: 'le' };
    var lo = grid[i], hi = grid[i + 1];
    var cdf = GRID_PROBS[i] + (GRID_PROBS[i + 1] - GRID_PROBS[i]) * (rStar - lo) / (hi - lo);
    return { p: 1 - cdf, bound: null };
  }
  function rStarExport(bm, cost, n) { return cost / (bm * n) - 1; }
  function rStarImport(bm, lowest) { return (bm / (1.0 - SELL_FEE) + 1) / lowest - 1; }

  // What the shop abroad pays for one item: BLACK_MARKET the current price, STANDARD floor(0,75 x its price).
  // 3 * price is exact in a double and so is the division by 4, so the floor is exactly Python's (3 * price) // 4.
  function shopSellUnit(price, shop) { return shop === STD ? Math.floor(3 * price / 4) : price; }

  function rowPasses(row, flt) {
    if (flt === 'drugs') return row.group === 'Drug';
    if (flt === 'bm') return row.shop_type === BM;
    if (flt === 'shop') return row.shop_type === STD;
    return true;                                                     // 'all' and anything unknown
  }

  /* ---------- starred and hidden rows: "<item>|<country code>" ---------- */
  var KEY_RE = /^[A-Za-z0-9][A-Za-z0-9 .'&(),\/-]{0,59}\|[a-z]{3}$/;
  function itemKey(drug, country) { return drug + '|' + country; }
  function validKey(k) { return typeof k === 'string' && KEY_RE.test(k) && COUNTRY_NAMES.hasOwnProperty(k.slice(k.lastIndexOf('|') + 1)); }
  // A saved list: only valid keys, each once (the last place wins), at most KEYS_MAX (the newest are kept).
  function cleanKeys(list) {
    if (!Array.isArray(list)) return [];
    var seen = Object.create(null), out = [];
    for (var i = list.length - 1; i >= 0; i--) {
      var k = list[i];
      if (validKey(k) && !seen[k]) { seen[k] = true; out.push(k); }
    }
    out.reverse();
    return out.length > KEYS_MAX ? out.slice(out.length - KEYS_MAX) : out;
  }
  function hasKey(list, k) { return list.indexOf(k) >= 0; }
  // Adds a key (it becomes the newest; at 200 the oldest one goes) or takes it away. Returns a new list.
  function addKey(list, k) {
    if (!validKey(k)) return cleanKeys(list);
    return cleanKeys(list.filter(function (x) { return x !== k; }).concat([k]));
  }
  function removeKey(list, k) { return cleanKeys(list.filter(function (x) { return x !== k; })); }
  function keySet(list) {
    var set = Object.create(null);
    if (Array.isArray(list)) for (var i = 0; i < list.length; i++) if (typeof list[i] === 'string') set[list[i]] = true;
    return set;
  }

  /* Items that Torn does not let you take out of Torn: suitcases, parcels, presents, Halloween baskets and cars (the announcement "Traveling 2.0 -
   * Phase 3", 2026-10-21, as written in the project drumorgan/valigia on GitHub, CLAUDE.md lines 287-292: "Can't be taken abroad: Cars, Halloween
   * Baskets, Parcels, Presents, Suitcases - some ARE shop-stocked (Hawaii sells Small Suitcases)"; a second-hand source, Torn's own text has not been read).
   * Only the Small Suitcase is tried in real life (member report 2026-11-13). Matched by NAME with word boundaries, no wider than the list: a name
   * ending in "Suitcase", the whole word Parcel, Present or "Halloween Basket" (a plural too). Cars: the server's data has no item type and no name of a
   * car is among the goods of the shops abroad (checked 2026-11-13 against the 202 names in testdata), so no car is matched by name here. */
  var BLOCKED_ABROAD = [/\bSuitcases?$/i, /\bParcels?\b/i, /\bPresents?\b/i, /\bHalloween Baskets?\b/i];
  function canTakeAbroad(name) {
    var s = String(name);
    for (var i = 0; i < BLOCKED_ABROAD.length; i++) if (BLOCKED_ABROAD[i].test(s)) return false;
    return true;
  }

  function exportEval(latest, row, method, n) {
    var d = latest.drugs[row.drug];
    if (!canTakeAbroad(row.drug)) return null;                                     // it may not be taken from Torn: never suggested for "Sell abroad"
    if (!d || row.bm_status !== 'OK' || d.im_status !== 'OK' || n < 1 || n > CUM_UNITS) return null;
    var cost = d.buy_cost_cum[n - 1];
    if (cost === null) return null;
    var pm = row.per_method[method];
    if (!pm) return null;
    var bm = row.bm_price;
    var sellUnit = shopSellUnit(bm, row.shop_type);
    var point = sellUnit * n - cost;
    if (row.shop_type === STD) {
      // A fixed price: the range is the point value and the chance is 1 if it pays, otherwise 0.
      return { kind: 'export', drug: row.drug, country: row.country, n: n, cost: cost, bm_price: bm, shop_type: row.shop_type,
        sell_unit: sellUnit, fixed: true, point: point, q: null, window_n: null, flight_min: pm.flight_min, basis: point,
        per_hour: point / (2 * pm.flight_min / 60.0), p_win: { p: point > 0 ? 1 : 0, bound: null }, cash_needed: cost };
    }
    var w = pm.export_r;
    var q = null;
    if (w) {
      q = {};
      ['q10', 'q50', 'q90'].forEach(function (k) { q[k] = pyRound(bm * (1 + w[k]) * n - cost); });
    }
    var basis = q ? q.q50 : point;
    return { kind: 'export', drug: row.drug, country: row.country, n: n, cost: cost, bm_price: bm, shop_type: row.shop_type,
      sell_unit: sellUnit, fixed: false, point: point, q: q, window_n: w ? w.n : null, flight_min: pm.flight_min,
      basis: basis, per_hour: basis / (2 * pm.flight_min / 60.0),
      p_win: w ? pAboveGrid(w.grid, rStarExport(bm, cost, n)) : null, cash_needed: cost };
  }

  function importEval(latest, row, method, n) {
    var d = latest.drugs[row.drug];
    if (!d || row.bm_status !== 'OK' || d.im_status !== 'OK' || n < 1) return null;
    var nEff = Math.min(n, row.bm_qty || 0);
    // Sold out now but with a restock forecast: the restock is assumed to be enough for your item slots (same as analysis.py).
    if (row.restock && row.restock.state === 'EMPTY') nEff = n;
    if (nEff <= 0) return null;
    if (d.sell_net_per_unit === null || d.im_lowest === null) return null;
    var bm = row.bm_price;
    var pm = row.per_method[method];
    if (!pm) return null;
    var point = pyRound(d.sell_net_per_unit * nEff) - bm * nEff;
    var w = pm.import_r;
    var q = null;
    if (w) {
      q = {};
      ['q10', 'q50', 'q90'].forEach(function (k) {
        q[k] = pyRound(sellNetPerUnit(d.im_lowest * (1 + w[k])) * nEff) - bm * nEff;
      });
    }
    var basis = q ? q.q50 : point;
    var depth = d.im_depth10 === undefined ? null : d.im_depth10;
    return { kind: 'import', drug: row.drug, country: row.country, n: n, n_eff: nEff, bm_price: bm, shop_type: row.shop_type,
      depth10: depth, thin: depth !== null && nEff > depth,
      stock: row.stock, window_source: pm.im_window_source, fixed: false, point: point, q: q, window_n: w ? w.n : null,
      flight_min: pm.flight_min, basis: basis, per_hour: basis / (2 * pm.flight_min / 60.0),
      p_win: w ? pAboveGrid(w.grid, rStarImport(bm, d.im_lowest)) : null, cash_needed: bm * nEff, restock: row.restock || null };
  }

  // Same order as analysis.evaluate_all: by profit per hour, best first (ties keep the order of the rows).
  // flt: all | drugs | bm | shop (the filter buttons).
  // hidden: a set of "<item>|<country>" the user hid (they are not evaluated at all, so the next best row takes their place).
  function evaluateAll(latest, method, n, flt, hidden) {
    var exp = [], imp = [];
    latest.rows.forEach(function (row) {
      if (!row.per_method[method] || !rowPasses(row, flt)) return;
      if (hidden && hidden[itemKey(row.drug, row.country)] === true) return;
      var e = exportEval(latest, row, method, n);
      if (e) exp.push(e);
      var i = importEval(latest, row, method, n);
      if (i) imp.push(i);
    });
    var byHour = function (a, b) { return b.per_hour - a.per_hour; };
    exp.sort(byHour);
    imp.sort(byHour);
    return { exp: exp, imp: imp };
  }

  /* ---------- the restock forecast: the chance that the stock is there when you land ----------
   * The server (renewal model, stage 4.1) sends a curve per row: 330 promille values, value i = the chance at generatedAt + (i + 1) x 120 s.
   * The panel only picks from it: the bin in [now + F, now + F + 360 min] with the highest value, the earliest on a tie. */

  // Returns {i, v} (v in promille) or null when no bin of the curve lies in the window (the data is too old). Whole seconds only.
  function chooseFromCurve(curve, generatedAt, nowS, F) {
    var off = Math.floor(nowS) - generatedAt;
    var lo = Math.ceil((F + off) / BIN_S) - 1;
    var hi = Math.floor((F + off + LANDING_WINDOW_S) / BIN_S) - 1;
    if (lo < 0) lo = 0;
    if (hi > curve.length - 1) hi = curve.length - 1;
    if (lo > hi) return null;
    var best = lo;
    for (var i = lo + 1; i <= hi; i++) if (curve[i] > curve[best]) best = i;
    return { i: best, v: curve[best] };
  }

  // What the restock forecast says about leaving NOW. F = flight time in seconds one way. Never a guess: known is false for UNKNOWN,
  // for a row without the field and when the curve is too old to reach the window.
  function stockAdvice(rs, nowS, F, generatedAt) {
    var none = { known: false, state: 'UNKNOWN', p: null, landing: null, depart: null, restock: rs || null, flight_s: F };
    if (!rs || rs.state === 'UNKNOWN' || !rs.curve) return none;
    var c = chooseFromCurve(rs.curve, generatedAt, nowS, F);
    if (c === null) return none;
    var landing = generatedAt + (c.i + 1) * BIN_S;
    return { known: true, state: rs.state, p: c.v / 1000, landing: landing, depart: landing - F, restock: rs, flight_s: F };
  }

  // The little label on a row. Recomputed every second from the same advice, so it counts down without a new fetch.
  //   LEAVE NOW (green) | Leave in <m> min (yellow, rounded up) | Leave at <hh:mm> TCT (yellow) | Sells out first (grey) |
  //   Stock timing unknown (grey)
  function timeMark(adv, nowS) {
    if (!adv || !adv.known) return { kind: 'unknown', tone: 'grey', text: 'Stock timing unknown' };
    if (adv.p < SURE_P) return { kind: 'sells', tone: 'grey', text: 'Sells out first' };
    var wait = adv.depart - nowS;
    if (wait <= LEAVE_NOW_S) return { kind: 'now', tone: 'green', text: 'LEAVE NOW' };
    if (wait <= LEAVE_SOON_S) return { kind: 'soon', tone: 'yellow', text: 'Leave in ' + Math.ceil(wait / 60) + ' min' };
    return { kind: 'later', tone: 'yellow', text: 'Leave at ' + fmtTct(adv.depart) + ' TCT' };
  }

  /* ---------- the lists: expected profit per hour, strictly in order ---------- */

  // chance = p_stock x p_win. An export needs no stock timing (p_stock = 1); a fixed shop price has p_win = 1 (or 0).
  // null = not known: no window, or no restock forecast.
  function chanceOf(e, adv) {
    var pw = e.p_win;
    if (!pw) return null;
    if (e.kind === 'export') return { p: pw.p };
    if (!adv || !adv.known) return null;
    return { p: adv.p * pw.p };
  }

  // Expected profit per hour of flying: profit (q50) x chance / (2 x flight hours). null while the chance is not known.
  function expectedPerHour(basis, chance, flightMin) {
    if (!chance) return null;
    return basis * chance.p / (2 * flightMin / 60.0);
  }

  // A round trip: both legs have to work, so the chances multiply. A leg that is missing counts as certain.
  function tripChance(t, advImport) {
    var p = 1;
    if (t.export) { var ce = chanceOf(t.export, null); if (ce === null) return null; p *= ce.p; }
    if (t.import) { var ci = chanceOf(t.import, advImport); if (ci === null) return null; p *= ci.p; }
    return { p: p };
  }

  function nameOfCountry(code) { return COUNTRY_NAMES.hasOwnProperty(code) ? COUNTRY_NAMES[code] : '?'; }

  // The cash a trip needs when it leaves (0.5.1). Only an export: the goods bought in Torn. Only an import: the goods bought abroad. Both: the goods are bought
  // in Torn first, sold abroad, and the import is paid abroad with what the sale gives, counted low (the profit q10, or the point value of a fixed price,
  // plus the cost). Not known (no q10 and no point value): both costs added, rather too much than too little.
  function tripCash(ex, im) {
    if (!ex) return im ? im.cash_needed : 0;
    if (!im) return ex.cash_needed;
    var low = null;
    if (ex.q && isNum(ex.q.q10)) low = ex.q.q10;
    else if (isNum(ex.point)) low = ex.point;
    if (low === null || !isNum(ex.cost)) return ex.cash_needed + im.cash_needed;
    var revenueLow = ex.cost + low;
    return ex.cash_needed + Math.max(0, im.cash_needed - Math.max(0, revenueLow));
  }

  // One list entry. kind: export | import | trip. starred: the set of "<item>|<country>" the user starred (a trip is starred when
  // one of its legs is).
  function legStarred(leg, starred) { return !!leg && !!starred && starred[itemKey(leg.drug, leg.country)] === true; }
  function entryOf(kind, e, t, adv, starred) {
    var isTrip = kind === 'trip';
    var flight = (isTrip ? t : e).flight_min;
    var basis = isTrip ? t.total : e.basis;
    var chance = isTrip ? tripChance(t, adv) : chanceOf(e, adv);
    var needsStock = kind === 'import' || (isTrip && !!t.import);                 // an export needs no stock timing
    var stockKnown = !needsStock || (!!adv && adv.known);
    return {
      needsStock: needsStock, stockKnown: stockKnown, hidden: needsStock && stockKnown && adv.p < HIDE_P,
      kind: kind, key: kind + '|' + (isTrip ? t.country : e.drug + '|' + e.country),
      name: isTrip ? nameOfCountry(t.country) : e.drug, country: isTrip ? t.country : e.country,
      e: e, t: t, basis: basis, flight_min: flight, advice: adv, chance: chance,
      perHour: expectedPerHour(basis, chance, flight),
      itemKey: isTrip ? null : itemKey(e.drug, e.country),
      starred: isTrip ? (legStarred(t.export, starred) || legStarred(t.import, starred)) : legStarred(e, starred),
      // thin market: you buy more than is listed near this price at home (an import, or the home leg of a trip)
      thin: isTrip ? !!(t.import && t.import.thin) : (kind === 'import' && e.thin === true),
      depth: isTrip ? (t.import ? t.import.depth10 : null) : (kind === 'import' ? e.depth10 : null),
      cashNeeded: isTrip ? tripCash(t.export, t.import) : e.cash_needed
    };
  }

  function tieBreak(a, b) {
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    return a.country < b.country ? -1 : (a.country > b.country ? 1 : 0);
  }
  function byPerHour(a, b) { return b.perHour !== a.perHour ? b.perHour - a.perHour : tieBreak(a, b); }
  function byBasis(a, b) { return b.basis !== a.basis ? b.basis - a.basis : tieBreak(a, b); }
  // Minutes until you must leave Torn, as the row shows them: a row without a time label (an export, a chance of stock that is not known,
  // "Sells out first") and a row that says LEAVE NOW leave now = 0.
  function waitMin(x, nowS) {
    if (!(x.needsStock && x.stockKnown)) return 0;
    var m = timeMark(x.advice, nowS);
    return m.kind === 'soon' || m.kind === 'later' ? Math.ceil((x.advice.depart - nowS) / 60) : 0;
  }
  // Starred rows first (all of them, even outside the limit), each in the order of the list; then the best of the others, as many as are
  // left of the limit (more stars than the limit: none). The others are PICKED with selectCmp and then put in the order of orderCmp.
  function pick(list, selectCmp, orderCmp, max) {
    var st = list.filter(function (x) { return x.starred; }).sort(orderCmp);
    var rest = list.filter(function (x) { return !x.starred; }).sort(selectCmp).slice(0, Math.max(0, max - st.length)).sort(orderCmp);
    return st.concat(rest);
  }
  // Expected profit per trip: the profit (q50) times the chance. null while the chance is not known.
  function perTrip(x) { return x.chance ? x.basis * x.chance.p : null; }
  // Only runs that would pay (profit per trip above zero) are listed - a list of losses is no advice.
  // ranked: entries whose chance is known. sort 'profit': strictly by expected profit per hour, the ten best. sort 'safe' and 'soon': the same
  //   ten best (the ten most profitable per hour), but the one with the highest chance (unrounded; equal: the most per hour) / the one that leaves
  //   soonest first (equal: the most per hour). sort 'trip': the ten with the highest expected profit per trip (equal: the most per hour).
  // unknown: entries whose chance is not known yet (no window, or no restock forecast) that would pay, by profit per trip.
  // thin: imports (and the home leg of trips) where you buy more than is listed near the price at home, by profit per trip.
  // o: { sort, nowS }
  function split(entries, o) {
    var sort = o && has(SORTS, o.sort) ? o.sort : DEFAULT_SORT;
    var soon = sort === 'soon';
    var nowS = o && isNum(o.nowS) ? o.nowS : 0;
    var thin = entries.filter(function (x) { return x.thin; });
    var rest = entries.filter(function (x) { return !x.thin; });
    var paying = function (x) { return x.basis > 0; };
    var rankedAll = rest.filter(function (x) { return paying(x) && x.perHour !== null; });
    if (soon) rankedAll.forEach(function (x) { x.waitMin = waitMin(x, nowS); });
    var bySoon = function (a, b) { return a.waitMin !== b.waitMin ? a.waitMin - b.waitMin : byPerHour(a, b); };
    var bySafe = function (a, b) { return a.chance.p !== b.chance.p ? b.chance.p - a.chance.p : byPerHour(a, b); };
    var byTrip = function (a, b) { var x = perTrip(a), y = perTrip(b); return x !== y ? y - x : byPerHour(a, b); };
    var order = sort === 'soon' ? bySoon : (sort === 'safe' ? bySafe : (sort === 'trip' ? byTrip : byPerHour));
    return {
      ranked: pick(rankedAll, sort === 'trip' ? byTrip : byPerHour, order, LIST_MAX),
      unknown: pick(rest.filter(function (x) { return paying(x) && x.perHour === null; }), byBasis, byBasis, UNKNOWN_MAX),
      thin: pick(thin.filter(paying), byBasis, byBasis, THIN_MAX)
    };
  }

  // The three lists of the panel for a latest.json, a method, a number of item slots and a filter. nowS = server time now.
  // prefs (optional): { sort: 'profit' | 'safe' | 'soon' | 'trip', starred: [keys], hidden: [keys] }
  function advise(latest, method, n, flt, nowS, prefs) {
    var sort = prefs && has(SORTS, prefs.sort) ? prefs.sort : DEFAULT_SORT;
    var starred = keySet(prefs && prefs.starred);
    var hidden = keySet(prefs && prefs.hidden);
    var all = evaluateAll(latest, method, n, flt, hidden);
    var advOf = function (i) { return stockAdvice(i.restock, nowS, i.flight_min * 60, latest.generated_at); };
    var impEntries = all.imp.map(function (i) { return entryOf('import', i, null, advOf(i), starred); });
    var expEntries = all.exp.map(function (e) { return entryOf('export', e, null, null, starred); });
    var trips = roundTrips(all.exp, all.imp).map(function (t) { return entryOf('trip', null, t, t.import ? advOf(t.import) : null, starred); });
    var shown = function (x) { return !x.hidden; };                                // chance below 0.20: no advice
    var o = { sort: sort, nowS: nowS };
    return { trips: split(trips.filter(shown), o), export: split(expEntries, o), import: split(impEntries.filter(shown), o) };
  }

  /* ---------- what a row says (pure text, tested against the Python numbers) ---------- */

  var FIXED_PROFIT = 'Fixed shop price, so this profit is certain if you buy at these prices.';
  var FIXED_LOSS = 'Fixed shop price, so this trip loses money at these prices.';
  var NO_RANGE_EXPORT = 'Not enough price history yet, so no range or chance.';
  var NO_RANGE_IMPORT = 'No price range yet (price history too short)';
  var UNKNOWN_GROUP_TITLE = 'Not enough history yet';
  var EMPTY_TEXT = 'Nothing pays right now.';
  // The line under the lists: what the chosen sort does, and always "Tap a row for details." last.
  var TAP_HINT = 'Tap a row for details.';
  function legendFor(sort) { return SORT_HELP[validSort(sort)] + ' ' + TAP_HINT; }

  // The two lines of a compact row. group: 'ranked' (the big number is expected profit per hour), 'unknown' (the chance is not known
  // yet; the big number is the profit per trip, which is what that group is sorted by) or 'thin' (you buy more than is listed near the
  // price at home; the big number is the profit per trip). cash: what you have, from Torn's sidebar, or null when it is not known.
  // sort: the big number of a ranked row follows it: "/h" for per hour, safest landing and leaving soonest, "/trip" (expected profit per trip) for
  // "Most per trip".
  function rowView(en, nowS, group, cash, sort) {
    var left = en.kind === 'trip' ? en.name : en.name + (en.kind === 'export' ? ' → ' : ' ← ') + countryName(en.country);
    var big = group === 'ranked' ? (sort === 'trip' ? fmtSignedCompact(perTrip(en)) + '/trip' : fmtPerHour(en.perHour)) : fmtSignedCompact(en.basis) + '/trip';
    var mark = en.needsStock && en.stockKnown ? timeMark(en.advice, nowS) : null;       // only when the chance of stock is known
    var parts = [];
    if (mark) parts.push(mark.text);
    if (group === 'ranked') {
      parts.push(fmtSignedCompact(en.basis) + ' per trip');
      parts.push(fmtChance(en.chance) + ' chance');
    } else if (group === 'thin') {
      parts.push('only ' + en.depth + ' listed near this price at home');
    } else {
      parts.push(en.stockKnown ? 'price history too short' : 'stock timing unknown');
    }
    if (isNum(cash) && isNum(en.cashNeeded) && en.cashNeeded > cash) parts.push('needs ' + fmtCompact(en.cashNeeded - cash) + ' more');
    return { left: left, big: big, mark: mark, line2: parts.join(' · '), positive: group === 'ranked' ? en.perHour >= 0 : en.basis >= 0,
      starred: !!en.starred };
  }

  /* ---------- the box in Torn's left sidebar (PC, 0.4.3) ----------
   * Three lines at most: the three best trips of "Best trips" with "Most profit per hour" and the filter "All" (starred first, like the panel),
   * whatever the panel itself is set to. Fail-closed: without a key, while fetching, when the server cannot be reached and when the prices are
   * old it says so in one line and never shows numbers. o: { hasKey, fetching, failure (the code of the last failed fetch or null), view }
   * where view is buildView(...) made with sort 'profit' and group 'all'. Returns { status: text or null, rows: [{ name, now, amount, title }] }.
   * name: the destination in a short form that fits Torn's narrow sidebar (the full name is in the title); now: true when the row says
   * LEAVE NOW (drawn as a small green mark before the amount); amount: expected profit per hour with three digits ("+$100k/h", "+$39.6k/h",
   * "+$1.25M/h"); title: the full destination and the second line of the row. */
  var SIDE_SHORT = { 'South Africa': 'S. Africa', 'United Kingdom': 'UK', 'Cayman Islands': 'Cayman', 'Switzerland': 'Switz.' };
  function sideName(full) { return SIDE_SHORT.hasOwnProperty(full) ? SIDE_SHORT[full] : full; }
  // Three digits: "$734", "$39.6k", "$100k", "$1.25M". The largest unit in which the rounded number stays under 1000.
  function fmtCompact3(x) {
    var a = Math.abs(x);
    if (a < 1000) return '$' + Math.round(a);
    var units = [[1e3, 'k'], [1e6, 'M'], [1e9, 'B']];
    var i = 0;
    while (i + 1 < units.length && a >= units[i + 1][0]) i++;
    var digits = function (u) { var v = a / u; return v >= 100 ? Math.round(v) : parseFloat(v.toPrecision(3)); };
    if (digits(units[i][0]) >= 1000 && i + 1 < units.length) i++;
    var v = a / units[i][0];
    return '$' + (v >= 100 ? String(Math.round(v)) : v.toPrecision(3)) + units[i][1];
  }
  function fmtPerHour3(x) { return (x < 0 ? '-' : '+') + fmtCompact3(x) + '/h'; }
  var SIDE_ROWS = 3;
  var SIDE_SIGN_IN = 'Sign in', SIDE_CHECKING = 'CHECKING', SIDE_OFFLINE = 'OFFLINE', SIDE_STALE = 'STALE';
  var OFFLINE_CODES = ['SERVER', 'RETRY', 'AUTH', 'BAD_DATA', 'BLOCKED'];
  function sideBox(o) {
    var none = function (s) { return { status: s, rows: [] }; };
    var v = o && o.view;
    if (!o || !o.hasKey || !v) return none(SIDE_SIGN_IN);
    if (v.state === 'STALE') return none(o.fetching ? SIDE_CHECKING : SIDE_STALE);
    if (v.state === 'NO_DATA') return none(o.fetching ? SIDE_CHECKING : (has(OFFLINE_CODES, o.failure) ? SIDE_OFFLINE : v.headline));
    if (v.state !== 'OK') return none(v.headline);
    var ranked = v.lists.trips.ranked.slice(0, SIDE_ROWS);
    if (!ranked.length) return none(EMPTY_TEXT);
    return { status: null, rows: ranked.map(function (en) {
      var rv = rowView(en, v.nowS, 'ranked', v.cash, 'profit');
      return { name: sideName(rv.left), now: !!(rv.mark && rv.mark.kind === 'now'), amount: fmtPerHour3(en.perHour), title: rv.left + ' · ' + rv.line2 };
    }) };
  }

  /* ---------- the latest answer, kept in the script manager (ksBm.v1.latestCache) so that the box can be drawn at once on the next page ----------
   * {v:1, fetchedAt (ms, local clock), generatedAt (seconds, the server's file), schema, body (the answer of /latest as it came)}.
   * readCache gives { env, fetchedAt } or null for anything that is not exactly that and readable now. */
  var CACHE_V = 1;
  var CACHE_FUTURE_MS = 60000;
  function makeCache(raw, env, fetchedAtMs) {
    return { v: CACHE_V, fetchedAt: fetchedAtMs, generatedAt: env.latest.generated_at, schema: env.latest.schema, body: raw };
  }
  function readCache(c, nowMs) {
    if (!isPlainObject(c) || c.v !== CACHE_V || !isNum(c.fetchedAt) || !isNum(c.generatedAt) || !has(SCHEMAS, c.schema)) return null;
    if (c.fetchedAt > nowMs + CACHE_FUTURE_MS || c.fetchedAt <= 0) return null;       // from the future: the clock was moved
    var s = sanitizeEnvelope(c.body);
    if (!s.ok || s.env.latest.generated_at !== c.generatedAt || s.env.latest.schema !== c.schema) return null;
    return { env: s.env, fetchedAt: c.fetchedAt };
  }

  // "Cash needed: $1.2M" and, when Torn's sidebar gave the cash, "(you have $3.4M)".
  function cashLine(needed, cash) {
    return 'Cash needed: ' + fmtCompact(needed) + (isNum(cash) ? ' (you have ' + fmtCompact(cash) + ')' : '');
  }

  function exportLines(L, e, cash) {
    var c = countryName(e.country);
    var shop = e.shop_type === STD;
    L.push('Buy ' + e.n + ' in Torn at ' + fmtMoney(e.cost / e.n) + ' each · ' + (shop
      ? 'the ' + c + ' shop pays ' + fmtMoney(e.sell_unit) + ' each (75% of its price)'
      : 'sell at ' + fmtMoney(e.bm_price) + ' each in ' + c));
    L.push(e.fixed ? (e.point > 0 ? FIXED_PROFIT : FIXED_LOSS)
      : (e.q ? 'Usually ' + fmtSigned(e.q.q10) + ' to ' + fmtSigned(e.q.q90) + ' · chance of profit: ' + fmtChance({ p: e.p_win.p }) : NO_RANGE_EXPORT));
    L.push(cashLine(e.cash_needed, cash));
  }

  function importLines(L, i, adv, cash) {
    var rs = i.restock;
    L.push('Buy ' + i.n_eff + ' in ' + countryName(i.country) + ' at ' + fmtMoney(i.bm_price) + ' each · sell on the Item Market at home'
      + (i.n_eff < i.n ? ' (only ' + i.n_eff + ' in stock)' : ''));
    L.push(i.q ? 'Usually ' + fmtSigned(i.q.q10) + ' to ' + fmtSigned(i.q.q90) + ' per trip' : NO_RANGE_IMPORT);
    if (rs && rs.state === 'EMPTY' && adv && adv.known) {
      L.push('Restock expected ' + fmtTct(rs.since + rs.a_grid[9]) + ' TCT (usually ' + fmtTct(rs.since + rs.a_grid[1]) + '–' + fmtTct(rs.since + rs.a_grid[17]) + ')');
      L.push('Leave at ' + fmtTct(adv.depart) + ' TCT to land at ' + fmtTct(adv.landing) + ' TCT');
    } else if (rs && rs.state === 'IN_STOCK') {
      L.push('In stock now: ' + i.stock + ' · usually lasts ' + fmtHM(Math.floor(rs.b_grid[9] / 60)) + ' after a restock');
    } else if (rs && rs.state === 'STEADY') {
      L.push('Plenty in stock: ' + i.stock + ' · sells about ' + fmtSellRate(rs.rate_per_h));
    }
    if (rs && rs.hit) L.push('Restock forecast hit: ' + rs.hit.within_300 + ' of the last ' + rs.hit.n + ' within 5 min');
    L.push('Chance the stock is there when you land: ' + (adv && adv.known ? fmtChance({ p: adv.p }) : 'unknown'));
    if (i.thin) L.push('Thin market: you buy ' + i.n_eff + ' but only ' + i.depth10 + ' are listed within 10% of the lowest price at home.');
    L.push(cashLine(i.cash_needed, cash));
  }

  // The lines that fold out under a row, one sentence each. Every row ends with the flight time.
  function detailLines(en, nowS, cash) {
    var L = [];
    if (en.kind === 'export') exportLines(L, en.e, cash);
    else if (en.kind === 'import') importLines(L, en.e, en.advice, cash);
    else {
      var t = en.t;
      L.push((t.export ? 'Out: ' + t.export.drug + ' (' + fmtSigned(t.export.basis) + ')' : 'Out: nothing') + ' · '
        + (t.import ? 'Home: ' + t.import.drug + ' (' + fmtSigned(t.import.basis) + ')' : 'Home: nothing'));
      if (t.import) importLines(L, t.import, en.advice, cash);
      else if (t.export) exportLines(L, t.export, cash);
    }
    L.push('Flight ' + fmtHM(en.flight_min) + ' each way');
    return L;
  }

  // Port of analysis.round_trips: best positive export + best positive import per country.
  function roundTrips(exp, imp) {
    var best = {};
    var order = [];
    exp.forEach(function (e) {
      if (e.basis > 0 && (!best[e.country] || e.basis > best[e.country][0].basis)) {
        if (!best[e.country]) { best[e.country] = [null, null]; order.push(e.country); }
        best[e.country][0] = e;
      }
    });
    imp.forEach(function (i) {
      if (i.basis > 0) {
        if (!best[i.country]) { best[i.country] = [null, null]; order.push(i.country); }
        var b = best[i.country];
        if (b[1] === null || i.basis > b[1].basis) b[1] = i;
      }
    });
    var out = order.map(function (country) {
      var e = best[country][0], i = best[country][1];
      var total = (e ? e.basis : 0) + (i ? i.basis : 0);
      var fm = (e || i).flight_min;
      return { country: country, export: e, import: i, total: total, flight_min: fm, per_hour: total / (2 * fm / 60.0),
        cash_needed: (e ? e.cash_needed : 0) + (i ? i.cash_needed : 0) };
    });
    out.sort(function (a, b) { return b.per_hour - a.per_hour; });
    return out;
  }

  /* ---------- the day plan (0.5.0) ----------
   * A chain of flights (Torn -> country -> Torn, again and again) from a start time to an end time. Everything is on the server's clock in
   * seconds; the time is passed in. Pure functions, no DOM, no clock.
   * Each item is planned once per country and direction: an export has the key "x|<item>|<country>", an import "i|<item>|<country>", and a key
   * is used at most once in a plan (your own purchase empties the stock abroad, and buying again in Torn raises the price). */

  var PLAN_MAX_RUNS = 200;           // the chain is worked out again at most this many times (a guard: a plan is never left half checked)
  var planLimitLogged = false;
  function logPlanLimit() {
    if (planLimitLogged) return;
    planLimitLogged = true;
    var cn = typeof console !== 'undefined' ? console : null;
    try { if (cn && cn.warn) cn.warn('[KSBM] dayplan iteration limit'); } catch (e) { /* nothing to log with */ }
  }
  function planKey(dir, drug, country) { return dir + '|' + itemKey(drug, country); }

  function validPlanStart(v) { return v === 'now' || (typeof v === 'string' && PLAN_HM_RE.test(v)) ? v : PLAN_START_DEFAULT; }
  function validPlanEnd(v) { return v === '24h' || (typeof v === 'string' && PLAN_HM_RE.test(v)) ? v : PLAN_END_DEFAULT; }
  function hmToS(hm) { return parseInt(hm.slice(0, 2), 10) * 3600 + parseInt(hm.slice(3, 5), 10) * 60; }

  // The span of the plan. Times are compared on the whole minute. start: 'now', or the clock (TCT = UTC) saying HH:MM: this minute counts as now
  // (10:30:20 and a start of 10:30 begins now), an earlier minute of the day is tomorrow. end: 24 hours after the start, or the first HH:MM after
  // the minute of the start (the same minute as the start: 24 hours). Never longer than 24 hours.
  function planWindow(nowS, start, end) {
    var now = Math.floor(nowS);
    var nowMin = Math.floor(now / 60) * 60;
    var st = validPlanStart(start), en = validPlanEnd(end);
    var S = now;
    if (st !== 'now') {
      S = Math.floor(now / 86400) * 86400 + hmToS(st);
      if (S < nowMin) S += 86400;
    }
    S = Math.max(now, S);
    var E = S + PLAN_MAX_S;
    if (en !== '24h') {
      E = Math.floor(S / 86400) * 86400 + hmToS(en);
      if (E <= Math.floor(S / 60) * 60) E += 86400;
    }
    return { S: S, E: E };
  }

  // The first value of the curve at or after the landing time L (seconds): i(L) = ceil((L - generatedAt) / 120) - 1. The curve reaches L when 0 <= i <= 329.
  function curveIndexAt(L, generatedAt) { return Math.ceil((L - generatedAt) / BIN_S) - 1; }

  // o: { start, end, hidden: [keys] }. latest: with the flight times already scaled (scaleFlights). Returns
  //   { S, E, flights: [{country, depart, landing, home, minutes, export, import, pStock, importReachFrom, value, cashNeeded}], total, count, flightMin, limited }
  //
  // What one flight to a country is worth when it lands at L: the best export that is still free (it does not depend on L) plus the best free
  // import (it counts only when the curve reaches L and the chance of stock is at least HIDE_P). A home leg that cannot be counted yet counts 0 and
  // says from when the chance is known. The value of every country at every step is kept; when a key is used it is worked out again only for the
  // country and the steps that had picked it.
  // The chain is found backwards over the steps of 120 s (wait, or go to a country that is home in time). If the chain uses a key twice, the flights
  // before the first such flight are kept, their keys are taken out, and the rest is found again from the moment of the last kept flight.
  function dayPlan(latest, method, n, flt, nowS, o) {
    var win = planWindow(nowS, o && o.start, o && o.end);
    var S = win.S, E = win.E;
    var g = latest.generated_at;
    var all = evaluateAll(latest, method, n, flt, keySet(o && o.hidden));
    var byC = Object.create(null), codes = [];
    var slot = function (code, min) {
      if (!byC[code]) { byC[code] = { code: code, min: min, exps: [], imps: [], expPick: null, expValue: 0, nFree: 0, impIdx: [], impVal: [], pStk: [], reach: [], val: [] }; codes.push(code); }
      return byC[code];
    };
    all.exp.forEach(function (e) {
      if (!(e.basis > 0) || !e.p_win) return;
      slot(e.country, e.flight_min).exps.push({ e: e, v: e.basis * e.p_win.p, key: planKey('x', e.drug, e.country) });
    });
    all.imp.forEach(function (i) {
      var rs = i.restock;
      if (!(i.basis > 0) || i.thin || !i.p_win || !rs || !rs.curve || !(rs.state === 'EMPTY' || rs.state === 'IN_STOCK' || rs.state === 'STEADY')) return;
      slot(i.country, i.flight_min).imps.push({ i: i, key: planKey('i', i.drug, i.country), curve: rs.curve, bp: i.basis * i.p_win.p });
    });
    var cs = codes.map(function (code) { return byC[code]; });
    cs.forEach(function (c) {
      c.exps.sort(function (a, b) { return a.v !== b.v ? b.v - a.v : (a.e.drug < b.e.drug ? -1 : (a.e.drug > b.e.drug ? 1 : 0)); });
      c.imps.sort(function (a, b) { return a.i.drug < b.i.drug ? -1 : (a.i.drug > b.i.drug ? 1 : 0); });
      c.nFree = c.imps.length;
    });
    cs.sort(function (a, b) { return a.min !== b.min ? a.min - b.min : (a.code < b.code ? -1 : (a.code > b.code ? 1 : 0)); });
    var K = Math.floor((E - S) / BIN_S);                        // the last step at which something can still be at home
    var blocked = Object.create(null);

    var pickExport = function (c) {
      c.expPick = null;
      c.expValue = 0;
      for (var j = 0; j < c.exps.length; j++) if (!c.exps[j].used) { c.expPick = c.exps[j]; c.expValue = c.exps[j].v; break; }
    };
    var setVal = function (c, k) { c.val[k] = Math.round(c.expValue + (c.impIdx[k] >= 0 ? c.impVal[k] : 0)); };
    var calcStep = function (c, k) {
      var L = S + k * BIN_S + c.min * 60;
      var idx = curveIndexAt(L, g);
      var bi = -1, bv = 0, ps = null, reach = null;
      if (idx > CURVE_LEN - 1) {
        if (c.nFree > 0) reach = Math.ceil((L - CURVE_LEN * BIN_S) / 60) * 60;
      } else if (idx >= 0) {
        for (var j = 0; j < c.imps.length; j++) {
          var im = c.imps[j];
          if (im.used) continue;
          var p = im.curve[idx] / 1000;
          if (p < HIDE_P) continue;
          var val = im.bp * p;
          if (val > bv) { bi = j; bv = val; ps = p; }
        }
      }
      c.impIdx[k] = bi;
      c.impVal[k] = bv;
      c.pStk[k] = ps;
      c.reach[k] = reach;
      setVal(c, k);
    };
    var block = function (key) {
      if (blocked[key]) return;
      blocked[key] = true;
      var c = byC[key.slice(key.lastIndexOf('|') + 1)];
      if (!c) return;
      var kmax = K - c.min, k, q;
      var list = key.charAt(0) === 'x' ? c.exps : c.imps;
      for (q = 0; q < list.length; q++) if (list[q].key === key) list[q].used = true;      // the flag the loops look at
      if (key.charAt(0) === 'x') {
        if (c.expPick && c.expPick.key === key) { pickExport(c); for (k = 0; k <= kmax; k++) setVal(c, k); }
      } else {
        c.nFree--;
        for (k = 0; k <= kmax; k++) {
          if ((c.impIdx[k] >= 0 && c.imps[c.impIdx[k]].key === key) || (c.nFree === 0 && c.reach[k] !== null)) calcStep(c, k);
        }
      }
    };
    cs.forEach(function (c) { pickExport(c); for (var k = 0; k <= K - c.min; k++) calcStep(c, k); });

    var best = [], choice = [];
    for (var kk = K + 1; kk >= 0; kk--) { best[kk] = 0; choice[kk] = -1; }
    var dp = function (k0) {
      for (var k = K; k >= k0; k--) {
        var waitV = best[k + 1], goV = -1, goC = -1;
        for (var ci = 0; ci < cs.length; ci++) {
          var c = cs[ci];
          if (k + c.min > K) continue;                          // home at k + minutes (2 x flight = minutes x 120 s): not after the end
          var v = c.val[k];
          if (v <= 0) continue;
          var tot = v + best[k + c.min];
          if (tot > goV) { goV = tot; goC = ci; }
        }
        if (goC >= 0 && goV >= waitV) { best[k] = goV; choice[k] = goC; } else { best[k] = waitV; choice[k] = -1; }
      }
    };
    var build = function (k0) {
      var out = [], k = k0;
      while (k <= K) {
        if (choice[k] < 0) { k++; continue; }
        var c = cs[choice[k]];
        var depart = S + k * BIN_S, landing = depart + c.min * 60;
        var im = c.impIdx[k] >= 0 ? c.imps[c.impIdx[k]].i : null;
        var ex = c.expValue > 0 ? c.expPick.e : null;
        out.push({ country: c.code, depart: depart, landing: landing, home: depart + c.min * 120, minutes: c.min,
          export: ex, import: im, pStock: c.pStk[k], importReachFrom: c.reach[k], value: c.val[k],
          cashNeeded: tripCash(ex, im) });
        k += c.min;
      }
      return out;
    };

    var prefix = [], k0 = 0, runs = 0, flights = null, limited = false;
    for (;;) {
      dp(k0);
      runs++;
      var rest = build(k0);
      var seen = Object.create(null), bad = -1;
      for (var j = 0; j < rest.length && bad < 0; j++) {
        var kx = rest[j].export ? planKey('x', rest[j].export.drug, rest[j].export.country) : null;
        var ki = rest[j].import ? planKey('i', rest[j].import.drug, rest[j].import.country) : null;
        if ((kx && (seen[kx] || blocked[kx])) || (ki && (seen[ki] || blocked[ki]))) bad = j;
        else { if (kx) seen[kx] = true; if (ki) seen[ki] = true; }
      }
      if (bad < 0) { flights = prefix.concat(rest); break; }
      for (j = 0; j < bad; j++) {
        prefix.push(rest[j]);
        if (rest[j].export) block(planKey('x', rest[j].export.drug, rest[j].export.country));
        if (rest[j].import) block(planKey('i', rest[j].import.drug, rest[j].import.country));
      }
      if (bad === 0) { flights = prefix; break; }
      if (runs >= PLAN_MAX_RUNS) { limited = true; logPlanLimit(); flights = prefix; break; }
      k0 = Math.round((prefix[prefix.length - 1].home - S) / BIN_S);
    }
    var total = 0, flightMin = 0;
    for (var f = 0; f < flights.length; f++) { total += flights[f].value; flightMin += flights[f].minutes * 2; }
    return { S: S, E: E, flights: flights, total: total, count: flights.length, flightMin: flightMin, limited: limited };
  }

  // The chance of a flight: the parts that count multiplied (export chance, import chance x the chance the stock is there).
  function planChance(fl) {
    var p = 1;
    if (fl.export) p *= fl.export.p_win.p;
    if (fl.import) p *= fl.import.p_win.p * fl.pStock;
    return { p: p };
  }
  // The advice for the label of the first flight (it counts down on the server's clock), and the one the home leg's detail lines are written from.
  function planDepartAdvice(fl) { return { known: true, state: 'IN_STOCK', p: 1, landing: fl.landing, depart: fl.depart, restock: null, flight_s: fl.minutes * 60 }; }
  function planImportAdvice(fl) {
    return { known: true, state: fl.import.restock.state, p: fl.pStock, landing: fl.landing, depart: fl.depart, restock: fl.import.restock, flight_s: fl.minutes * 60 };
  }
  function fmtDur(minutes) {
    var m = Math.max(0, Math.floor(minutes));
    return m >= 60 ? Math.floor(m / 60) + 'h ' + pad2(m % 60) + 'm' : m + 'm';
  }
  // The line above the plan: "Plan until 23:00 TCT: 4 flights · +$2.30M expected · 14h 08m flying". null when nothing is planned.
  function planSummary(plan) {
    if (!plan || !plan.count) return null;
    return 'Plan until ' + fmtTct(plan.E) + ' TCT: ' + plan.count + (plan.count === 1 ? ' flight' : ' flights') + ' · ' + fmtSignedCompact(plan.total)
      + ' expected · ' + fmtDur(plan.flightMin) + ' flying';
  }
  // The two lines of a plan row (i = 0 is the first flight). cash: from Torn's sidebar or null; only the first flight says "needs $X more".
  function planRowView(fl, i, nowS, cash) {
    var mark = i === 0 ? timeMark(planDepartAdvice(fl), nowS) : { kind: 'later', tone: 'yellow', text: 'Leave at ' + fmtTct(fl.depart) + ' TCT' };
    var parts = [mark.text, 'land ' + fmtTct(fl.landing), 'home ' + fmtTct(fl.home),
      fl.importReachFrom !== null ? 'Home leg: chance shown from ' + fmtTct(fl.importReachFrom) + ' TCT' : fmtChance(planChance(fl)) + ' chance'];
    if (i === 0 && isNum(cash) && isNum(fl.cashNeeded) && fl.cashNeeded > cash) parts.push('needs ' + fmtCompact(fl.cashNeeded - cash) + ' more');
    return { left: (i + 1) + '. ' + countryName(fl.country), big: fmtSignedCompact(fl.value), mark: mark, line2: parts.join(' · '), positive: true };
  }
  function planDetailLines(fl, i, cash) {
    var c = i === 0 ? cash : null;
    var L = [];
    var out = fl.export ? 'Out: ' + fl.export.drug + ' (' + fmtSigned(fl.export.basis) + ')' : 'Out: nothing';
    var home = fl.import ? 'Home: ' + fl.import.drug + ' (' + fmtSigned(fl.import.basis) + ')'
      : (fl.importReachFrom !== null ? 'Home: chance shown from ' + fmtTct(fl.importReachFrom) + ' TCT' : 'Home: nothing');
    L.push(out + ' · ' + home);
    if (fl.export) exportLines(L, fl.export, c);
    if (fl.import) importLines(L, fl.import, planImportAdvice(fl), c);
    L.push('Flight ' + fmtHM(fl.minutes) + ' each way');
    return L;
  }

  /* ---------- the KS server's track record as text (0.4.6) ----------
   * The row under the lists of Best trips and the section "How accurate are we?" in Settings. Only the figures the server counted, never how they are made.
   * Both are for the travel method the panel calculates with. */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDay(epochS) { var d = new Date(epochS * 1000); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  // Promille as a whole percent, a half rounded up: 825 -> "83%", 824 -> "82%".
  function fmtPct(promille) { return Math.floor((promille + 5) / 10) + '%'; }
  function checksText(n) { return groupDigits(n) + (n === 1 ? ' check' : ' checks'); }
  // The line in Best trips: 7 days, the advice the panel does not mark "Sells out first". Fewer than 100 checks: we are still collecting. No record: no line.
  function trackLine(tr, method) {
    if (!tr) return null;
    var w = tr.windows['7'][method];
    if (!w) return null;
    var a = w.advised;
    if (a.n >= TRACK_MIN_CHECKS) return 'Our track record, last 7 days: we said ' + fmtPct(a.said) + ' · stock was there ' + fmtPct(a.real) + ' (' + groupDigits(a.n) + ' checks)';
    return 'Our track record: collecting' + (tr.since !== null ? ' since ' + fmtDay(tr.since) : '') + ' (' + a.n + (a.n === 1 ? ' check' : ' checks') + ' so far)';
  }
  function trackStatText(s) { return s.n === 0 ? 'no checks yet' : 'we said ' + fmtPct(s.said) + ' · stock was there ' + fmtPct(s.real) + ' (' + checksText(s.n) + ')'; }
  function trackBucketText(s) { return s.n === 0 ? 'no checks yet' : 'stock was there ' + fmtPct(s.real) + ' (' + groupDigits(s.n) + ')'; }
  // The section in Settings: { title, blocks: [{ title, lines: [text] }], footer } or null when there is nothing to show for this method.
  function trackSections(tr, method) {
    if (!tr) return null;
    var blocks = [];
    var days = [['7', 'Last 7 days'], ['30', 'Last 30 days']];
    for (var i = 0; i < days.length; i++) {
      var w = tr.windows[days[i][0]][method];
      if (!w) continue;
      blocks.push({ title: days[i][1] + ' · ' + METHOD_LABEL[method], lines: [
        'Sold out now — timed to the restock: ' + trackStatText(w.timed),
        'In stock now: ' + trackStatText(w.in_stock),
        'When we said 90%+: ' + trackBucketText(w.buckets[3]),
        'When we said 70–89%: ' + trackBucketText(w.buckets[2]),
        'When we said 50–69%: ' + trackBucketText(w.buckets[1]),
        'When we said under 50% (we show these as Sells out first): ' + trackBucketText(w.buckets[0])
      ] });
    }
    if (!blocks.length) return null;
    return { title: 'How accurate are we?', blocks: blocks,
      footer: 'Every piece of advice is saved when it is published and checked against the real stock at the landing time (at least ' + tr.facit_slots + ' items).' };
  }

  /* ---------- the view model ---------- */

  function clampSeats(v) {
    var n = Math.floor(Number(v));
    if (!isFinite(n)) return DEFAULT_SEATS;
    return Math.max(1, Math.min(MAX_SEATS, n));
  }
  function validMethod(m) { return has(METHODS, m) ? m : DEFAULT_METHOD; }
  function validGroup(g) { return has(GROUPS, g) ? g : DEFAULT_GROUP; }

  function validTab(t) { return has(TABS, t) ? t : DEFAULT_TAB; }
  // A saved value of 0.4.0 or earlier: "soonest" is "soon"; anything that is not one of the four is "profit".
  function validSort(v) { return v === 'soonest' ? 'soon' : (has(SORTS, v) ? v : DEFAULT_SORT); }
  function validMode(v) { return has(MODES, v) ? v : DEFAULT_MODE; }
  // The cash from Torn's sidebar (the data-money attribute): a whole number of at least 0, otherwise not known.
  function cleanCash(v) { return isInt(v) && v >= 0 && v <= MAX_MONEY ? v : null; }

  /* ---------- the reading of Torn's Travel Agency page (kept in ksBm.v1.travel) ----------
   * {v:1, read_at (seconds), method, available:[methods that can be picked], capacity, used, minutes:{method: minutes to the chosen
   * destination}, dest:"<country name>"}. Whatever does not pass is not used: null. */
  function codeOfCountry(name) {
    for (var code in COUNTRY_NAMES) if (COUNTRY_NAMES.hasOwnProperty(code) && COUNTRY_NAMES[code] === name) return code;
    return null;
  }
  function sanitizeTravel(t) {
    if (!isPlainObject(t) || t.v !== TRAVEL_V) return null;
    if (!isInt(t.read_at) || t.read_at <= 0 || !has(METHODS, t.method)) return null;
    if (!Array.isArray(t.available) || t.available.length < 1 || t.available.length > METHODS.length) return null;
    var avail = [];
    for (var i = 0; i < t.available.length; i++) {
      if (!has(METHODS, t.available[i]) || has(avail, t.available[i])) return null;
      avail.push(t.available[i]);
    }
    if (!has(avail, t.method)) return null;
    if (!isInt(t.capacity) || t.capacity < 1 || t.capacity > CAPACITY_MAX || !isInt(t.used) || t.used < 0 || t.used > t.capacity) return null;
    if (!isPlainObject(t.minutes)) return null;
    var minutes = {};
    for (var m = 0; m < METHODS.length; m++) {
      var v = t.minutes[METHODS[m]];
      if (v === undefined) continue;
      if (!isInt(v) || v < 1 || v > 2000) return null;
      minutes[METHODS[m]] = v;
    }
    if (minutes[t.method] === undefined) return null;
    if (typeof t.dest !== 'string' || codeOfCountry(t.dest) === null) return null;
    return { v: TRAVEL_V, read_at: t.read_at, method: t.method, available: avail, capacity: t.capacity, used: t.used, minutes: minutes, dest: t.dest };
  }

  // The standard flight time (minutes) to a country in the server's table: any row of that country has it.
  function tableStandardMin(latest, code) {
    for (var i = 0; i < latest.rows.length; i++) {
      var r = latest.rows[i];
      if (r.country === code && r.per_method.standard) return r.per_method.standard.flight_min;
    }
    return null;
  }
  // Flight times read from Torn: when the standard time to the chosen destination differs by more than a minute from the table (an event
  // shortens or lengthens flights), the factor is minutes / table time, used for every country (ASSUMPTION: an event hits all alike).
  // 1 = no change: the times agree, the destination or its table time is not known, or the factor is outside 0.2 - 1.2.
  function flightFactor(travel, latest) {
    if (!travel || !latest) return 1;
    var code = codeOfCountry(travel.dest);
    var table = code === null ? null : tableStandardMin(latest, code);
    var read = travel.minutes.standard;
    if (table === null || !isNum(table) || table <= 0 || read === undefined) return 1;
    if (Math.abs(read - table) <= FACTOR_TOLERANCE_MIN) return 1;
    var f = read / table;
    return f >= FACTOR_MIN && f <= FACTOR_MAX ? f : 1;
  }
  // A copy of the data with every flight time times the factor (whole minutes, at least 1). The original is never changed.
  function scaleFlights(latest, f) {
    if (f === 1) return latest;
    var rows = latest.rows.map(function (r) {
      var pm = {};
      METHODS.forEach(function (m) {
        var v = r.per_method[m];
        if (v) pm[m] = { flight_min: Math.max(1, Math.round(v.flight_min * f)), export_r: v.export_r, import_r: v.import_r, im_window_source: v.im_window_source };
      });
      var c = {};
      for (var k in r) if (Object.prototype.hasOwnProperty.call(r, k)) c[k] = r[k];
      c.per_method = pm;
      return c;
    });
    return { schema: latest.schema, status: latest.status, generated_at: latest.generated_at, drugs: latest.drugs, rows: rows };
  }

  // Which travel method and how many item slots the panel calculates with. opts: { mode, method, seats, travel, localS }; latest may be null.
  //   source 'torn'   : mode "torn" and a reading that is not older than 7 days: the method that is picked on the page, item slots = the
  //                     capacity minus what is in use (at least 1, at most 43), and the flight factor.
  //   source 'manual' : the user's own values. travelState says why Torn's are not used: 'manual' (the user's choice), 'none' (no reading yet)
  //                     or 'old' (older than 7 days).
  function resolveTravel(opts, latest) {
    var mode = validMode(opts && opts.mode);
    var out = { source: 'manual', method: validMethod(opts && opts.method), seats: clampSeats(opts && opts.seats), factor: 1,
      travelState: mode === 'manual' ? 'manual' : 'none', reading: null, ageS: null, free: null };
    var t = opts && opts.travel ? sanitizeTravel(opts.travel) : null;
    if (t === null) return out;
    var age = Math.max(0, (isNum(opts.localS) ? opts.localS : t.read_at) - t.read_at);
    out.ageS = age;
    out.reading = t;
    out.free = t.capacity - t.used;
    if (mode === 'manual') return out;
    if (age > TRAVEL_MAX_AGE_S) { out.travelState = 'old'; return out; }
    out.source = 'torn';
    out.travelState = 'ok';
    out.method = t.method;
    out.seats = Math.max(1, Math.min(MAX_SEATS, out.free));
    out.factor = flightFactor(t, latest);
    return out;
  }

  // The line in Settings about the reading. view.travel is what resolveTravel gave.
  function travelText(rt) {
    if (rt.reading === null) return 'Nothing read from Torn yet. Open the Travel Agency page and the panel reads your travel method and item slots there.';
    var r = rt.reading;
    var line = 'Read from Torn ' + fmtAge(rt.ageS) + ' ago: ' + METHOD_LABEL[r.method] + ' · ' + r.capacity + ' slots, ' + r.used + ' in use → '
      + rt.free + ' for goods' + (rt.free < 1 ? ' (calculated with 1)' : '');
    if (rt.travelState === 'old') return line + '. Older than 7 days, so not used: read again on the Travel Agency page.';
    if (rt.travelState === 'manual') return line + '. Not used: you chose your own values.';
    return line + (rt.factor !== 1 ? ' · Flight times read from Torn' : '');
  }

  // The clock. The panel counts time on the SERVER's clock, so a wrong clock on the phone or PC does not move a departure.
  // offset = (receivedAt / 1000 + serverAge) - the local time when the answer came; server time = local time + offset.
  function clockOffsetS(env, fetchedAtMs) { return env.receivedAt / 1000 + env.serverAge - fetchedAtMs / 1000; }
  function serverNowS(offsetS, localMs) { return localMs / 1000 + offsetS; }

  // Everything the panel shows, decided here. state: NO_DATA | STALE | STATUS | OK.
  // opts: { method, seats, group, tab, elapsedS, nowS }  (nowS = server time; without it the time the file was made plus its age)
  function buildView(env, opts) {
    var method = validMethod(opts && opts.method);
    var seats = clampSeats(opts && opts.seats);
    var group = validGroup(opts && opts.group);
    var tab = validTab(opts && opts.tab);
    var elapsed = opts && opts.elapsedS || 0;
    var sort = validSort(opts && opts.sort);
    var cash = cleanCash(opts && opts.cash);
    var rt = resolveTravel({ mode: opts && opts.mode, method: method, seats: seats, travel: opts && opts.travel, localS: opts && opts.localS },
      env ? env.latest : null);
    method = rt.method;
    seats = rt.seats;
    var view = { method: method, seats: seats, group: group, tab: tab, sort: sort, cash: cash, source: rt.source, travel: rt, state: 'NO_DATA',
      headline: HEADLINE.NO_DATA, detail: '', ageS: null, status: null, lists: null, plan: null, nowS: null, dropped: 0, track: null };
    if (!env) return view;
    view.track = { line: trackLine(env.latest.track_record, method), sections: trackSections(env.latest.track_record, method) };
    var age = dataAgeS(env, elapsed);
    view.ageS = age;
    view.status = env.latest.status;
    view.dropped = env.dropped || 0;
    if (age > STALE_S) {
      view.state = 'STALE';
      view.headline = HEADLINE.STALE;
      view.detail = STALE_TEXT;
      return view;
    }
    if (env.latest.status !== 'OK') {
      view.state = 'STATUS';
      view.headline = HEADLINE[env.latest.status];
      view.detail = STATUS_TEXT[env.latest.status];
      return view;
    }
    var nowS = opts && isNum(opts.nowS) ? Math.floor(opts.nowS) : env.latest.generated_at + Math.floor(age);
    view.nowS = nowS;
    view.state = 'OK';
    view.headline = HEADLINE.OK;
    var scaled = scaleFlights(env.latest, rt.factor);
    view.lists = advise(scaled, method, seats, group, nowS,
      { sort: sort, starred: cleanKeys(opts && opts.starred), hidden: cleanKeys(opts && opts.hidden) });
    // the day plan is only worked out when its tab is the one on screen (never for the box in Torn's sidebar, never in the label clock)
    if (tab === 'plan') view.plan = dayPlan(scaled, method, seats, group, nowS, { start: opts && opts.planStart, end: opts && opts.planEnd, hidden: cleanKeys(opts && opts.hidden) });
    return view;
  }

  /* ---------- text formatting ---------- */

  function groupDigits(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmtMoney(x) {
    if (!isNum(x)) return '-';
    var r = Math.round(Math.abs(x));
    return (x < 0 && r !== 0 ? '-' : '') + '$' + groupDigits(r);
  }
  function fmtCompact(x) {
    if (!isNum(x)) return '-';
    var a = Math.abs(x), s = x < 0 ? '-' : '';
    if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return s + '$' + (a / 1e3).toFixed(1) + 'k';
    return s + '$' + Math.round(a);
  }
  // Plus in front of a gain, minus in front of a loss.
  function fmtSigned(x) {
    if (!isNum(x)) return '-';
    return (x < 0 && Math.round(Math.abs(x)) !== 0 ? '-' : '+') + fmtMoney(Math.abs(x));
  }
  function fmtSignedCompact(x) {
    if (!isNum(x)) return '-';
    return (x < 0 ? '-' : '+') + fmtCompact(Math.abs(x));
  }
  function fmtHM(minutes) {
    var m = Math.floor(minutes);
    return Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60);
  }
  function fmtAge(sec) {
    var s = Math.max(0, Math.floor(sec));
    if (s < 60) return s + ' s';
    if (s < 3600) return Math.floor(s / 60) + ' min ' + (s % 60) + ' s';
    return Math.floor(s / 3600) + ' h ' + Math.floor((s % 3600) / 60) + ' min';
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  // A clock time in TCT (= UTC), rounded UP to the minute so that nobody leaves a few seconds too early.
  function fmtTct(epochS) {
    var m = Math.ceil(epochS / 60);
    return pad2(Math.floor(m / 60) % 24) + ':' + pad2(m % 60);
  }
  // Chance as text everywhere: under 0.05 "under 5%", 0.90 or more "90%+" (the model is calibrated to about 90% at best, nothing higher
  // is shown), otherwise rounded DOWN to a multiple of 5 ("85%").
  function fmtChance(c) {
    if (!c) return 'unknown';
    if (c.p < 0.05) return 'under 5%';
    if (c.p >= 0.9) return '90%+';
    return (Math.floor(c.p * 20 + 1e-9) * 5) + '%';
  }
  function fmtPerHour(x) { return fmtSignedCompact(x) + '/h'; }
  // The sales rate of a STEADY row: "under 1/h" below one unit an hour, otherwise a whole number ("12/h").
  function fmtSellRate(r) { return r < 1 ? 'under 1/h' : Math.round(r) + '/h'; }
  function countryName(code) { return COUNTRY_NAMES.hasOwnProperty(code) ? COUNTRY_NAMES[code] : '?'; }

  return {
    SORTS: SORTS, SORT_LABEL: SORT_LABEL, DEFAULT_SORT: DEFAULT_SORT, validSort: validSort, MODES: MODES, DEFAULT_MODE: DEFAULT_MODE, validMode: validMode,
    THIN_MAX: THIN_MAX, KEYS_MAX: KEYS_MAX, TRAVEL_MAX_AGE_S: TRAVEL_MAX_AGE_S, METHOD_LABEL: METHOD_LABEL, cleanCash: cleanCash,
    itemKey: itemKey, validKey: validKey, cleanKeys: cleanKeys, addKey: addKey, removeKey: removeKey, hasKey: hasKey,
    sanitizeTravel: sanitizeTravel, codeOfCountry: codeOfCountry, flightFactor: flightFactor, scaleFlights: scaleFlights,
    resolveTravel: resolveTravel, travelText: travelText, cashLine: cashLine,
    STALE_S: STALE_S, METHODS: METHODS, DRUGS: DRUGS, STATUSES: STATUSES, DEFAULT_SEATS: DEFAULT_SEATS,
    DEFAULT_METHOD: DEFAULT_METHOD, MAX_SEATS: MAX_SEATS, COUNTRY_NAMES: COUNTRY_NAMES, GRID_PROBS: GRID_PROBS,
    GROUPS: GROUPS, GROUP_LABEL: GROUP_LABEL, DEFAULT_GROUP: DEFAULT_GROUP, validGroup: validGroup, rowPasses: rowPasses,
    shopSellUnit: shopSellUnit, MAX_ROWS: MAX_ROWS, MAX_ROWS_V3: MAX_ROWS_V3,
    pyRound: pyRound, sanitizeEnvelope: sanitizeEnvelope, dataAgeS: dataAgeS, sellNetPerUnit: sellNetPerUnit,
    pAboveGrid: pAboveGrid, rStarExport: rStarExport, rStarImport: rStarImport, exportEval: exportEval,
    importEval: importEval, evaluateAll: evaluateAll, roundTrips: roundTrips,
    TABS: TABS, TAB_LABEL: TAB_LABEL, DEFAULT_TAB: DEFAULT_TAB, validTab: validTab, advise: advise, stockAdvice: stockAdvice,
    PLAN_START_DEFAULT: PLAN_START_DEFAULT, PLAN_END_DEFAULT: PLAN_END_DEFAULT, PLAN_NOTHING: PLAN_NOTHING, PLAN_NOTE: PLAN_NOTE, TAP_HINT: TAP_HINT,
    PLAN_MAX_RUNS: PLAN_MAX_RUNS, planKey: planKey, validPlanStart: validPlanStart, validPlanEnd: validPlanEnd, planWindow: planWindow, curveIndexAt: curveIndexAt, dayPlan: dayPlan, planChance: planChance,
    planDepartAdvice: planDepartAdvice, planSummary: planSummary, planRowView: planRowView, planDetailLines: planDetailLines, fmtDur: fmtDur,
    timeMark: timeMark, chooseFromCurve: chooseFromCurve, chanceOf: chanceOf, sanitizeRestock: sanitizeRestock,
    clockOffsetS: clockOffsetS, serverNowS: serverNowS, fmtTct: fmtTct, fmtChance: fmtChance, fmtPerHour: fmtPerHour, fmtSellRate: fmtSellRate,
    LIST_MAX: LIST_MAX, UNKNOWN_MAX: UNKNOWN_MAX, HIDE_P: HIDE_P, SURE_P: SURE_P,
    tripCash: tripCash, rowView: rowView, detailLines: detailLines, legendFor: legendFor, SORT_HELP: SORT_HELP, perTrip: perTrip, UNKNOWN_GROUP_TITLE: UNKNOWN_GROUP_TITLE, FIXED_PROFIT: FIXED_PROFIT,
    FIXED_LOSS: FIXED_LOSS,
    clampSeats: clampSeats, validMethod: validMethod, buildView: buildView,
    canTakeAbroad: canTakeAbroad, EMPTY_TEXT: EMPTY_TEXT, sideBox: sideBox, sideName: sideName, fmtCompact3: fmtCompact3, fmtPerHour3: fmtPerHour3, makeCache: makeCache, readCache: readCache, CACHE_V: CACHE_V, SIDE_ROWS: SIDE_ROWS, SIDE_SIGN_IN: SIDE_SIGN_IN, SIDE_CHECKING: SIDE_CHECKING, SIDE_OFFLINE: SIDE_OFFLINE, SIDE_STALE: SIDE_STALE,
    sanitizeTrackRecord: sanitizeTrackRecord, trackLine: trackLine, trackSections: trackSections, fmtDay: fmtDay, fmtPct: fmtPct, TRACK_MIN_CHECKS: TRACK_MIN_CHECKS,
    NO_DATA_TEXT: NO_DATA_TEXT, fmtSigned: fmtSigned, fmtSignedCompact: fmtSignedCompact,
    fmtMoney: fmtMoney, fmtCompact: fmtCompact, fmtHM: fmtHM, fmtAge: fmtAge, countryName: countryName
  };
})();

/* ================= KS Black Market — server client (shared by PC and PDA) =================
 * The ONLY thing this script talks to is the KS Black Market worker, with two requests:
 *   POST /login   {"key": "<your Torn key>"}        -> {"session": "...", "expiresAt": ...}
 *   POST /latest  {"session": "<from /login>"}       -> the newest numbers from ks-server
 * Both are POST with a JSON body. The sign-in travels in the body, never in a header or the URL; it is kept (ksBm.v1.session, valid 10
 * minutes) so that it is reused on the next page instead of signing in again, and it is used until 60 seconds before it ends.
 * The Torn key is sent to /login and nowhere else. No request ever goes to Torn.
 * This part has no DOM and no GM_* calls: the transport is passed in, so it can be tested without a browser.
 */
var KSBM_API = (function () {
  'use strict';

  var ORIGIN = 'https://blackmarket.kingshadeprotocol.com';
  var PATHS = ['/login', '/latest'];
  var KEY_RE = /^[A-Za-z0-9]{16}$/;
  var SESSION_MARGIN_MS = 60000;      // a sign-in is not used in its last minute: a new one is made instead
  var SESSION_DEFAULT_MS = 540000;    // when the server does not say when it ends

  function validKey(k) { return typeof k === 'string' && KEY_RE.test(k); }

  // The only way a URL is ever made. Anything that is not exactly the worker's /login or /latest is refused.
  function urlFor(path) {
    if (PATHS.indexOf(path) < 0) throw new Error('Blocked non-allowlisted endpoint');
    return ORIGIN + path;
  }

  // Worker answers to plain English. Only our own texts are shown, never text taken from the answer.
  var LOGIN_TEXT = {
    invalid_key: 'Torn says the key is incorrect. The saved key was removed.',
    key_access_too_low: 'The key has too low access (a Public key is enough). The saved key was removed.',
    key_owner_in_federal_jail: 'The key owner is in federal jail. The saved key was removed.',
    key_owner_inactive: 'The key is disabled because its owner was inactive. The saved key was removed.',
    key_paused: 'The key is paused in Torn. The saved key was removed.',
    not_a_member: 'This tool is only for members of Politically Incorrect. The saved key was removed.',
    key_malformed: 'That does not look like a Torn key (16 letters and digits). The saved key was removed.'
  };

  function classifyLogin(status, body) {
    var reason = body && typeof body.reason === 'string' ? body.reason : '';
    var error = body && typeof body.error === 'string' ? body.error : '';
    if (status === 200 && body && body.ok === true && typeof body.session === 'string' && body.session.length > 0 && body.session.length < 4096) {
      return { ok: true, session: body.session, expiresAt: typeof body.expiresAt === 'number' && isFinite(body.expiresAt) ? body.expiresAt : null };
    }
    var retryAfterS = body && typeof body.retryAfterSeconds === 'number' ? Math.min(3600, Math.max(0, body.retryAfterSeconds)) : 0;
    if (status === 429) {
      return { ok: false, code: 'BLOCKED', message: 'Too many sign-in attempts. Waiting before trying again.', retryAfterS: retryAfterS || 60, dropKey: false };
    }
    if (status === 400 && reason === 'key_malformed') {
      return { ok: false, code: 'KEY_REJECTED', message: LOGIN_TEXT.key_malformed, dropKey: true };
    }
    if (status === 401 && error === 'key_rejected' && body.retryable === false && LOGIN_TEXT[reason]) {
      return { ok: false, code: 'KEY_REJECTED', message: LOGIN_TEXT[reason], dropKey: true };
    }
    if (status === 403 && (reason === 'not_a_member' || error === 'not_a_member')) {
      return { ok: false, code: 'NOT_MEMBER', message: LOGIN_TEXT.not_a_member, dropKey: true };
    }
    if (status === 401 && error === 'key_rejected') {
      return { ok: false, code: 'KEY_REJECTED', message: 'Torn rejected the key. The saved key was removed.', dropKey: true };
    }
    if (status === 0) return { ok: false, code: 'SERVER', message: 'The server could not be reached. Trying again in a minute.', dropKey: false };
    if (status >= 500 || status === 502 || status === 503) {
      return { ok: false, code: 'RETRY', message: 'Torn or the server had a temporary problem. Trying again in a minute.', dropKey: false };
    }
    return { ok: false, code: 'SERVER', message: 'The server gave an unexpected answer (' + status + ').', dropKey: false };
  }

  // A kept sign-in: {v:1, token, expiresAt (ms)}. Anything else is nothing.
  function cleanSession(x) {
    if (typeof x !== 'object' || x === null || x.v !== 1 || typeof x.token !== 'string' || x.token.length === 0 || x.token.length >= 4096) return null;
    if (typeof x.expiresAt !== 'number' || !isFinite(x.expiresAt)) return null;
    return { v: 1, token: x.token, expiresAt: x.expiresAt };
  }

  /* deps: { post(path, bodyObject) -> Promise<{status, json}>, getKey() -> string, forgetKey(), now() -> ms,
   *         loadSession() -> kept sign-in or null (may be a promise), saveSession(object or null) }  (the last two are optional)
   * fetchLatest() -> Promise<{ok:true, env, raw} | {ok:false, code, message, retryAfterS?}> and never throws. raw is the answer as it came. */
  function createClient(deps) {
    var session = null;
    var sessionEnds = 0;
    var rejected = false;           // set when the key was rejected for good: no more tries until a new key is saved
    var blockedUntil = 0;

    function keep(token, endsAt) {
      session = token;
      sessionEnds = endsAt;
      if (deps.saveSession) { try { deps.saveSession({ v: 1, token: token, expiresAt: endsAt }); } catch (e) { /* kept in memory only */ } }
    }
    function drop() {
      session = null;
      sessionEnds = 0;
      if (deps.saveSession) { try { deps.saveSession(null); } catch (e) { /* nothing to do */ } }
    }
    function usable() { return session !== null && sessionEnds - SESSION_MARGIN_MS > deps.now(); }
    // The sign-in of an earlier page, when it is still good for more than a minute.
    async function adopt() {
      if (!deps.loadSession) return;
      var k;
      try { k = cleanSession(await Promise.resolve(deps.loadSession())); } catch (e) { k = null; }
      if (k && k.expiresAt - SESSION_MARGIN_MS > deps.now()) { session = k.token; sessionEnds = k.expiresAt; }
    }
    function reset() { drop(); }
    function unblock() { rejected = false; blockedUntil = 0; drop(); }

    async function login(key) {
      var res;
      try { res = await deps.post('/login', { key: key }); } catch (e) { res = { status: 0, json: null }; }
      var c = classifyLogin(res.status, res.json);
      if (c.ok) { keep(c.session, c.expiresAt !== null ? c.expiresAt : deps.now() + SESSION_DEFAULT_MS); return c; }
      if (c.dropKey) { rejected = true; drop(); try { deps.forgetKey(); } catch (e2) { /* nothing to do */ } }
      if (c.code === 'BLOCKED') blockedUntil = deps.now() + c.retryAfterS * 1000;
      return c;
    }

    async function fetchLatest() {
      try {
        if (rejected) return { ok: false, code: 'KEY_REJECTED', message: 'No valid key. Save a new Torn key in Settings.' };
        var key = deps.getKey();
        if (!validKey(key)) return { ok: false, code: 'NO_KEY', message: 'Save your Torn API key in Settings to sign in.' };
        if (blockedUntil > deps.now()) {
          return { ok: false, code: 'BLOCKED', message: 'Too many sign-in attempts. Waiting before trying again.', retryAfterS: Math.ceil((blockedUntil - deps.now()) / 1000) };
        }
        var freshLogin = false;
        if (!usable()) await adopt();
        if (!usable()) {
          var l = await login(key);
          if (!l.ok) return l;
          freshLogin = true;
        }
        for (var attempt = 0; attempt < 2; attempt++) {
          var res;
          try { res = await deps.post('/latest', { session: session }); } catch (e3) { res = { status: 0, json: null }; }
          if (res.status === 401) {
            drop();
            // One new sign-in per fetch, and none right after a sign-in that was just issued.
            if (attempt === 0 && !freshLogin) {
              var l2 = await login(key);
              if (!l2.ok) return l2;
              freshLogin = true;
              continue;
            }
            return { ok: false, code: 'AUTH', message: 'The server did not accept the sign-in. Press Retry, or save the key again.' };
          }
          if (res.status === 503 && res.json && res.json.error === 'NO_DATA') {
            return { ok: false, code: 'NO_DATA', message: 'The server has not received any prices yet.' };
          }
          if (res.status === 200) {
            var s = KSBM_CORE.sanitizeEnvelope(res.json);
            if (!s.ok) return { ok: false, code: 'BAD_DATA', message: 'The server sent data this script cannot read (' + s.reason + '). Nothing is shown.' };
            return { ok: true, env: s.env, raw: res.json };
          }
          if (res.status === 0) return { ok: false, code: 'SERVER', message: 'The server could not be reached. Trying again in a minute.' };
          return { ok: false, code: 'SERVER', message: 'The server gave an unexpected answer (' + res.status + ').' };
        }
        return { ok: false, code: 'AUTH', message: 'The server did not accept the sign-in. Press Retry, or save the key again.' };
      } catch (e4) {
        return { ok: false, code: 'SERVER', message: 'Unexpected error: ' + (e4 && e4.name ? e4.name : 'error') };
      }
    }

    return { fetchLatest: fetchLatest, reset: reset, unblock: unblock, hasSession: function () { return usable(); } };
  }

  return { ORIGIN: ORIGIN, PATHS: PATHS, validKey: validKey, urlFor: urlFor, classifyLogin: classifyLogin, createClient: createClient };
})();

/* ================= KS Black Market — platform glue (the only code that uses GM_*) =================
 * Storage under the namespace "ksBm.v1." in the script manager's own storage, and the one transport the API client
 * uses: GM_xmlhttpRequest, always POST, always to the KS Black Market worker (the address is built in KSBM_API.urlFor).
 */
var KSBM_IO = (function () {
  'use strict';

  var NS = 'ksBm.v1.';
  var memory = {};                  // used when the script manager gives no storage; nothing is persisted then
  var MAX_RESPONSE_CHARS = 8000000;
  var TIMEOUT_MS = 20000;

  function persistent() { return typeof GM_getValue === 'function' && typeof GM_setValue === 'function'; }

  // GM_getValue answers at once in Tampermonkey and may answer with a promise elsewhere: await handles both.
  async function load(name, fallback) {
    try {
      if (persistent()) {
        var v = await Promise.resolve(GM_getValue(NS + name, fallback));
        return v === undefined ? fallback : v;
      }
    } catch (e) { /* fall through to memory */ }
    return Object.prototype.hasOwnProperty.call(memory, name) ? memory[name] : fallback;
  }

  function save(name, value) {
    memory[name] = value;
    try { if (typeof GM_setValue === 'function') GM_setValue(NS + name, value); } catch (e) { /* kept in memory only */ }
  }

  // Lists and the Travel Agency reading are kept as JSON text (a script manager may store only simple values); an object is read too.
  function parseStored(v) {
    if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return null; } }
    return v;
  }
  function saveJson(name, value) { save(name, JSON.stringify(value)); }
  async function loadJson(name) { return parseStored(await load(name, null)); }
  // Is there anything stored under the name (other than nothing, "" or the text "null")? Used to remove a kept answer that cannot be read.
  async function hasValue(name) { var v = await load(name, null); return v !== null && v !== '' && v !== 'null'; }

  async function loadSettings() {
    var key = await load('key', '');
    var method = await load('method', KSBM_CORE.DEFAULT_METHOD);
    var seats = await load('seats', KSBM_CORE.DEFAULT_SEATS);
    var group = await load('group', KSBM_CORE.DEFAULT_GROUP);
    var tab = await load('tab', KSBM_CORE.DEFAULT_TAB);
    var sort = await load('sort', KSBM_CORE.DEFAULT_SORT);
    var mode = await load('mode', KSBM_CORE.DEFAULT_MODE);
    var side = await load('side', 'open');
    var planStart = await load('planStart', KSBM_CORE.PLAN_START_DEFAULT);
    var planEnd = await load('planEnd', KSBM_CORE.PLAN_END_DEFAULT);
    var travel = parseStored(await load('travel', null));
    var starred = parseStored(await load('starred', null));
    var hidden = parseStored(await load('hidden', null));
    return {
      key: KSBM_API.validKey(key) ? key : '',
      method: KSBM_CORE.validMethod(method),
      seats: KSBM_CORE.clampSeats(seats),
      group: KSBM_CORE.validGroup(group),
      tab: KSBM_CORE.validTab(tab),
      sort: KSBM_CORE.validSort(sort),
      mode: KSBM_CORE.validMode(mode),
      planStart: KSBM_CORE.validPlanStart(planStart),             // the Day plan span (0.5.0): 'now' or HH:MM TCT / '24h' or HH:MM TCT
      planEnd: KSBM_CORE.validPlanEnd(planEnd),
      side: side === 'closed' ? 'closed' : 'open',                 // the box in Torn's sidebar (PC): folded in or out
      travel: KSBM_CORE.sanitizeTravel(travel),
      starred: KSBM_CORE.cleanKeys(starred),
      hidden: KSBM_CORE.cleanKeys(hidden)
    };
  }

  // One request to the worker. Resolves {status, json}; status 0 means the request did not complete. Never rejects.
  function post(path, body) {
    return new Promise(function (resolve) {
      var done = false;
      function finish(r) { if (!done) { done = true; resolve(r); } }
      var url;
      try { url = KSBM_API.urlFor(path); } catch (e) { finish({ status: 0, json: null }); return; }
      if (typeof GM_xmlhttpRequest !== 'function') { finish({ status: 0, json: null }); return; }
      try {
        GM_xmlhttpRequest({
          method: 'POST',
          url: url,
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          data: JSON.stringify(body),
          timeout: TIMEOUT_MS,
          anonymous: true,
          onload: function (r) {
            var text = typeof r.responseText === 'string' ? r.responseText : '';
            if (text.length > MAX_RESPONSE_CHARS) { finish({ status: 0, json: null }); return; }
            var json = null;
            try { json = JSON.parse(text); } catch (e2) { json = null; }
            if (json === null || typeof json !== 'object' || Array.isArray(json)) json = null;
            finish({ status: (r.status | 0), json: json });
          },
          onerror: function () { finish({ status: 0, json: null }); },
          ontimeout: function () { finish({ status: 0, json: null }); },
          onabort: function () { finish({ status: 0, json: null }); }
        });
      } catch (e3) { finish({ status: 0, json: null }); }
    });
  }

  return { persistent: persistent, loadSettings: loadSettings, load: load, save: save, saveJson: saveJson, loadJson: loadJson, hasValue: hasValue, post: post };
})();

/* ================= KS Black Market — what is read from Torn's page (shared by PC and PDA) =================
 * Two things, and only these two, are READ from the page the user has opened and is looking at:
 *   - the cash in Torn's sidebar: the data-money attribute of #user-money, a whole number;
 *   - on the Travel Agency page (page.php?sid=travel): the travel method that is picked, which methods can be picked, the flight times to
 *     the destination that is picked, and how many inventory slots there are and how many are in use.
 * Nothing is clicked, scrolled or opened, nothing is requested, nothing is sent anywhere: the values are only kept in this script's own
 * storage (ksBm.v1.travel) and in memory (the cash). Every read happens only while the tab is VISIBLE; an observer watches one element
 * (the cash) or the travel container, never the whole page, and is disconnected when the script goes away.
 * Class names of Torn's page end in a random suffix (name___xxxxx) that changes when Torn rebuilds the page: only the start of a class
 * name, ids that start with "option-", roles and aria attributes are used. Anything that does not look as expected reads as nothing.
 */
var KSBM_PAGE = (function () {
  'use strict';

  var DEBOUNCE_MS = 500;
  var WAIT_MAX_MS = 60000;           // how long the script waits for the Travel Agency container to be drawn
  var METHOD_OF_LABEL = { Standard: 'standard', Airstrip: 'airstrip', Private: 'wlt', Business: 'business' };   // Torn's "Private" is our "wlt"
  var COUNTRIES = ['Mexico', 'Cayman Islands', 'Canada', 'Hawaii', 'United Kingdom', 'Argentina', 'Switzerland', 'Japan', 'China', 'UAE', 'South Africa'];

  function isTravelPage(loc) {
    try {
      return !!loc && loc.pathname === '/page.php' && new URLSearchParams(loc.search || '').get('sid') === 'travel';
    } catch (e) { return false; }
  }

  // "2h 46m" -> 166, "50m" -> 50, "1h" -> 60. Anything else: null.
  function parseDuration(text) {
    var m = /^\s*(?:(\d{1,2})\s*h)?\s*(?:(\d{1,2})\s*m)?\s*$/.exec(String(text || ''));
    if (!m || (m[1] === undefined && m[2] === undefined)) return null;
    var minutes = (m[1] ? parseInt(m[1], 10) * 60 : 0) + (m[2] ? parseInt(m[2], 10) : 0);
    return minutes >= 1 && minutes <= 2000 ? minutes : null;
  }

  // The cash in the sidebar: the data-money attribute, a whole number of at least 0. Anything else: null (not known).
  function readMoney(doc) {
    try {
      var el = doc.getElementById('user-money');
      var v = el ? el.getAttribute('data-money') : null;
      return v !== null && /^\d{1,15}$/.test(v) ? parseInt(v, 10) : null;
    } catch (e) { return null; }
  }

  function textOf(el, sel) {
    var n = el.querySelector(sel);
    return n ? String(n.textContent || '').trim() : '';
  }

  function flightTypeList(doc) { return doc.querySelector('ul[class*="flightTypeList___"]'); }
  function inventoryList(doc) { return doc.querySelector('ul[class*="inventoryPanel___"]'); }

  // The part of the page that holds the flight types and the inventory: the nearest element that holds both. null while either is missing.
  function findRoot(doc) {
    var ft = flightTypeList(doc), inv = inventoryList(doc);
    if (!ft || !inv) return null;
    var n = ft.parentElement;
    while (n && !n.contains(inv)) n = n.parentElement;
    return n || null;
  }

  // The reading of the Travel Agency page as {v, read_at, method, available, capacity, used, minutes, dest}, or null when the page does not
  // show all of it in a form that can be trusted. nowS = the time in whole seconds.
  function readTravel(doc, nowS) {
    try {
      var ft = flightTypeList(doc), inv = inventoryList(doc);
      if (!ft || !inv) return null;
      var minutes = {}, available = [], selected = [];
      var seenLabels = {};
      var items = ft.querySelectorAll('li[role="option"]');
      for (var i = 0; i < items.length; i++) {
        var li = items[i];
        var idm = /^option-(Standard|Airstrip|Private|Business)-\d{1,2}$/.exec(li.id || '');
        if (!idm) return null;
        var method = METHOD_OF_LABEL[idm[1]];
        if (seenLabels[method]) return null;
        seenLabels[method] = true;
        var label = textOf(li, '[class*="label___"]');
        if (label !== '' && label !== idm[1]) return null;                       // the id and the words must agree
        var mins = parseDuration(textOf(li, '[class*="duration___"]'));
        if (mins === null) return null;
        minutes[method] = mins;
        var disabled = li.getAttribute('aria-disabled') === 'true';
        if (!disabled) available.push(method);
        if (li.getAttribute('aria-selected') === 'true') selected.push(method);
      }
      if (selected.length !== 1 || available.indexOf(selected[0]) < 0) return null;

      var slots = inv.querySelectorAll('li[class*="inventorySlot___"]');
      var capacity = slots.length, used = 0;
      for (var s = 0; s < slots.length; s++) if (slots[s].querySelector('button')) used++;
      if (capacity < 1) return null;
      var lm = /^Inventory (\d{1,3}) items?$/.exec(String(inv.getAttribute('aria-label') || ''));
      if (lm && parseInt(lm[1], 10) !== used) return null;                       // Torn's own count must agree with the slots counted here

      // the destination: the picked entry of the destination list (the list that is not the flight types)
      var dest = null;
      var root = findRoot(doc);
      if (!root) return null;
      var picked = root.querySelectorAll('li[role="option"][aria-selected="true"][id^="option-"]');
      for (var d = 0; d < picked.length; d++) {
        if (ft.contains(picked[d])) continue;
        var name = textOf(picked[d], '[class*="fromToValue___"]');
        if (COUNTRIES.indexOf(name) < 0) return null;
        if (dest !== null) return null;                                           // two picked destinations: not to be trusted
        dest = name;
      }
      if (dest === null) return null;

      return { v: 1, read_at: Math.floor(nowS), method: selected[0], available: available, capacity: capacity, used: used, minutes: minutes, dest: dest };
    } catch (e) { return null; }
  }

  /* ---- watching. deps: { doc, win, now() -> ms, visible() -> bool, onRead(reading) }
   * Reads once when it starts, and again (after 500 ms of quiet) whenever the container changes. Stops by itself when the page is not the
   * Travel Agency page any more, and when stop() is called. */
  function watchTravel(deps) {
    var stopped = false, readTimer = null, waitTimer = null, obs = null, waitObs = null, rootEl = null;

    function read() {
      readTimer = null;
      if (stopped || !deps.visible()) return;
      if (!isTravelPage(deps.win.location)) { stop(); return; }                   // left the Travel Agency page: no more reading
      var r = readTravel(deps.doc, deps.now() / 1000);
      if (r) deps.onRead(r);
    }
    function schedule() {
      if (stopped || readTimer) return;
      readTimer = setTimeout(read, DEBOUNCE_MS);
    }
    function attach() {
      var root = findRoot(deps.doc);
      if (!root) return false;
      if (root === rootEl && obs) return true;
      if (obs) obs.disconnect();
      obs = new MutationObserver(schedule);
      obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-selected', 'aria-disabled', 'aria-label'] });
      rootEl = root;
      return true;
    }
    function stopWaiting() {
      if (waitObs) { waitObs.disconnect(); waitObs = null; }
      if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; }
    }
    function stop() {
      stopped = true;
      if (readTimer) { clearTimeout(readTimer); readTimer = null; }
      stopWaiting();
      if (obs) { obs.disconnect(); obs = null; }
      rootEl = null;
    }
    function start() {
      if (!isTravelPage(deps.win.location)) { stopped = true; return; }
      if (attach()) { schedule(); return; }
      // The container is drawn a moment after the page loads: wait for it (child list only), then watch the container alone.
      try {
        waitObs = new MutationObserver(function () { if (attach()) { stopWaiting(); schedule(); } });
        waitObs.observe(deps.doc.body || deps.doc.documentElement, { childList: true, subtree: true });
        waitTimer = setTimeout(stopWaiting, WAIT_MAX_MS);
      } catch (e) { waitObs = null; }
    }
    start();
    return {
      stop: stop,
      refresh: function () { if (!stopped) { attach(); schedule(); } },       // the tab became visible again
      active: function () { return !stopped; },
      watching: function () { return !!obs || !!waitObs; }
    };
  }

  /* ---- the cash. deps: { doc, visible(), onChange(value|null) }. refresh() looks again and (re)attaches to the element; value() is
   * the cash right now (null when not known or when the tab is not visible). */
  function watchMoney(deps) {
    var el = null, obs = null, stopped = false;
    function value() { return deps.visible() ? readMoney(deps.doc) : null; }
    function changed() { if (!stopped && deps.visible()) deps.onChange(readMoney(deps.doc)); }
    function attach() {
      if (stopped) return;
      var e = deps.doc.getElementById('user-money');
      if (!e) { if (obs) { obs.disconnect(); obs = null; } el = null; return; }
      if (e === el && obs) return;
      if (obs) obs.disconnect();
      el = e;
      obs = new MutationObserver(changed);
      obs.observe(el, { attributes: true, attributeFilter: ['data-money'], childList: true, characterData: true, subtree: true });
    }
    function stop() { stopped = true; if (obs) { obs.disconnect(); obs = null; } el = null; }
    attach();
    return { refresh: function () { attach(); }, value: value, stop: stop, watching: function () { return !!obs; } };
  }

  return { isTravelPage: isTravelPage, parseDuration: parseDuration, readMoney: readMoney, readTravel: readTravel, findRoot: findRoot,
    watchTravel: watchTravel, watchMoney: watchMoney, DEBOUNCE_MS: DEBOUNCE_MS };
})();

/* ================= KS Black Market — Torn's look and the box in Torn's left sidebar (0.4.3) =================
 * Two jobs, both only about how things LOOK on the user's own screen:
 *   1. readTheme: reads colours and the font from Torn's own elements (getComputedStyle) so that the panel and the BM button look like Torn and
 *      follow Torn's light or dark mode. Anything missing falls back to fixed values for the dark and the light mode.
 *   2. create (PC only): one small box in Torn's left sidebar, right after the block that holds the "Areas" list, built with the SAME class names
 *      as Torn's "Lists" block (copied at run time), with the three best trips. It is marked data-ks-bm-side="1". Its rows are not links: no
 *      href, role="button", Enter and Space work. It clicks nothing on Torn's page, navigates nowhere and sends nothing.
 *      Torn's classes are used ONLY when ONE block of the sidebar has all the parts of a "Lists" block (block, content, toggle block, header, title,
 *      list, row, link, name, info, amount, icon). On a page where Torn's sidebar is different (for example while travelling) no such block may
 *      exist, or another block that has an "amount" but not the other parts (Reminders) would be copied and the box would look wrong: then the box
 *      has its OWN style in its own shadow root (the look of a Torn block: header stripes, row height, colours and font read from Torn's page, fixed
 *      values for the dark and the light mode). When a complete "Lists" block shows up later (Torn draws the page again) the box takes Torn's classes
 *      at the next look; when it goes away, the own style. The same observer sees both.
 * Class names of Torn's page end in a random suffix (name___xxxxx) that changes when Torn rebuilds the page: elements are found by the START of
 * a class name, by id and by structure, never by a whole class name. The only thing watched is the child list of #sidebar (not its subtree, not
 * attributes), after 250 ms of quiet. While #sidebar or the Areas block is not drawn yet there is no observer: it looks again a few times
 * (0.25 s, then doubling, about a minute in all) with plain timeouts. The observer is disconnected and the timers stopped by destroy().
 */
var KSBM_SIDE = (function () {
  'use strict';

  var ATTR = 'data-ks-bm-side';
  var ATTR_NOW = 'data-ks-bm-now';
  var FIT_GAP_PX = 14;               // the icon (8 px) and the name's own margin, and 4 px of air before the amount
  var FIT_GAP_NOW_PX = 10;           // with the "now" mark the 4 px of air before it are the mark's own margin
  var NAME_MIN_PX = 24;              // a name is never given less room than this (3 characters and "...")
  var FIT_PX = 92, FIT_NOW_PX = 128; // the room kept for the amount without and with the "now" mark when it cannot be measured
  var DEBOUNCE_MS = 250;
  var RETRY_MS = [250, 500, 1000, 2000, 4000, 8000, 16000, 32000];      // about a minute in all, while the sidebar is not there yet
  var TITLE = 'KS Black Market';
  var OPEN_ROW = 'Open panel';
  // State words that Torn puts on single elements ("active___xxxxx"); they are never copied.
  var STATE_WORDS = ['active', 'attention', 'disabled', 'selected', 'hover', 'collapsed', 'full', 'open', 'closed', 'expanded', 'current', 'highlighted', 'hidden', 'mobile'];

  /* ---- the look of Torn ---- */

  var FALLBACK = {
    dark: { rowBg: '#333333', text: '#dddddd', bg: '#191919', headBg: '', headImage: 'repeating-linear-gradient(90deg, #222222, #222222 2px, #2d2d2d 0px, #2d2d2d 4px)', headText: '#dddddd', link: '#dddddd' },
    light: { rowBg: '#e3e3e3', text: '#333333', bg: '#f2f2f2', headBg: '', headImage: 'repeating-linear-gradient(90deg, #e6e6e6, #e6e6e6 2px, #d6d6d6 0px, #d6d6d6 4px)', headText: '#333333', link: '#333333' }
  };
  var FONT_FALLBACK = 'Arial, Helvetica, sans-serif';
  var SERIF_FIRST = ['serif', 'times new roman', 'times', 'georgia', 'garamond', 'palatino', 'palatino linotype', 'book antiqua', 'cambria'];
  // A font list whose first font is a serif font, or that ends in the generic "serif" (a page that is not styled, as on a phone): not used.
  function isSerif(list) {
    var l = String(list || '').toLowerCase();
    var first = l.split(',')[0].replace(/['"]/g, '').trim();
    return SERIF_FIRST.indexOf(first) >= 0 || /(^|,)\s*serif\s*$/.test(l);
  }

  // "rgba(0, 0, 0, 0)" and "transparent" count as nothing.
  function solid(c) {
    var s = String(c || '').trim().toLowerCase();
    if (s === '' || s === 'transparent' || /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(\.0+)?\s*\)$/.test(s)) return '';
    return s;
  }
  function styleOf(win, el) {
    try { return el ? win.getComputedStyle(el) : null; } catch (e) { return null; }
  }
  // "name___xxxxx" at the start of one class name of the element or of a descendant: the first such element in the document order.
  function hasToken(el, prefix) {
    var cn = typeof el.className === 'string' ? el.className : '';
    var list = cn.split(/\s+/);
    for (var i = 0; i < list.length; i++) if (list[i].indexOf(prefix + '___') === 0) return true;
    return false;
  }
  function findToken(root, prefix) {
    if (!root) return null;
    if (hasToken(root, prefix)) return root;
    var found = root.querySelectorAll('[class*="' + prefix + '___"]');
    for (var i = 0; i < found.length; i++) if (hasToken(found[i], prefix)) return found[i];
    return null;
  }

  /* The look of Torn right now: { dark, font, text, bg, headBg, headImage, headText, link, torn:{...} } where torn says per value whether it was
   * read from Torn (true) or is a fallback (false). doc/win: the page. Nothing is written. */
  function readTheme(doc, win) {
    var body = doc && doc.body;
    var dark = !!body && /(^|\s)dark-mode(\s|$)/.test(String(body.className || ''));
    var fb = dark ? FALLBACK.dark : FALLBACK.light;
    var sidebar = doc ? doc.getElementById('sidebar') : null;
    var bodyCs = styleOf(win, body);
    var blockCs = styleOf(win, findToken(sidebar, 'sidebar-block'));
    var headCs = styleOf(win, findToken(sidebar, 'header'));
    var rowCs = styleOf(win, findToken(sidebar, 'area-row'));
    var linkCs = styleOf(win, findToken(sidebar, 'desktopLink'));
    var torn = {};
    var pick = function (key, fromTorn, fallback) { torn[key] = !!fromTorn; return fromTorn || fallback; };
    var bodyFont = bodyCs ? String(bodyCs.fontFamily || '').trim() : '';
    var font = pick('font', bodyFont && !isSerif(bodyFont) ? bodyFont : '', FONT_FALLBACK);
    var bgTorn = (blockCs && solid(blockCs.backgroundColor)) || (bodyCs && solid(bodyCs.backgroundColor));
    var bg = pick('bg', bgTorn, fb.bg);
    // text and background are used as a pair: when Torn gives no background, the fixed one comes with the fixed text colour
    var text = pick('text', bgTorn && bodyCs && solid(bodyCs.color), fb.text);
    var headBg = headCs ? solid(headCs.backgroundColor) : '';
    var headImage = headCs && headCs.backgroundImage && headCs.backgroundImage !== 'none' ? headCs.backgroundImage : '';
    var headFromTorn = !!(headBg || headImage);
    torn.head = headFromTorn;
    if (!headFromTorn) { headBg = fb.headBg; headImage = fb.headImage; }
    var headText = pick('headText', headCs && solid(headCs.color), fb.headText);
    var link = pick('link', linkCs && solid(linkCs.color), fb.link);
    var rowBg = pick('rowBg', rowCs && solid(rowCs.backgroundColor), fb.rowBg);
    return { dark: dark, font: font, text: text, bg: bg, headBg: headBg, headImage: headImage, headText: headText, link: link, rowBg: rowBg, torn: torn };
  }

  /* ---- the box ---- */

  // The classes of Torn that are copied from an element: "name___xxxxx" ones without a state word.
  function tornClasses(el) {
    var out = [];
    if (!el || typeof el.className !== 'string') return out;
    el.className.split(/\s+/).forEach(function (c) {
      var m = /^([A-Za-z][A-Za-z0-9-]*)___[A-Za-z0-9_-]+$/.exec(c);
      if (m && STATE_WORDS.indexOf(m[1]) < 0) out.push(c);
    });
    return out;
  }

  // Where the box goes: right after the block of #sidebar that holds the Areas list. null when there is none (yet).
  function locate(doc) {
    var sb = doc.getElementById('sidebar');
    if (!sb) return null;
    var found = sb.querySelectorAll('[class*="areas___"]');
    for (var i = 0; i < found.length; i++) {
      if (found[i].closest('[' + ATTR + ']')) continue;
      var a = found[i];
      while (a && a.parentElement !== sb) a = a.parentElement;
      if (a) return { sidebar: sb, anchor: a };
    }
    return null;
  }

  // The class lists of the parts of a block that looks like Torn's "Lists" block (the block with the amounts).
  function templateOf(scope) {
    var toggle = findToken(scope, 'toggle-block');
    var header = toggle && findToken(toggle, 'header');
    var area = toggle && findToken(toggle, 'area-desktop');
    var row = area && findToken(area, 'area-row');
    return {
      block: tornClasses(scope),
      content: tornClasses(findToken(scope.firstElementChild, 'content')),
      toggle: tornClasses(toggle),
      header: tornClasses(header),
      title: tornClasses(header && findToken(header, 'title')),
      body: tornClasses(toggle && findToken(toggle, 'toggle-content')),
      area: tornClasses(area),
      row: tornClasses(row),
      link: tornClasses(row && findToken(row, 'desktopLink')),
      icon: tornClasses(row && findToken(row, 'svgIconWrap')),
      name: tornClasses(row && findToken(row, 'linkName')),
      info: tornClasses(row && findToken(row, 'info')),
      amount: tornClasses(row && findToken(row, 'amount'))
    };
  }
  var REQUIRED = ['block', 'content', 'toggle', 'header', 'title', 'body', 'area', 'row', 'link', 'icon', 'name', 'info', 'amount'];
  function complete(tpl) {
    for (var i = 0; i < REQUIRED.length; i++) if (!tpl[REQUIRED[i]].length) return false;
    return true;
  }
  // The first block of the sidebar that has an amount AND all the other parts; null when there is none (the box then has its own style).
  function pickTemplate(sidebar) {
    for (var i = 0; i < sidebar.children.length; i++) {
      var c = sidebar.children[i];
      if (c.hasAttribute(ATTR) || !findToken(c, 'amount')) continue;
      var t = templateOf(c);
      if (complete(t)) return t;
    }
    return null;
  }

  function el(doc, tag, classes, text) {
    var e = doc.createElement(tag);
    if (classes && classes.length) e.className = classes.join(' ');
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function pressable(e, onPress) {
    e.setAttribute('role', 'button');
    e.setAttribute('tabindex', '0');
    e.addEventListener('click', function () { onPress(); });
    e.addEventListener('keydown', function (ev) {
      if (ev.target !== e) return;
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPress(); }
    });
  }

  /* deps: { doc, win, onOpen(), onFold(collapsed), onPresence(present) }
   * api: ensure() looks again (and puts the box back), update(model) shows { status, rows }, setCollapsed(bool), present(), destroy(). */
  function create(deps) {
    var doc = deps.doc, win = deps.win;
    var block = null, parts = null, tplKey = '', lastTheme = null;
    var sidebar = null, obs = null, retryTimer = null, retryIdx = 0, debTimer = null;
    var stopped = false, reported = null, collapsed = false;
    var model = { status: null, rows: [] };

    function report(p) {
      if (reported === p) return;
      reported = p;
      deps.onPresence(p);
    }
    function removeBlock() {
      if (block && block.parentNode) block.parentNode.removeChild(block);
      block = null; parts = null; tplKey = '';
    }
    function dedupe() {
      var all = doc.querySelectorAll('[' + ATTR + ']');
      for (var i = 0; i < all.length; i++) if (all[i] !== block && all[i].parentNode) all[i].parentNode.removeChild(all[i]);
    }
    function applyFold() {
      if (!parts) return;
      parts.body.style.display = collapsed ? 'none' : '';
      parts.header.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      parts.arrow.textContent = collapsed ? '▸' : '▾';
      if (!collapsed && !parts.own) fit();
    }
    function fold() {
      collapsed = !collapsed;
      applyFold();
      deps.onFold(collapsed);
    }

    function build(tpl) {
      var b = el(doc, 'div', tpl.block);
      b.setAttribute(ATTR, '1');
      var content = el(doc, 'div', tpl.content);
      var toggle = el(doc, 'div', tpl.toggle);
      var header = el(doc, 'div', tpl.header);
      pressable(header, fold);
      var title = el(doc, 'h2', tpl.title, TITLE);
      var arrow = el(doc, 'span', null, '');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.style.cssText = 'padding:0 8px;font-size:10px;line-height:1;opacity:.85;align-self:center';
      header.appendChild(title);
      header.appendChild(arrow);
      var body = el(doc, 'div', tpl.body);
      toggle.appendChild(header);
      toggle.appendChild(body);
      content.appendChild(toggle);
      b.appendChild(content);
      parts = { header: header, body: body, arrow: arrow, tpl: tpl };
      return b;
    }

    /* ---- the box with its own style (no complete "Lists" block on the page): its own shadow root, the look of a Torn block ---- */
    var OWN_CSS = [
      ':host{all:initial}',
      '*{box-sizing:border-box;font-family:var(--font)}',
      '.wrap{display:block;width:100%;font-size:12px;line-height:1.2;color:var(--text)}',
      '.head{display:flex;justify-content:space-between;align-items:center;height:22px;background-color:var(--head-bg);background-image:var(--head-image);color:var(--head-text);border-radius:0 5px 5px 0;cursor:pointer}',
      '.title{padding-left:10px;font-size:12px;font-weight:700;text-shadow:0 1px 0 var(--head-shadow)}',
      '.arrow{padding:0 8px;font-size:10px;line-height:1;opacity:.85}',
      '.area{display:flex;align-items:center;height:23px;margin-top:1px;padding:0 8px 0 10px;background:var(--row-bg);color:var(--text);cursor:pointer}',
      '.head:focus-visible,.area:focus-visible{outline:2px solid var(--head-text);outline-offset:-2px}',
      '.name{flex:1 1 auto;min-width:3em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.amount{flex:none;margin-left:4px;white-space:nowrap}',
      '.mark{display:inline-block;margin:0 4px;padding:0 4px;border-radius:3px;background:#3d8f2f;color:#fff;font-size:10px;font-weight:700;line-height:13px;vertical-align:1px}'
    ].join('');
    function ownTheme() {
      if (!parts || !parts.own) return;
      if (doc.visibilityState === 'visible' || !lastTheme) lastTheme = readTheme(doc, win);      // read only while the tab is visible
      var t = lastTheme;
      var set = function (n, v) { parts.wrap.style.setProperty(n, v); };
      set('--font', t.font);
      set('--text', t.text);
      set('--head-bg', t.headBg || 'transparent');
      set('--head-image', t.headImage || 'none');
      set('--head-text', t.headText);
      set('--head-shadow', t.dark ? '#333333' : 'transparent');
      set('--row-bg', t.rowBg);
    }
    function buildOwn() {
      var host = doc.createElement('div');
      host.setAttribute(ATTR, '1');
      host.style.cssText = 'all:initial;display:block;box-sizing:border-box;width:100%';
      var root = host.attachShadow({ mode: 'open' });
      var style = doc.createElement('style');
      style.textContent = OWN_CSS;
      var wrap = el(doc, 'div', ['wrap']);
      var header = el(doc, 'div', ['head']);
      pressable(header, fold);
      var title = el(doc, 'span', ['title'], TITLE);
      var arrow = el(doc, 'span', ['arrow'], '');
      arrow.setAttribute('aria-hidden', 'true');
      header.appendChild(title);
      header.appendChild(arrow);
      var body = el(doc, 'div', ['body']);
      wrap.appendChild(header);
      wrap.appendChild(body);
      root.appendChild(style);
      root.appendChild(wrap);
      parts = { own: true, wrap: wrap, header: header, body: body, arrow: arrow, tpl: null };
      return host;
    }
    function ownRow(name, amount, title, onPress, now) {
      var area = el(doc, 'div', ['area']);
      area.appendChild(el(doc, 'span', ['name'], name));
      if (amount) {
        var am = el(doc, 'span', ['amount']);
        if (now) {
          var mark = el(doc, 'span', ['mark'], 'now');
          mark.setAttribute(ATTR_NOW, '1');
          am.appendChild(mark);
        }
        am.appendChild(doc.createTextNode(amount));
        area.appendChild(am);
      }
      area.setAttribute('aria-label', title ? name + (now ? ', leave now' : '') + ', ' + amount : name);
      if (title) area.setAttribute('title', title);
      pressable(area, onPress);
      return area;
    }

    // One row, built like a row of Torn's "Lists" (Torn's own CSS puts the amount at the right edge, on top of the row). The name is given the room
    // that is left of the amount, so that a long destination is cut with "..." and never runs into it. A small green "now" mark sits inside the
    // amount, before the number, with 4 px of air on both sides. full: the whole destination, for the tooltip.
    function row(name, amount, title, onPress, now) {
      var tpl = parts.tpl;
      var area = el(doc, 'div', tpl.area);
      var r = el(doc, 'div', tpl.row);
      var link = el(doc, 'a', tpl.link);                                  // no href: not a link, only the look of one
      var icon = el(doc, 'span', tpl.icon);                               // keeps the height of Torn's rows; narrow, there is no icon
      icon.style.cssText = 'flex:none;width:8px';
      var nm = el(doc, 'span', tpl.name);
      nm.style.cssText = 'display:flex;min-width:2.8em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' + (amount ? ';max-width:calc(100% - ' + (now ? FIT_NOW_PX : FIT_PX) + 'px)' : '');
      nm.textContent = name;
      link.appendChild(icon);
      link.appendChild(nm);
      r.appendChild(link);
      if (amount) {
        var info = el(doc, 'div', tpl.info);
        var am = el(doc, 'span', tpl.amount);
        if (now) {
          var mark = el(doc, 'span', null, 'now');
          mark.setAttribute(ATTR_NOW, '1');
          mark.style.cssText = 'display:inline-block;margin:0 4px;padding:0 4px;border-radius:3px;background:#3d8f2f;color:#fff;font-size:10px;font-weight:700;line-height:13px;vertical-align:1px';
          am.appendChild(mark);
        }
        am.appendChild(doc.createTextNode(amount));
        info.appendChild(am);
        r.appendChild(info);
        fits.push({ nm: nm, info: info, now: !!now });
      }
      area.appendChild(r);
      area.setAttribute('aria-label', title ? name + (now ? ', leave now' : '') + ', ' + amount : name);
      if (title) area.setAttribute('title', title);
      pressable(area, onPress);
      return area;
    }

    // The room of a name is what is left of the row after the amount (and the mark): measured when the rows are on the page, so that nothing
    // runs into anything; the fixed values (FIT_PX, FIT_NOW_PX) hold when the box is folded in and cannot be measured.
    var fits = [];
    function fit() {
      if (!parts || collapsed) return;
      fits.forEach(function (f) {
        var w = f.info.getBoundingClientRect().width;
        if (w > 0) f.nm.style.maxWidth = 'calc(100% - ' + (Math.ceil(w) + (f.now ? FIT_GAP_NOW_PX : FIT_GAP_PX)) + 'px)';
        // a measure that leaves the name nothing (or nearly nothing) is not believed: the fixed room is kept, and the name is never cut to nothing
        if (f.nm.getBoundingClientRect().width < NAME_MIN_PX) f.nm.style.maxWidth = 'calc(100% - ' + (f.now ? FIT_NOW_PX : FIT_PX) + 'px)';
      });
    }
    function draw() {
      if (!block || !parts) return;
      var body = parts.body;
      var make = parts.own ? ownRow : row;
      fits = [];
      body.textContent = '';
      if (model.status) body.appendChild(make(model.status, '', '', deps.onOpen));
      model.rows.forEach(function (r) { body.appendChild(make(r.name, r.amount, r.title, deps.onOpen, r.now)); });
      body.appendChild(make(OPEN_ROW, '', '', deps.onOpen));
      ownTheme();
      applyFold();
      fit();
    }

    // No sidebar yet: look again later, a limited number of times.
    function scheduleRetry() {
      if (stopped || retryTimer || retryIdx >= RETRY_MS.length) return;
      retryTimer = setTimeout(function () { retryTimer = null; ensure(); }, RETRY_MS[retryIdx++]);
    }
    function stopRetry() {
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    }
    function detach() {
      if (obs) { obs.disconnect(); obs = null; }
      sidebar = null;
    }
    function attach(sb) {
      detach();
      sidebar = sb;
      try {
        obs = new MutationObserver(schedule);
        obs.observe(sb, { childList: true });                              // the direct children only: not the subtree, not attributes
      } catch (e) { obs = null; }
    }
    function schedule() {
      if (stopped || debTimer) return;
      debTimer = setTimeout(function () { debTimer = null; ensure(); }, DEBOUNCE_MS);
    }

    function ensure() {
      if (stopped) return;
      var loc = locate(doc);
      if (!loc) {                                                           // no #sidebar or no Areas block: no box
        removeBlock();
        detach();
        report(false);
        scheduleRetry();
        return;
      }
      stopRetry();
      retryIdx = 0;
      if (loc.sidebar !== sidebar) attach(loc.sidebar);
      var tpl = pickTemplate(loc.sidebar);                                  // null: no complete "Lists" block: the box has its own style
      var key = tpl ? JSON.stringify(tpl) : 'own';
      var fresh = !block || key !== tplKey;
      if (fresh) {                                                          // first time, Torn rebuilt its class names, or the kind of box changed
        if (block && block.parentNode) block.parentNode.removeChild(block);
        block = tpl ? build(tpl) : buildOwn();
        tplKey = key;
      }
      dedupe();
      if (block.parentNode !== loc.sidebar || block.previousElementSibling !== loc.anchor) loc.sidebar.insertBefore(block, loc.anchor.nextSibling);
      if (fresh) draw(); else ownTheme();                                   // (the own style follows Torn's light and dark mode)
      report(true);
    }

    function destroy() {
      stopped = true;
      stopRetry();
      detach();
      if (debTimer) { clearTimeout(debTimer); debTimer = null; }
      removeBlock();
      dedupe();
      report(false);
    }

    ensure();
    return {
      ensure: ensure,
      update: function (m) { model = m; draw(); },
      setCollapsed: function (c) { collapsed = !!c; applyFold(); },
      present: function () { return !!block && block.isConnected; },
      destroy: destroy
    };
  }

  return { readTheme: readTheme, isSerif: isSerif, create: create, locate: locate, tornClasses: tornClasses, FALLBACK: FALLBACK, ATTR: ATTR, TITLE: TITLE, OPEN_ROW: OPEN_ROW };
})();

/* ================= KS Black Market — the row under Torn's bars on Torn PDA (0.4.4) =================
 * On a phone Torn has no sidebar. Torn's own row with the five bars (Energy, Nerve, Happy, Life, Chain) is ONE element; when the panel is
 * minimized, ONE row stands directly after it: "Black Market", the best trip (short name, a green "now" mark when it says LEAVE NOW, the
 * profit per hour) and a "+". It is only how things look on the user's own screen: the row is not a link (role="button", Enter and Space
 * work), it clicks nothing on Torn's page, navigates nowhere and sends nothing. It opens the panel; the model (best trip or one of the words
 * Sign in / CHECKING / OFFLINE / STALE / NO DATA YET) is the same one the box in the sidebar of the PC build gets (KSBM_CORE.sideBox).
 * The row follows the look of KS Chain Dibs' row (its own shadow root, 24 px high, .6rem text, 8 px side padding, Torn's own text colour and
 * divider variables, Arial). The place is found like Chain Dibs finds it: the phone Chain bar ([class*="chain-bar___"] with "bar-mobile___"),
 * the row that holds it ("bars-mobile___") and the box of that row; all in view. Anything else (another layout, the phone turned, the bars
 * not shown, Torn changed the class names) is no place: no row, and the BM button is shown as before.
 * Chain Dibs' row (#ks-chain-dibs-dock) is never moved: when it stands directly after the bars row, ours goes directly after it; when it
 * arrives later it puts itself between the bars and ours. Never two rows. The only thing watched is the child list of the box that holds the
 * bars row (not its subtree, not attributes), after 100 ms of quiet; the observer is disconnected by destroy(). When something moves the row
 * more than 10 times in 2 s another script fights for the place: the row stays away for 30 s and the BM button is shown. While the place is not
 * there yet there is no observer: it looks again a few times with plain timeouts.
 */
var KSBM_DOCK = (function () {
  'use strict';

  var HOST_ID = 'ks-bm-dock';
  var ATTR = 'data-ks-bm-dock';
  var ATTR_NOW = 'data-ks-bm-now';
  var CD_DOCK_ID = 'ks-chain-dibs-dock';
  var BAR_SELECTOR = '[class*="chain-bar___"]';
  var BAR_MOBILE_MARK = 'bar-mobile___';
  var BARS_ROW_MARK = 'bars-mobile___';
  var LABEL = 'Black Market';
  var DOCK_H = 24;
  var FONT_SIZE = '.6rem';
  var PAD_PX = 8;
  var GAP_PX = 8;
  var Z = 101;                          // Torn's dark fade at the right edge of the bars (z-index 100) must not darken the +
  var DEBOUNCE_MS = 100;
  var MOVES_MAX = 10;
  var MOVES_WINDOW_MS = 2000;
  var BLOCK_MS = 30000;
  var RETRY_MS = [250, 500, 1000, 2000, 4000, 8000, 16000, 32000];
  var TEXT = 'var(--default-color,#dddddd)';
  var LINE = 'var(--sidebar-bars-divider-color,#222222)';
  var MUTED = '#999999';
  var FONT = 'Arial, Helvetica, sans-serif';
  var NOW_GREEN = '#3d8f2f';

  function hasPart(node, part) { return String(node.getAttribute('class') || '').indexOf(part) >= 0; }

  // The place: { bar, row, box } or null.
  function place(doc) {
    var bar = doc.querySelector(BAR_SELECTOR);
    if (!bar || !hasPart(bar, BAR_MOBILE_MARK)) return null;
    var row = bar.parentNode;
    if (!row || row.nodeType !== 1 || !hasPart(row, BARS_ROW_MARK)) return null;
    var box = row.parentNode;
    if (!box || box.nodeType !== 1) return null;
    if (typeof row.getClientRects === 'function' && row.getClientRects().length === 0) return null;
    return { bar: bar, row: row, box: box };
  }

  function font(bold) { return 'font:' + (bold ? 'bold ' : '') + FONT_SIZE + '/' + (DOCK_H - 2) + 'px ' + FONT + ';'; }

  /* deps: { doc, win, onOpen(), onPresence(present) }
   * api: ensure(), update({status, rows}) (the first row is shown), setCollapsed() (nothing to fold), present(), destroy(). */
  function create(deps) {
    var doc = deps.doc;
    var host = null, parts = null, watched = null, obs = null;
    var retryTimer = null, retryIdx = 0, debTimer = null, blockTimer = null;
    var stopped = false, reported = null, blockedUntil = 0, moves = [];
    var model = { status: null, rows: [] };

    function report(p) {
      if (reported === p) return;
      reported = p;
      deps.onPresence(p);
    }
    function removeHost() {
      if (host && host.parentNode) host.parentNode.removeChild(host);
      host = null; parts = null;
    }
    function dropStray() {
      var all = doc.querySelectorAll('#' + HOST_ID);
      for (var i = 0; i < all.length; i++) if (all[i] !== host && all[i].parentNode) all[i].parentNode.removeChild(all[i]);
    }
    function detach() {
      if (obs) { obs.disconnect(); obs = null; }
      watched = null;
    }
    function attach(box) {
      detach();
      watched = box;
      try {
        obs = new MutationObserver(schedule);
        obs.observe(box, { childList: true });                              // the direct children of the box only: not the subtree, not attributes
      } catch (e) { obs = null; }
    }
    function schedule() {
      if (stopped || debTimer) return;
      debTimer = setTimeout(function () { debTimer = null; ensure(); }, DEBOUNCE_MS);
    }
    function scheduleRetry() {
      if (stopped || retryTimer || retryIdx >= RETRY_MS.length) return;
      retryTimer = setTimeout(function () { retryTimer = null; ensure(); }, RETRY_MS[retryIdx++]);
    }
    function stopRetry() {
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    }
    function scheduleBlockEnd() {
      if (stopped || blockTimer) return;
      blockTimer = setTimeout(function () { blockTimer = null; ensure(); }, Math.max(0, blockedUntil - Date.now()) + 50);
    }

    function span(text, css) {
      var e = doc.createElement('span');
      e.textContent = text;
      e.style.cssText = 'all:initial;' + css;
      return e;
    }

    function build() {
      var h = doc.createElement('div');
      h.id = HOST_ID;
      h.setAttribute(ATTR, '1');
      // all:initial also beats the height Torn's css gives every div in that box
      h.style.cssText = 'all:initial;display:block;box-sizing:border-box;width:100%;position:relative;z-index:' + Z + ';';
      var root = h.attachShadow({ mode: 'open' });
      var row = doc.createElement('div');
      row.setAttribute('role', 'button');
      row.setAttribute('tabindex', '0');
      row.style.cssText = 'all:initial;display:flex;box-sizing:border-box;width:100%;height:' + DOCK_H + 'px;align-items:center;overflow:hidden;padding:0 ' + PAD_PX + 'px;' +
        'border-bottom:1px solid ' + LINE + ';cursor:pointer;-webkit-tap-highlight-color:transparent;color:' + TEXT + ';' + font(false);
      var label = span(LABEL, 'flex:none;margin-right:' + GAP_PX + 'px;color:' + TEXT + ';' + font(true));
      var status = span('', 'display:block;flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:' + MUTED + ';' + font(false));
      var dest = span('', 'display:block;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:' + TEXT + ';' + font(false));
      var now = span('now', 'flex:none;margin:0 0 0 4px;padding:0 4px;border-radius:3px;background:' + NOW_GREEN + ';color:#ffffff;' + 'font:bold .5rem/12px ' + FONT + ';');
      now.setAttribute(ATTR_NOW, '1');
      var amount = span('', 'flex:none;margin-left:4px;white-space:nowrap;color:' + TEXT + ';' + font(false));   // 4 px of air before the amount, with or without the mark
      var spacer = span('', 'flex:1 1 0;min-width:0;');
      var tag = span('+', 'flex:none;margin-left:' + GAP_PX + 'px;color:' + MUTED + ';' + font(true));
      [label, status, dest, now, amount, spacer, tag].forEach(function (e) { row.appendChild(e); });
      root.appendChild(row);
      function open() { deps.onOpen(); }
      row.addEventListener('click', function (ev) { ev.stopPropagation(); open(); });
      row.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); open(); }
      });
      host = h;
      parts = { row: row, status: status, dest: dest, now: now, amount: amount, spacer: spacer };
    }

    function draw() {
      if (!host || !parts) return;
      var first = model.rows.length > 0 ? model.rows[0] : null;
      var showTrip = !model.status && !!first;
      var text = model.status || (first ? '' : '');
      parts.status.textContent = model.status || '';
      parts.status.style.display = model.status ? 'block' : 'none';
      parts.dest.style.display = showTrip ? 'block' : 'none';
      parts.now.style.display = showTrip && first.now ? 'block' : 'none';
      parts.amount.style.display = showTrip ? 'block' : 'none';
      parts.spacer.style.display = model.status ? 'none' : 'block';
      if (showTrip) {
        parts.dest.textContent = first.name;
        parts.amount.textContent = first.amount;
      } else {
        parts.dest.textContent = '';
        parts.amount.textContent = '';
      }
      var title = showTrip ? first.title : text;
      if (title) parts.row.setAttribute('title', title); else parts.row.removeAttribute('title');
      parts.row.setAttribute('aria-label', LABEL + ': ' + (showTrip ? first.name + (first.now ? ', leave now' : '') + ', ' + first.amount : (model.status || '')));
    }

    // Directly after the bars row; when Chain Dibs' row stands directly after the bars row, directly after that.
    function anchorFor(pl) {
      var cd = doc.getElementById(CD_DOCK_ID);
      if (cd && cd.parentNode === pl.box && cd.previousElementSibling === pl.row) return cd;
      return pl.row;
    }

    function ensure() {
      if (stopped) return;
      var now = Date.now();
      var pl = now >= blockedUntil ? place(doc) : null;
      if (!pl) {
        removeHost();
        detach();
        report(false);
        if (now < blockedUntil) scheduleBlockEnd(); else scheduleRetry();
        return;
      }
      stopRetry();
      retryIdx = 0;
      if (pl.box !== watched) attach(pl.box);
      dropStray();
      if (!host) build();
      var after = anchorFor(pl);
      if (host.parentNode !== pl.box || host.previousElementSibling !== after) {
        // Put in place again and again by another script: give the place up for a while instead of fighting.
        while (moves.length > 0 && moves[0] <= now - MOVES_WINDOW_MS) moves.shift();
        if (moves.length >= MOVES_MAX) {
          blockedUntil = now + BLOCK_MS;
          moves = [];
          removeHost();
          detach();
          report(false);
          scheduleBlockEnd();
          return;
        }
        moves.push(now);
        pl.box.insertBefore(host, after.nextSibling);
      }
      draw();
      report(true);
    }

    function destroy() {
      stopped = true;
      stopRetry();
      detach();
      if (debTimer) { clearTimeout(debTimer); debTimer = null; }
      if (blockTimer) { clearTimeout(blockTimer); blockTimer = null; }
      removeHost();
      dropStray();
      report(false);
    }

    ensure();
    return {
      ensure: ensure,
      update: function (m) { model = m; draw(); },
      setCollapsed: function () {},
      present: function () { return !!host && host.isConnected; },
      destroy: destroy
    };
  }

  return { create: create, place: place, HOST_ID: HOST_ID, ATTR: ATTR, LABEL: LABEL, BLOCK_MS: BLOCK_MS, MOVES_MAX: MOVES_MAX };
})();

/* ================= KS Black Market — panel (Shadow DOM) =================
 * One small "BM" button and one panel, both inside their own shadow root on a host element that is a direct child of
 * <html>. Nothing of Torn's page is moved, hidden or styled by the panel (what is read from it is in 35-page.js; the look of Torn and the box in
 * Torn's sidebar are in 36-side.js). Every piece of text is set with textContent from
 * our own formatting of numbers; nothing from the server is ever put in as HTML.
 * The text of every row comes from KSBM_CORE.rowView / detailLines (pure functions, tested against the Python numbers);
 * this file only puts it on the screen.
 */
var KSBM_UI = (function () {
  'use strict';

  var C = KSBM_CORE;

  // Colours: variables on .wrap. The dark set is the default, .wrap.light the light set; setTheme() puts the values read from Torn's own page
  // (36-side.js readTheme) over them: --font --text --bg --head-bg --head-image --head-text --link.
  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;font-family:var(--font)}',
    '.wrap{--font:Arial,Helvetica,sans-serif;--text:#ddd;--bg:#191919;--link:#ddd;--head-bg:#2a2a2a;--head-image:none;--head-text:#ddd;--head-shadow:#333;',
    '--muted:#aaa;--faint:#9a9a9a;--line:#444;--row-line:#2c2c2c;--detail:#cfcfcf;--input-bg:#262626;--input-line:#555;--input-text:#eee;',
    '--btn-bg:#2f3f2b;--btn-line:#577a4b;--btn-text:#e6f2e0;--btn2-bg:#2a2a2a;--btn2-line:#555;--btn2-text:#ddd;',
    '--on-bg:#3d6a2f;--on-line:#8fd16f;--on-text:#fff;--accent:#8fd16f;--pos:#8fd16f;--neg:#e8827f;',
    '--chip-bg:#2d4a24;--chip-text:#cfe8c4;--warn-bg:#5a4514;--warn-text:#f3dca3;--bad-bg:#5a2321;--bad-text:#f1b3b1;',
    '--green-bg:#2d5a24;--green-text:#d8f5cc;--grey-bg:#333;--grey-text:#aaa;--msg-bg:#3a2b12;--msg-text:#f3dca3;--msg-bad-bg:#3a1816;--msg-bad-text:#f1b3b1}',
    '.wrap.light{--head-bg:#dcdcdc;--head-shadow:transparent;--muted:#666;--faint:#6f6f6f;--line:#b5b5b5;--row-line:#dadada;--detail:#444;--input-bg:#fff;--input-line:#a8a8a8;--input-text:#222;',
    '--btn-bg:#e3eedd;--btn-line:#7aa06b;--btn-text:#25421b;--btn2-bg:#e8e8e8;--btn2-line:#a8a8a8;--btn2-text:#333;',
    '--on-bg:#4f8f3a;--on-line:#3e7a2b;--on-text:#fff;--accent:#3e7a2b;--pos:#2f7a1d;--neg:#b5322e;',
    '--chip-bg:#d6ecc9;--chip-text:#25421b;--warn-bg:#f6e4b0;--warn-text:#5a4514;--bad-bg:#f3c9c6;--bad-text:#6b1d1a;',
    '--green-bg:#cfe9c2;--green-text:#1f4515;--grey-bg:#e0e0e0;--grey-text:#555;--msg-bg:#f6e4b0;--msg-text:#5a4514;--msg-bad-bg:#f3c9c6;--msg-bad-text:#6b1d1a}',
    '.wrap{position:fixed;left:8px;bottom:84px;z-index:2147483000;color:var(--text);font-size:13px;line-height:1.35}',
    '.wrap.hidden{display:none}',
    '.wrap.nobtn .bm{display:none}',
    '.bm{display:flex;align-items:center;justify-content:center;width:38px;height:38px;margin-right:auto;border-radius:5px;border:2px solid #6aa84f;background-color:var(--head-bg);background-image:var(--head-image);color:var(--head-text);text-shadow:0 1px 0 var(--head-shadow);font-weight:700;font-size:13px;cursor:pointer;padding:0}',
    '.bm.warn{border-color:#d9a441}.bm.bad{border-color:#c0504d}',
    '.panel{display:none;width:min(430px,calc(100vw - 16px));max-height:76vh;overflow:auto;margin-bottom:8px;border:1px solid var(--line);border-radius:5px;background:var(--bg);box-shadow:0 4px 18px rgba(0,0,0,.45);padding:8px}',
    '.wrap.open .panel{display:block}',
    '.head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:-8px -8px 8px;padding:3px 8px;min-height:26px;border-radius:4px 4px 0 0;background-color:var(--head-bg);background-image:var(--head-image);color:var(--head-text)}',
    '.title{font-weight:700;font-size:13px;flex:1;min-width:0;text-shadow:0 1px 0 var(--head-shadow)}',
    '.chip{padding:1px 8px;border-radius:9px;font-size:11px;font-weight:700;background:var(--chip-bg);color:var(--chip-text)}',
    '.chip.warn{background:var(--warn-bg);color:var(--warn-text)}.chip.bad{background:var(--bad-bg);color:var(--bad-text)}',
    '.min{background:none;border:1px solid var(--line);color:var(--head-text);border-radius:4px;font-size:11.5px;font-weight:700;line-height:1.2;cursor:pointer;padding:2px 8px}',
    '.meta{color:var(--muted);font-size:11.5px;margin-bottom:4px}',
    '.msg{display:none;margin:4px 0;padding:6px 8px;border-radius:6px;background:var(--msg-bg);color:var(--msg-text)}.msg.show{display:block}',
    '.msg.bad{background:var(--msg-bad-bg);color:var(--msg-bad-text)}',
    'details.settings{margin:6px 0;border:1px solid var(--line);border-radius:6px;padding:4px 8px}',
    'details.settings summary{cursor:pointer;color:var(--link)}',
    '.field{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}.field label{min-width:92px;color:var(--muted)}',
    '.field input,.field select{background:var(--input-bg);color:var(--input-text);border:1px solid var(--input-line);border-radius:4px;padding:4px 6px;font-size:13px}',
    '.field input.key{flex:1;min-width:140px}.field input.seats{width:72px}',
    'button.btn{background:var(--btn-bg);color:var(--btn-text);border:1px solid var(--btn-line);border-radius:4px;padding:4px 10px;font-size:12.5px;cursor:pointer}',
    'button.btn.sec{background:var(--btn2-bg);border-color:var(--btn2-line);color:var(--btn2-text)}',
    '.note{color:var(--faint);font-size:11.5px}.settings .note{margin:6px 0}',
    'h3{font-size:12.5px;line-height:1.3;margin:12px 0 2px;color:var(--faint);font-weight:700}',
    '.filters{display:none;flex-wrap:wrap;gap:6px;margin:10px 0 0}.filters.show{display:flex}',
    '.filters button{background:var(--btn2-bg);color:var(--btn2-text);border:1px solid var(--btn2-line);border-radius:15px;padding:5px 12px;font-size:12.5px;cursor:pointer}',
    '.filters button.on{background:var(--on-bg);border-color:var(--on-line);color:var(--on-text);font-weight:700}',
    '.tabs{display:none;gap:4px;margin:8px 0 2px;border-bottom:1px solid var(--line)}.tabs.show{display:flex}',
    '.tabs button{flex:1;background:none;color:var(--muted);border:0;border-bottom:3px solid transparent;padding:7px 4px;font-size:13px;cursor:pointer}',
    '.tabs button.on{color:var(--text);font-weight:700;border-bottom-color:var(--accent)}',
    '.sorts{display:none;gap:8px;margin:8px 0 0;align-items:center}.sorts.show{display:flex}.sorts label{color:var(--muted);font-weight:700}',
    '.sorts select{flex:1;min-width:0;height:40px;background:var(--input-bg);color:var(--input-text);border:1px solid var(--input-line);border-radius:6px;padding:0 8px;font-size:14px}',
    '.row{padding:7px 2px;border-top:1px solid var(--row-line);cursor:pointer}.row:first-child{border-top:0}',
    '.starbadge{display:inline-block;margin-left:6px;padding:0 5px;border-radius:3px;font-size:10.5px;font-weight:700;background:var(--warn-bg);color:var(--warn-text);vertical-align:1px}',
    '.acts{display:flex;gap:6px;margin:6px 0 2px}.acts button{background:var(--btn2-bg);color:var(--btn2-text);border:1px solid var(--btn2-line);border-radius:4px;padding:3px 10px;font-size:12px;cursor:pointer}',
    '.row:focus-visible,.min:focus-visible,.bm:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}',
    '.r1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
    '.name{font-weight:700;min-width:0;overflow-wrap:anywhere}',
    '.big{font-weight:700;font-size:16px;white-space:nowrap}.pos{color:var(--pos)}.neg{color:var(--neg)}',
    '.r2{color:var(--muted);font-size:12px;margin-top:1px}',
    '.mark{display:inline-block;padding:0 6px;border-radius:3px;font-weight:700;font-size:11.5px}',
    '.mark.green{background:var(--green-bg);color:var(--green-text)}.mark.yellow{background:var(--warn-bg);color:var(--warn-text)}.mark.grey{background:var(--grey-bg);color:var(--grey-text);font-weight:400}',
    '.details{display:none;margin:5px 0 2px;padding-left:8px;border-left:2px solid var(--line)}.row.open .details{display:block}',
    '.details .d{color:var(--detail);font-size:12px;margin:2px 0}',
    '.empty{color:var(--faint);padding:6px 0}',
    '.foot{margin-top:8px;color:var(--muted);font-size:11.5px;border-top:1px solid var(--line);padding-top:6px}',
    '.legend{margin-top:8px}.track{margin-top:4px}',
    '.plansum{font-weight:700;margin:8px 0 0;color:var(--text)}.plannote{margin:2px 0 6px}',
    '.field label.plabel{font-weight:700;color:var(--text)}.field input.ptime{width:104px}',
    '.trackbox{margin:8px 0 0}.trackbox h3{margin:6px 0 2px}.trackbox .tt{font-weight:700;color:var(--muted);font-size:12px;margin:8px 0 0}.trackbox .tl{color:var(--detail);font-size:12px;margin:2px 0}',
    '.pda .bm{width:44px;height:44px}.pda button.btn{padding:8px 12px}.pda .min{font-size:13px;padding:7px 12px}',
    '.pda .filters button{padding:10px 14px}.pda .tabs button{padding:11px 2px}.pda .row{padding:10px 2px}',
    '.pda .sorts select{height:44px;font-size:15px}.pda .acts button{padding:8px 12px}',
    '.pda .field select,.pda .field input.ptime{min-height:40px;font-size:15px}'
  ].join('');

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }

  // Short names for the meta line, long names for the list in Settings.
  var METHOD_LABEL = C.METHOD_LABEL;
  var METHOD_LONG = { standard: 'Standard', airstrip: 'Airstrip (Private Island)', wlt: 'WLT (Wind Lines shares)', business: 'Business Class ticket' };
  var SLOTS_HELP = 'How many items you can carry when you travel. Airstrip, WLT and Business give 15; suitcase, the Excursion faction perk, job specials and the Smuggling For Beginners book add more. Highest possible: ' + KSBM_CORE.MAX_SEATS + '.';
  var PRIVACY = 'Your key is sent only to the KS Black Market server, which checks with Torn that you are in Politically Incorrect. The server does not store it. A Public key is enough. This script never contacts Torn.';
  var NOTE = 'Measurement, not advice. Prices abroad change about every 5 minutes.';
  var EMPTY_TEXT = C.EMPTY_TEXT;
  var THIN_TITLE = 'Thin market';

  /* cb: { onToggle(open), onSaveKey(text), onRemoveKey(), onMethod(m), onSeats(n), onGroup(g), onTab(t), onSort(s), onUseTorn(),
   *       onStar(key), onHide(key), onShowAll(), onRetry(), onPlanStart(v), onPlanEnd(v) } */
  function create(platform, cb) {
    var host = document.createElement('div');
    host.id = 'ks-bm-host';
    var shadow = host.attachShadow({ mode: 'open' });
    var style = h('style');
    style.textContent = CSS;
    shadow.appendChild(style);

    var wrap = h('div', 'wrap' + (platform === 'PDA' ? ' pda' : ''));
    var btn = h('button', 'bm', 'BM');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'KS Black Market');
    var panel = h('div', 'panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'KS Black Market');

    var head = h('div', 'head');
    var chip = h('span', 'chip', 'NO DATA YET');
    var minBtn = h('button', 'min', 'Minimize');
    minBtn.type = 'button';
    add(head, h('span', 'title', 'KS Black Market ' + platform + ' ' + KSBM_VERSION), chip, minBtn);

    var meta = h('div', 'meta');
    var msg = h('div', 'msg');
    msg.setAttribute('role', 'status');
    var retryBtn = h('button', 'btn sec', 'Retry');
    retryBtn.type = 'button';

    // ---- settings
    var settings = h('details', 'settings');
    var summary = h('summary', null, 'Settings');
    var keyInput = h('input', 'key');
    keyInput.type = 'password';
    keyInput.autocomplete = 'off';
    keyInput.spellcheck = false;
    keyInput.placeholder = 'Paste your Torn API key (16 characters)';
    var saveKey = h('button', 'btn', 'Save key');
    saveKey.type = 'button';
    var removeKey = h('button', 'btn sec', 'Remove');
    removeKey.type = 'button';
    var keyState = h('span', 'note');
    var methodSel = h('select');
    C.METHODS.forEach(function (m) { var o = h('option', null, METHOD_LONG[m]); o.value = m; methodSel.appendChild(o); });
    var seatsIn = h('input', 'seats');
    seatsIn.type = 'number';
    seatsIn.min = '1';
    seatsIn.max = String(C.MAX_SEATS);
    seatsIn.step = '1';
    var f1 = add(h('div', 'field'), h('label', null, 'Torn API key'), keyInput, saveKey, removeKey);
    var f1b = add(h('div', 'field'), keyState);
    var f2 = add(h('div', 'field'), h('label', null, 'Travel method'), methodSel);
    var f3 = add(h('div', 'field'), h('label', null, 'Item slots'), seatsIn);
    var f3b = h('div', 'note', SLOTS_HELP);
    // ---- Day plan (0.5.0): when the plan starts and ends. Times are TCT. Saved at once: ksBm.v1.planStart / ksBm.v1.planEnd.
    var planStartSel = h('select');
    planStartSel.setAttribute('data-plan', 'start-mode');
    [['now', 'Now'], ['time', 'At a time (TCT)']].forEach(function (p) { var o = h('option', null, p[1]); o.value = p[0]; planStartSel.appendChild(o); });
    var planStartTime = h('input', 'ptime');
    planStartTime.type = 'time';
    planStartTime.setAttribute('data-plan', 'start-time');
    var planEndSel = h('select');
    planEndSel.setAttribute('data-plan', 'end-mode');
    [['24h', '24 hours after start'], ['time', 'At a time (TCT)']].forEach(function (p) { var o = h('option', null, p[1]); o.value = p[0]; planEndSel.appendChild(o); });
    var planEndTime = h('input', 'ptime');
    planEndTime.type = 'time';
    planEndTime.setAttribute('data-plan', 'end-time');
    var fp0 = add(h('div', 'field'), h('label', 'plabel', 'Day plan'), h('span', 'note', 'Times are TCT.'));
    var fp1 = add(h('div', 'field'), h('label', null, 'Start'), planStartSel, planStartTime);
    var fp2 = add(h('div', 'field'), h('label', null, 'End'), planEndSel, planEndTime);
    var trackBox = h('div', 'trackbox');                              // "How accurate are we?" (0.4.6): the figures of the KS server's track record
    trackBox.style.display = 'none';
    var discl = h('div', 'note', PRIVACY);
    var versionNote = h('div', 'note', 'Version ' + KSBM_VERSION);
    var travelNote = h('div', 'note');
    var useTorn = h('button', 'btn sec', 'Use Torn\'s values');
    useTorn.type = 'button';
    var travelField = add(h('div', 'field'), travelNote, useTorn);
    var hiddenNote = h('span', 'note');
    var showAll = h('button', 'btn sec', 'Show all');
    showAll.type = 'button';
    var hiddenField = add(h('div', 'field'), hiddenNote, showAll);
    add(settings, summary, versionNote, f1, f1b, travelField, f2, f3, f3b, fp0, fp1, fp2, hiddenField, trackBox, discl);

    // ---- the filter above the tabs: All / Drugs / Black Market / Shop items
    var filters = h('div', 'filters');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Show');
    var filterBtns = {};
    C.GROUPS.forEach(function (g) {
      var b = h('button', null, C.GROUP_LABEL[g]);
      b.type = 'button';
      b.setAttribute('data-group', g);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { cb.onGroup(g); });
      filterBtns[g] = b;
      filters.appendChild(b);
    });

    // ---- the three tabs under the filter: Best trips / Sell abroad / Bring home
    var tabs = h('div', 'tabs');
    tabs.setAttribute('role', 'tablist');
    var tabBtns = {};
    C.TABS.forEach(function (t) {
      var b = h('button', null, C.TAB_LABEL[t]);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('data-tab', t);
      b.setAttribute('aria-selected', 'false');
      b.addEventListener('click', function () { openKey = null; cb.onTab(t); });
      tabBtns[t] = b;
      tabs.appendChild(b);
    });

    // ---- how the lists are ordered: one row, "Sort:" and a menu with four choices (all three tabs)
    var sorts = h('div', 'sorts');
    var sortLabel = h('label', null, 'Sort:');
    sortLabel.setAttribute('for', 'ks-bm-sort');
    var sortSel = h('select');
    sortSel.id = 'ks-bm-sort';
    C.SORTS.forEach(function (k) { var o = h('option', null, C.SORT_LABEL[k]); o.value = k; sortSel.appendChild(o); });
    sortSel.addEventListener('change', function () { cb.onSort(sortSel.value); });
    add(sorts, sortLabel, sortSel);

    var lists = h('div', 'lists');
    var legend = h('div', 'note legend', C.legendFor(C.DEFAULT_SORT));
    var trackRow = h('div', 'note track');                            // one row under the explanation of Best trips (0.4.6)
    trackRow.style.display = 'none';
    var foot = h('div', 'foot', NOTE);
    add(panel, head, meta, msg, settings, filters, tabs, sorts, lists, legend, trackRow, foot);
    add(wrap, panel, btn);
    shadow.appendChild(wrap);

    btn.addEventListener('click', function () { cb.onToggle(!wrap.classList.contains('open')); });
    minBtn.addEventListener('click', function () { cb.onToggle(false); });
    retryBtn.addEventListener('click', function () { cb.onRetry(); });
    saveKey.addEventListener('click', function () { var v = keyInput.value; keyInput.value = ''; cb.onSaveKey(v); });
    removeKey.addEventListener('click', function () { cb.onRemoveKey(); });
    methodSel.addEventListener('change', function () { cb.onMethod(methodSel.value); });
    seatsIn.addEventListener('change', function () { seatsIn.value = String(C.clampSeats(seatsIn.value)); cb.onSeats(seatsIn.value); });
    useTorn.addEventListener('click', function () { cb.onUseTorn(); });
    // The plan span: the menu picks "Now" / "24 hours" or "At a time"; the time box holds HH:MM. A time that is not complete is not saved.
    var planNowS = null;                                           // the server's clock at the last drawing: the first time offered when "At a time" is picked
    function planPick(sel, time, plain, valid, send, offsetS) {
      if (sel.value === plain) { send(plain); return; }
      if (valid(time.value) !== time.value) {
        time.value = planNowS === null ? (plain === 'now' ? '12:00' : '23:00') : C.fmtTct(planNowS + offsetS);
      }
      if (valid(time.value) === time.value) send(time.value);
    }
    planStartSel.addEventListener('change', function () { planPick(planStartSel, planStartTime, 'now', C.validPlanStart, cb.onPlanStart, 0); });
    planStartTime.addEventListener('change', function () { if (C.validPlanStart(planStartTime.value) === planStartTime.value && planStartSel.value === 'time') cb.onPlanStart(planStartTime.value); });
    planEndSel.addEventListener('change', function () { planPick(planEndSel, planEndTime, '24h', C.validPlanEnd, cb.onPlanEnd, 12 * 3600); });
    planEndTime.addEventListener('change', function () { if (C.validPlanEnd(planEndTime.value) === planEndTime.value && planEndSel.value === 'time') cb.onPlanEnd(planEndTime.value); });
    showAll.addEventListener('click', function () { cb.onShowAll(); });

    // ---- the rows. Whole row = one button: it folds its details out and in; only one row is open at a time.
    var openKey = null;                 // the row that is folded out (survives a new fetch while the row is still in the list)
    var rowEls = [];                    // [{ el, key }] of the rows on screen
    var markEls = [];                   // [{ span, adv, shown }] the time labels on screen, redrawn every second

    function setOpenRow(key) {
      openKey = key;
      rowEls.forEach(function (r) {
        var on = r.key === key;
        r.el.classList.toggle('open', on);
        r.el.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
    }

    function paintMark(m, mark) {
      m.span.className = 'mark ' + mark.tone;
      m.span.textContent = mark.text;
    }

    function renderRow(en, group, nowS, cash, sortKey) {
      var rv = C.rowView(en, nowS, group, cash, sortKey);
      var r = h('div', 'row');
      r.setAttribute('role', 'button');
      r.setAttribute('tabindex', '0');
      r.setAttribute('data-kind', en.kind);
      r.setAttribute('data-group', group);
      r.setAttribute('aria-expanded', 'false');
      var nameEl = h('span', 'name', rv.left);
      if (rv.starred) nameEl.appendChild(h('span', 'starbadge', 'starred'));
      var l1 = add(h('div', 'r1'), nameEl, h('span', 'big ' + (rv.positive ? 'pos' : 'neg'), rv.big));
      var l2 = h('div', 'r2');
      if (rv.mark) {
        var span = h('span', 'mark ' + rv.mark.tone, rv.mark.text);
        markEls.push({ span: span, adv: en.advice });
        l2.appendChild(span);
        l2.appendChild(document.createTextNode(' · ' + rv.line2.slice(rv.mark.text.length + 3)));
      } else {
        l2.textContent = rv.line2;
      }
      var det = h('div', 'details');
      C.detailLines(en, nowS, cash).forEach(function (line) { det.appendChild(h('div', 'd', line)); });
      if (en.itemKey) {                                                              // an item row (not a round trip) can be starred or hidden
        var starBtn = h('button', null, en.starred ? 'Unstar' : 'Star');
        starBtn.type = 'button';
        starBtn.setAttribute('data-act', 'star');
        starBtn.addEventListener('click', function (ev) { ev.stopPropagation(); cb.onStar(en.itemKey); });
        var hideBtn = h('button', null, 'Hide');
        hideBtn.type = 'button';
        hideBtn.setAttribute('data-act', 'hide');
        hideBtn.addEventListener('click', function (ev) { ev.stopPropagation(); cb.onHide(en.itemKey); });
        det.appendChild(add(h('div', 'acts'), starBtn, hideBtn));
      }
      add(r, l1, l2, det);
      var toggle = function () { setOpenRow(openKey === en.key ? null : en.key); };
      r.addEventListener('click', toggle);
      r.addEventListener('keydown', function (ev) {
        if (ev.target !== r) return;                                                 // a key on a button inside the row is the button's
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); }
      });
      rowEls.push({ el: r, key: en.key });
      return r;
    }

    // One flight of the Day plan. Same look as the other rows; the label of the first one counts down with the others (tickMarks).
    function renderPlanRow(fl, i, nowS, cash) {
      var rv = C.planRowView(fl, i, nowS, cash);
      var key = 'plan|' + i + '|' + fl.country;
      var r = h('div', 'row');
      r.setAttribute('role', 'button');
      r.setAttribute('tabindex', '0');
      r.setAttribute('data-kind', 'plan');
      r.setAttribute('data-group', 'plan');
      r.setAttribute('aria-expanded', 'false');
      var l1 = add(h('div', 'r1'), h('span', 'name', rv.left), h('span', 'big pos', rv.big));
      var l2 = h('div', 'r2');
      var span = h('span', 'mark ' + rv.mark.tone, rv.mark.text);
      if (i === 0) markEls.push({ span: span, adv: C.planDepartAdvice(fl) });
      l2.appendChild(span);
      l2.appendChild(document.createTextNode(' · ' + rv.line2.slice(rv.mark.text.length + 3)));
      var det = h('div', 'details');
      C.planDetailLines(fl, i, cash).forEach(function (line) { det.appendChild(h('div', 'd', line)); });
      add(r, l1, l2, det);
      var toggle = function () { setOpenRow(openKey === key ? null : key); };
      r.addEventListener('click', toggle);
      r.addEventListener('keydown', function (ev) {
        if (ev.target !== r) return;
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); }
      });
      rowEls.push({ el: r, key: key });
      return r;
    }

    function renderPlan(plan, nowS, cash) {
      var s = h('div', 'list');
      var sum = C.planSummary(plan);
      if (!sum) { s.appendChild(h('div', 'empty', C.PLAN_NOTHING)); return s; }
      s.appendChild(h('div', 'plansum', sum));
      s.appendChild(h('div', 'note plannote', C.PLAN_NOTE));
      plan.flights.forEach(function (fl, i) { s.appendChild(renderPlanRow(fl, i, nowS, cash)); });
      return s;
    }

    // The section in Settings, from KSBM_CORE.trackSections (text only, set with textContent). Nothing to show: the section is not there.
    function renderTrackBox(sec) {
      trackBox.textContent = '';
      trackBox.style.display = sec ? '' : 'none';
      if (!sec) return;
      trackBox.appendChild(h('h3', null, sec.title));
      sec.blocks.forEach(function (b) {
        trackBox.appendChild(h('div', 'tt', b.title));
        b.lines.forEach(function (line) { trackBox.appendChild(h('div', 'tl', line)); });
      });
      trackBox.appendChild(h('div', 'note', sec.footer));
    }

    function renderList(list, nowS, cash, sortKey) {
      var s = h('div', 'list');
      if (!list.ranked.length && !list.unknown.length && !list.thin.length) s.appendChild(h('div', 'empty', EMPTY_TEXT));
      list.ranked.forEach(function (en) { s.appendChild(renderRow(en, 'ranked', nowS, cash, sortKey)); });
      if (list.unknown.length) {
        var g = h('div', 'unknown-group');
        g.appendChild(h('h3', null, C.UNKNOWN_GROUP_TITLE));
        list.unknown.forEach(function (en) { g.appendChild(renderRow(en, 'unknown', nowS, cash, sortKey)); });
        s.appendChild(g);
      }
      if (list.thin.length) {
        var t = h('div', 'thin-group');
        t.appendChild(h('h3', null, THIN_TITLE));
        list.thin.forEach(function (en) { t.appendChild(renderRow(en, 'thin', nowS, cash, sortKey)); });
        s.appendChild(t);
      }
      return s;
    }

    /* ctx: { settings:{key, mode, hidden:[keys]}, persistent, message:{text, tone}|null, canRetry }. The method and the item slots on the
     * screen are the ones the panel calculates with (view.method, view.seats): Torn's or the user's own. */
    function render(view, ctx) {
      var tone = view.state === 'OK' ? '' : (view.state === 'NO_DATA' ? 'warn' : 'bad');
      chip.className = 'chip' + (tone ? ' ' + tone : '');
      chip.textContent = view.headline;
      btn.className = 'bm' + (tone ? ' ' + tone : '');
      meta.textContent = view.ageS === null
        ? 'No prices received yet.'
        : METHOD_LABEL[view.method] + ' · ' + view.seats + ' item slots' + (view.source === 'torn' ? ' (from Torn)' : '') + ' · prices ' + C.fmtAge(view.ageS) + ' old'
          + (view.travel.factor !== 1 ? ' · flight times read from Torn' : '') + (view.dropped ? ' · ' + view.dropped + ' unreadable row(s) skipped' : '');
      var text = ctx.message ? ctx.message.text : (view.state === 'STALE' || view.state === 'STATUS' ? view.detail : '');
      msg.textContent = text;
      msg.className = 'msg' + (text ? ' show' : '') + (ctx.message && ctx.message.tone === 'bad' ? ' bad' : '');
      if (text && ctx.canRetry) msg.appendChild(retryBtn);
      keyState.textContent = ctx.settings.key
        ? 'A key is saved' + (ctx.persistent ? '.' : ' for this page only (your script manager gives no storage).')
        : 'No key saved.';
      methodSel.value = view.method;
      if (document.activeElement !== seatsIn && shadow.activeElement !== seatsIn) seatsIn.value = String(view.seats);
      travelNote.textContent = C.travelText(view.travel);
      useTorn.style.display = ctx.settings.mode === 'manual' && view.travel.reading ? '' : 'none';
      var nHidden = ctx.settings.hidden.length;
      hiddenNote.textContent = 'Hidden: ' + nHidden + ' ·';
      showAll.disabled = nHidden === 0;
      if (!ctx.settings.key) settings.open = true;
      planNowS = view.nowS;
      var ps = C.validPlanStart(ctx.settings.planStart), pe = C.validPlanEnd(ctx.settings.planEnd);
      planStartSel.value = ps === 'now' ? 'now' : 'time';
      planEndSel.value = pe === '24h' ? '24h' : 'time';
      if (ps !== 'now') planStartTime.value = ps;
      if (pe !== '24h') planEndTime.value = pe;
      planStartTime.style.display = ps === 'now' ? 'none' : '';
      planEndTime.style.display = pe === '24h' ? 'none' : '';

      var ok = view.state === 'OK';
      filters.classList.toggle('show', ok);
      tabs.classList.toggle('show', ok);
      sorts.classList.toggle('show', ok && view.tab !== 'plan');          // a chain of flights has no sort order
      sortSel.value = view.sort;
      legend.textContent = view.tab === 'plan' ? C.TAP_HINT : C.legendFor(view.sort);
      C.GROUPS.forEach(function (g) {
        var on = g === view.group;
        filterBtns[g].classList.toggle('on', on);
        filterBtns[g].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      C.TABS.forEach(function (t) {
        var on = t === view.tab;
        tabBtns[t].classList.toggle('on', on);
        tabBtns[t].setAttribute('aria-selected', on ? 'true' : 'false');
      });

      lists.textContent = '';
      rowEls = [];
      markEls = [];
      if (ok) {
        lists.appendChild(view.tab === 'plan' ? renderPlan(view.plan, view.nowS, view.cash) : renderList(view.lists[view.tab], view.nowS, view.cash, view.sort));
        setOpenRow(rowEls.some(function (r) { return r.key === openKey; }) ? openKey : null);
      } else {
        openKey = null;
      }
      legend.style.display = ok ? '' : 'none';
      var tr = view.track;
      trackRow.textContent = tr && tr.line ? tr.line : '';
      trackRow.style.display = ok && (view.tab === 'trips' || view.tab === 'plan') && tr && tr.line ? '' : 'none';      // under Best trips and under the Day plan
      renderTrackBox(tr ? tr.sections : null);
    }

    // Redraws the time labels from the advice they already have: a new second, no new data, no reordering.
    function tickMarks(nowS) {
      markEls.forEach(function (m) { paintMark(m, C.timeMark(m.adv, nowS)); });
    }

    return {
      host: host,
      shadow: shadow,
      mount: function () { document.documentElement.appendChild(host); },
      unmount: function () { if (host.parentNode) host.parentNode.removeChild(host); },
      setOpen: function (open) { wrap.classList.toggle('open', !!open); },
      setHidden: function (hidden) { wrap.classList.toggle('hidden', !!hidden); },
      // the box in Torn's sidebar is there: the floating BM button is not shown
      setBoxMode: function (on) { wrap.classList.toggle('nobtn', !!on); },
      // the look of Torn (36-side.js readTheme): the values read from Torn go over the fixed colours, the light set is used in Torn's light mode
      setTheme: function (t) {
        wrap.classList.toggle('light', !t.dark);
        var set = function (name, value) { if (value) wrap.style.setProperty(name, value); else wrap.style.removeProperty(name); };
        set('--font', t.font);
        set('--text', t.text);
        set('--bg', t.bg);
        set('--link', t.link);
        set('--head-bg', t.headBg);
        set('--head-image', t.headImage || 'none');
        set('--head-text', t.headText);
      },
      collapseSettings: function () { settings.open = false; },
      render: render,
      tickMarks: tickMarks
    };
  }

  return { create: create, NOTE: NOTE };
})();

/* ================= KS Black Market — lifecycle =================
 * BOOT -> DETECT -> INITIALIZE -> RENDER -> OBSERVE -> UPDATE -> DISPOSE
 * The script only reads from the KS Black Market worker. No clicks, no navigation, no requests to Torn.
 * It also READS two things from the page the user has open and is looking at (35-page.js): the cash in the sidebar, and on the Travel
 * Agency page the travel method, flight times and item slots. Only while the tab is visible; kept in memory / ksBm.v1.travel; never sent.
 * 0.4.3: it also reads the colours and the font of Torn's own page (36-side.js) so that the panel looks like Torn, and on PC it keeps one small
 * box in Torn's left sidebar with the three best trips (on Torn PDA: one row under Torn's bars with the best trip, when minimized). While the box is shown the script also asks OUR server for new prices: at most once every
 * 5 minutes, only while the tab is visible, and the sign-in (valid 10 minutes) is kept and reused so that it signs in at most once every 10 minutes.
 * The sign-in and the latest answer are kept in the script manager (ksBm.v1.session, ksBm.v1.latestCache), so the box is drawn at once on every page.
 */
(function () {
  'use strict';

  var POLL_MS = 60000;
  var TICK_MS = 1000;              // the little time labels count down on the server's clock, once a second, only while the panel is open
  var CAPTCHA_CHECK_DEBOUNCE_MS = 2000;
  var BOX_FETCH_MS = 300000;       // while the box is shown: new prices when the last answer is this old (the server renews them every 5 minutes)
  var BOX_RETRY_MS = 300000;       // after a failed request: no new try from the box before this has passed
  var SIDE_REFRESH_MS = 30000;     // the box in Torn's sidebar is redrawn from the data it already has (no request), so that old data turns STALE
  var CAPTCHA_SELECTOR = 'iframe[src*="captcha" i],iframe[src*="turnstile" i],iframe[title*="captcha" i],[id*="captcha" i],[class*="captcha" i]';

  // ---- BOOT: never twice on one page
  if (typeof document === 'undefined' || !document.documentElement) return;
  var root = document.documentElement;
  if (root.hasAttribute('data-ks-bm') || document.getElementById('ks-bm-host')) return;
  root.setAttribute('data-ks-bm', KSBM_VERSION);

  var state = {
    open: false, disposed: false, env: null, fetchedAt: 0, message: null, seq: 0, appliedSeq: 0, epoch: 0, inflight: 0,
    retryAt: 0, captcha: false, clockOffsetS: 0, cash: null, travelWatch: null, moneyWatch: null,
    settings: { key: '', method: KSBM_CORE.DEFAULT_METHOD, seats: KSBM_CORE.DEFAULT_SEATS, group: KSBM_CORE.DEFAULT_GROUP, tab: KSBM_CORE.DEFAULT_TAB,
      sort: KSBM_CORE.DEFAULT_SORT, mode: KSBM_CORE.DEFAULT_MODE, travel: null, starred: [], hidden: [], side: 'open',
      planStart: KSBM_CORE.PLAN_START_DEFAULT, planEnd: KSBM_CORE.PLAN_END_DEFAULT },
    timer: null, staleTimer: null, clockTimer: null, captchaTimer: null, lastStart: 0, observer: null,
    side: null, sideTimer: null, lastCode: null, boxRetryAt: 0, boxInflight: false, boxBusy: false
  };
  var ui = null;
  var client = null;

  // ---- DETECT: what the page gives us. Without GM_xmlhttpRequest nothing can be fetched; say so.
  var canFetch = typeof GM_xmlhttpRequest === 'function';

  function now() { return Date.now(); }

  // Time on the server's clock: the local clock plus the difference measured when the last answer came (C5).
  function serverNow() { return KSBM_CORE.serverNowS(state.clockOffsetS, now()); }

  // over (optional): { group, tab, sort } to use instead of the user's choices (the box in Torn's sidebar always shows the best trips by profit per hour)
  function view(over) {
    var elapsed = state.env ? (now() - state.fetchedAt) / 1000 : 0;
    var st = state.settings;
    var o = over || {};
    return KSBM_CORE.buildView(state.env, { method: st.method, seats: st.seats, group: o.group || st.group, tab: o.tab || st.tab, sort: o.sort || st.sort, mode: st.mode,
      travel: st.travel, starred: st.starred, hidden: st.hidden, cash: state.cash, localS: now() / 1000, elapsedS: elapsed, nowS: serverNow(),
      planStart: st.planStart, planEnd: st.planEnd });
  }

  // What is read from Torn's page counts only while the tab is visible and no captcha is shown.
  function pageReadable() { return document.visibilityState === 'visible' && !state.captcha; }

  // The cash is read when the panel is drawn (and when the number changes: see onMoney). Not visible: the last value stays.
  function syncCash() {
    if (!state.moneyWatch || !pageReadable()) return;
    state.moneyWatch.refresh();
    state.cash = state.moneyWatch.value();
  }
  function onMoney(v) {
    state.cash = v;
    if (state.open && !state.disposed) render();
  }
  function onTravelRead(r) {
    if (state.disposed) return;
    state.settings.travel = r;
    KSBM_IO.saveJson('travel', r);
    if (state.open) render();
  }
  // Starts the reading of the Travel Agency page when this is that page. It stops by itself when the page is something else.
  function startTravelWatch() {
    if (state.travelWatch || state.disposed || !KSBM_PAGE.isTravelPage(window.location)) return;
    state.travelWatch = KSBM_PAGE.watchTravel({ doc: document, win: window, now: now, visible: pageReadable, onRead: onTravelRead });
  }
  function stopPageWatchers() {
    if (state.travelWatch) { state.travelWatch.stop(); state.travelWatch = null; }
    if (state.moneyWatch) { state.moneyWatch.stop(); state.moneyWatch = null; }
  }

  // The look of Torn (colours and font of its own page), read only while the tab is visible and no captcha is shown. Not readable: the last look stays.
  function applyTheme() {
    if (!ui || !pageReadable()) return;
    ui.setTheme(KSBM_SIDE.readTheme(document, window));
  }

  // ---- the box in Torn's sidebar (PC only)
  function updateSide() {
    if (!state.side || state.disposed) return;
    state.side.update(KSBM_CORE.sideBox({ hasKey: !!state.settings.key, fetching: state.inflight > 0, failure: state.lastCode,
      view: view({ group: 'all', tab: 'trips', sort: 'profit' }) }));
  }
  function stopSideTimer() {
    if (state.sideTimer) { clearTimeout(state.sideTimer); state.sideTimer = null; }
  }
  function scheduleSide() {
    stopSideTimer();
    if (!state.side || state.disposed) return;
    state.sideTimer = setTimeout(function () { state.sideTimer = null; if (state.side) state.side.ensure(); updateSide(); scheduleSide(); boxTick(); }, SIDE_REFRESH_MS);
  }
  function onSidePresence(present) {
    if (ui) ui.setBoxMode(present);
    if (present) { updateSide(); scheduleSide(); boxTick(); } else stopSideTimer();
  }

  // ---- RENDER
  function render() {
    if (state.disposed || !ui) return;
    syncCash();
    applyTheme();
    var v = view();
    var message = state.message;
    if (!canFetch && !message) message = { text: 'This script manager does not provide GM_xmlhttpRequest, so nothing can be fetched.', tone: 'bad' };
    ui.render(v, {
      settings: state.settings, persistent: KSBM_IO.persistent(), message: message,
      canRetry: !!(state.message && state.message.retry)
    });
    scheduleStale(v);
    scheduleTicks(v);
    updateSide();
  }

  // One timer for the labels, started when the lists are on screen and stopped when the panel closes or the page goes
  // away. Never two at once.
  function scheduleTicks(v) {
    if (!state.open || v.state !== 'OK') { stopTicks(); return; }
    if (state.clockTimer) return;
    // eslint-disable-next-line no-restricted-syntax -- only redraws the labels of the open panel from numbers it already has; no request
    state.clockTimer = setInterval(function () {
      if (state.disposed || !state.open || !ui) { stopTicks(); return; }
      ui.tickMarks(serverNow());
    }, TICK_MS);
  }
  function stopTicks() {
    if (state.clockTimer) { clearInterval(state.clockTimer); state.clockTimer = null; }
  }

  // One timer, only while the panel is open: re-render at the moment the data turns STALE.
  function scheduleStale(v) {
    if (state.staleTimer) { clearTimeout(state.staleTimer); state.staleTimer = null; }
    if (!state.open || v.state !== 'OK' || v.ageS === null) return;
    var wait = (KSBM_CORE.STALE_S - v.ageS) * 1000 + 300;
    if (wait > 0 && wait < 3600000) state.staleTimer = setTimeout(render, wait);
  }

  // ---- the latest answer, kept in the script manager so the next page can draw it at once
  function applyEnv(env, fetchedAt) {
    state.env = env;
    state.fetchedAt = fetchedAt;
    state.clockOffsetS = KSBM_CORE.clockOffsetS(env, fetchedAt);
  }
  function clearCache() { KSBM_IO.saveJson('latestCache', null); }
  // The answer another page of this browser kept, when it is newer than ours (and not older as a file). Not usable: nothing changes.
  async function adoptStoredCache() {
    var c = KSBM_CORE.readCache(await KSBM_IO.loadJson('latestCache'), now());
    if (!c || state.disposed) return false;
    if (state.env && (c.fetchedAt <= state.fetchedAt || c.env.latest.generated_at < state.env.latest.generated_at)) return false;
    applyEnv(c.env, c.fetchedAt);
    return true;
  }

  // ---- UPDATE
  // fromBox: the request is made for the box in Torn's sidebar (the panel is not open). Only one request of the box at a time; a request of the
  // panel does not start while one of the box is on its way (its answer serves the panel too).
  async function fetchNow(fromBox) {
    if (state.disposed || state.captcha || !canFetch) return;
    if (fromBox ? !boxActive() : (!state.open || state.boxInflight)) return;
    var mySeq = ++state.seq;
    var myEpoch = state.epoch;
    state.lastStart = now();
    state.inflight++;
    if (fromBox) state.boxInflight = true;
    updateSide();                                                            // the box says CHECKING while the answer is awaited
    var result;
    try { result = await client.fetchLatest(); } finally { state.inflight--; if (fromBox) state.boxInflight = false; }
    // an answer counts while the panel it was asked for is still open, or while the box is shown (it is our own server's answer either way)
    if (state.disposed || !((myEpoch === state.epoch && state.open) || boxActive())) { updateSide(); return; }
    if (mySeq < state.appliedSeq) return;                                    // a newer answer is already on screen
    if (result.ok && state.env && result.env.latest.generated_at < state.env.latest.generated_at) {      // an older file never replaces a newer one
      state.boxRetryAt = now() + BOX_RETRY_MS;
      render();
      return;
    }
    state.appliedSeq = mySeq;
    if (result.ok) {
      applyEnv(result.env, now());
      state.message = null;
      state.retryAt = 0;
      state.boxRetryAt = 0;
      state.lastCode = null;
      if (result.raw) KSBM_IO.saveJson('latestCache', KSBM_CORE.makeCache(result.raw, result.env, state.fetchedAt));
    } else {
      state.lastCode = result.code;
      state.boxRetryAt = now() + BOX_RETRY_MS;
      if (result.code === 'NO_DATA') { state.message = { text: KSBM_CORE.NO_DATA_TEXT, tone: 'warn' }; }
      else state.message = { text: result.message, tone: result.code === 'BLOCKED' || result.code === 'SERVER' || result.code === 'RETRY' ? 'warn' : 'bad', retry: result.code === 'AUTH' || result.code === 'SERVER' || result.code === 'RETRY' };
      if (result.code === 'BLOCKED') state.retryAt = now() + (result.retryAfterS || 60) * 1000;
      if (result.code === 'KEY_REJECTED' || result.code === 'NOT_MEMBER') {
        state.settings.key = '';          // the client already removed it from storage
        KSBM_IO.save('key', '');
        clearCache();
      }
    }
    render();
  }

  // The box needs new prices: the box is shown, the tab is visible, there is a key, nothing is on its way, the last answer is at least 5 minutes
  // old and the last try did not fail less than 5 minutes ago. Looks first at what another page of this browser has already fetched.
  function boxActive() { return !!state.side && !state.disposed && state.side.present(); }
  async function boxTick() {
    if (!boxActive() || state.boxBusy || state.inflight > 0 || state.captcha || !canFetch) return;
    if (document.visibilityState !== 'visible' || !KSBM_API.validKey(state.settings.key)) return;
    if (state.retryAt > now() || state.boxRetryAt > now()) return;
    state.boxBusy = true;
    try {
      if (await adoptStoredCache()) render();
      if (!boxActive() || state.inflight > 0 || state.captcha || document.visibilityState !== 'visible') return;
      if (state.env && now() - state.fetchedAt < BOX_FETCH_MS) return;
      await fetchNow(true);
    } finally { state.boxBusy = false; }
  }

  function tick(forced) {
    if (state.disposed || !state.open || state.captcha) return;
    if (!forced) {
      if (document.visibilityState !== 'visible') return;           // only while the tab is visible
      if (state.inflight > 0) return;
      if (state.retryAt > now()) return;
    }
    fetchNow();
  }

  function startTimer() {
    stopTimer();
    // eslint-disable-next-line no-restricted-syntax -- the only poll: our own worker, only while the panel is open and the tab is visible
    state.timer = setInterval(function () { tick(false); }, POLL_MS);
  }
  function stopTimer() {
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    if (state.staleTimer) { clearTimeout(state.staleTimer); state.staleTimer = null; }
  }

  function setOpen(open) {
    if (state.disposed || state.open === open) return;
    state.open = open;
    state.epoch++;                                  // answers to requests from before this moment are ignored
    ui.setOpen(open);
    if (open) {
      checkCaptcha();
      render();
      startTimer();
      tick(true);
    } else {
      stopTimer();
      stopTicks();
    }
  }

  // ---- OBSERVE
  // An element counts as a captcha only if it is SHOWN: it has a box on the page and is not display:none or
  // visibility:hidden. A hidden element that merely has "captcha" in its class or id must never hide our button.
  // If the browser cannot tell, it counts as shown (pausing is the safe side).
  function isShown(el) {
    try {
      if (!el.getClientRects || el.getClientRects().length === 0) return false;
      var cs = window.getComputedStyle(el);
      return !cs || (cs.display !== 'none' && cs.visibility !== 'hidden');
    } catch (e) { return true; }
  }
  function checkCaptcha() {
    var present = false;
    try {                                              // only whether a shown one exists; never touched
      var found = document.querySelectorAll(CAPTCHA_SELECTOR);
      for (var i = 0; i < found.length && !present; i++) present = isShown(found[i]);
    } catch (e) { present = false; }
    if (present === state.captcha) return;
    state.captcha = present;
    ui.setHidden(present);                              // pause our own UI while a captcha is shown
    if (!present && state.open) { render(); tick(true); }
  }
  function scheduleCaptchaCheck() {
    if (state.captchaTimer || state.disposed) return;
    state.captchaTimer = setTimeout(function () { state.captchaTimer = null; checkCaptcha(); }, CAPTCHA_CHECK_DEBOUNCE_MS);
  }
  function onVisibility() {
    if (state.disposed) return;
    if (document.visibilityState === 'visible' && state.travelWatch) state.travelWatch.refresh();
    if (document.visibilityState === 'visible') { applyTheme(); if (state.side) { state.side.ensure(); updateSide(); boxTick(); } }
    if (!state.open) return;
    checkCaptcha();
    if (document.visibilityState === 'visible') {
      render();
      if (!state.captcha && now() - state.lastStart >= POLL_MS) tick(true);
    }
  }

  // ---- DISPOSE
  // pagehide with persisted=true: the page goes into the browser's back/forward cache and may come back. The panel
  // closes and the timers stop (no work while frozen), but the script and its button stay, so going back finds them.
  // pagehide with persisted=false: the page is really going away; take everything down.
  function onPageHide(e) {
    if (state.disposed) return;
    if (e && e.persisted) {
      setOpen(false);
      if (state.captchaTimer) { clearTimeout(state.captchaTimer); state.captchaTimer = null; }
      return;
    }
    dispose();
  }
  function onPageShow(e) {
    if (state.disposed || !(e && e.persisted)) return;
    checkCaptcha();
    if (state.travelWatch) state.travelWatch.refresh();
  }
  function dispose() {
    if (state.disposed) return;
    state.disposed = true;
    state.epoch++;
    stopTimer();
    stopTicks();
    if (state.captchaTimer) { clearTimeout(state.captchaTimer); state.captchaTimer = null; }
    if (state.observer) { state.observer.disconnect(); state.observer = null; }
    stopSideTimer();
    if (state.side) { state.side.destroy(); state.side = null; }
    stopPageWatchers();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    if (ui) ui.unmount();
    root.removeAttribute('data-ks-bm');
  }

  // The method and item slots the panel calculates with right now (Torn's reading or the saved values).
  function currentTravel() {
    var st = state.settings;
    return KSBM_CORE.resolveTravel({ mode: st.mode, method: st.method, seats: st.seats, travel: st.travel, localS: now() / 1000 }, null);
  }
  function goManual(method, seats) {
    var st = state.settings;
    st.method = KSBM_CORE.validMethod(method);
    st.seats = KSBM_CORE.clampSeats(seats);
    st.mode = 'manual';
    KSBM_IO.save('method', st.method);
    KSBM_IO.save('seats', st.seats);
    KSBM_IO.save('mode', 'manual');
  }

  // ---- INITIALIZE
  async function init() {
    state.settings = await KSBM_IO.loadSettings();
    if (state.disposed) return;
    client = KSBM_API.createClient({
      post: KSBM_IO.post,
      getKey: function () { return state.settings.key; },
      forgetKey: function () { state.settings.key = ''; KSBM_IO.save('key', ''); clearCache(); },
      loadSession: function () { return KSBM_IO.loadJson('session'); },
      saveSession: function (s) { KSBM_IO.saveJson('session', s); },
      now: now
    });
    ui = KSBM_UI.create(KSBM_PLATFORM, {
      onToggle: setOpen,
      onSaveKey: function (text) {
        var k = String(text || '').trim();
        if (!KSBM_API.validKey(k)) {
          state.message = { text: 'That does not look like a Torn key: it should be 16 letters and digits.', tone: 'bad' };
          render();
          return;
        }
        state.settings.key = k;
        KSBM_IO.save('key', k);
        client.unblock();
        ui.collapseSettings();
        state.message = null;
        state.retryAt = 0;
        render();
        tick(true);
      },
      onRemoveKey: function () {
        state.settings.key = '';
        KSBM_IO.save('key', '');
        client.reset();
        clearCache();
        state.env = null;
        state.message = { text: 'The saved key was removed.', tone: 'warn' };
        render();
      },
      // Picking a travel method or item slots yourself means "Manual": the values the panel used a moment ago (Torn's or yours) become yours.
      onMethod: function (m) { var cur = currentTravel(); goManual(m, cur.seats); render(); },
      onSeats: function (n) { var cur = currentTravel(); goManual(cur.method, n); render(); },
      onSort: function (k) { state.settings.sort = KSBM_CORE.validSort(k); KSBM_IO.save('sort', state.settings.sort); render(); },
      onUseTorn: function () { state.settings.mode = 'torn'; KSBM_IO.save('mode', 'torn'); render(); },
      onStar: function (key) {
        var st = state.settings;
        st.starred = KSBM_CORE.hasKey(st.starred, key) ? KSBM_CORE.removeKey(st.starred, key) : KSBM_CORE.addKey(st.starred, key);
        KSBM_IO.saveJson('starred', st.starred);
        render();
      },
      onHide: function (key) { state.settings.hidden = KSBM_CORE.addKey(state.settings.hidden, key); KSBM_IO.saveJson('hidden', state.settings.hidden); render(); },
      onShowAll: function () { state.settings.hidden = []; KSBM_IO.saveJson('hidden', []); render(); },
      onGroup: function (g) { state.settings.group = KSBM_CORE.validGroup(g); KSBM_IO.save('group', state.settings.group); render(); },
      onTab: function (t) { state.settings.tab = KSBM_CORE.validTab(t); KSBM_IO.save('tab', state.settings.tab); render(); },
      onPlanStart: function (v) { state.settings.planStart = KSBM_CORE.validPlanStart(v); KSBM_IO.save('planStart', state.settings.planStart); render(); },
      onPlanEnd: function (v) { state.settings.planEnd = KSBM_CORE.validPlanEnd(v); KSBM_IO.save('planEnd', state.settings.planEnd); render(); },
      onRetry: function () { client.reset(); state.retryAt = 0; tick(true); }
    });
    // the latest answer of an earlier page (only with a key): drawn at once, with its real age
    if (KSBM_API.validKey(state.settings.key)) {
      var stored = await KSBM_IO.loadJson('latestCache');
      if (state.disposed) return;
      if (stored !== null) {
        var c = KSBM_CORE.readCache(stored, now());
        if (c) applyEnv(c.env, c.fetchedAt); else clearCache();             // not readable (other format, from the future): removed
      } else if (await KSBM_IO.hasValue('latestCache')) {
        clearCache();                                                       // damaged text: removed
      }
    }
    ui.mount();
    if (KSBM_PLATFORM !== 'PC') {                                            // Torn's sidebar is hidden on a phone: one row under Torn's bars instead
      state.side = KSBM_DOCK.create({ doc: document, win: window, onOpen: function () { setOpen(true); }, onPresence: onSidePresence });
      if (state.side.present()) { updateSide(); scheduleSide(); boxTick(); }   // (the callback ran before state.side was set)
    } else {
      state.side = KSBM_SIDE.create({
        doc: document, win: window,
        onOpen: function () { setOpen(true); },
        onFold: function (collapsed) { state.settings.side = collapsed ? 'closed' : 'open'; KSBM_IO.save('side', state.settings.side); },
        onPresence: onSidePresence
      });
      state.side.setCollapsed(state.settings.side === 'closed');
      if (state.side.present()) { updateSide(); scheduleSide(); boxTick(); }   // (the callback ran before state.side was set)
    }
    state.moneyWatch = KSBM_PAGE.watchMoney({ doc: document, visible: pageReadable, onChange: onMoney });
    render();
    startTravelWatch();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    try {
      state.observer = new MutationObserver(scheduleCaptchaCheck);
      // also attributes: a captcha that is already in the page can become visible by a style or class change
      state.observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    } catch (e) { state.observer = null; }
    checkCaptcha();
  }

  try { window.__ksBlackMarket = { version: KSBM_VERSION, platform: KSBM_PLATFORM, dispose: dispose }; } catch (e) { /* sandbox without window */ }
  init().catch(function () { dispose(); });
})();

})();
