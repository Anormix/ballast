// Shared by the content script and the popup.

// Chrome calls the extension API "chrome"; Firefox also offers "browser".
globalThis.browser ??= globalThis.chrome;

// Your donation page, e.g. "https://buymeacoffee.com/yourname". Hidden if empty.
const SUPPORT_URL = "https://buymeacoffee.com/velizarstanev";

const REPO_URL = "https://github.com/Anormix/ballast";
const SITE_URL = "https://anormix.github.io/ballast/";

// Shorts are not listed: they are always blocked, on purpose, even when the
// extension is switched off.
// To add a switch: add it here, then add its rule to content.css (or code).
const SETTINGS = [
  { group: "Whole site", section: "Look", key: "bw", label: "Black and white mode", value: false },
  { group: "Whole site", section: "Look", key: "clean", label: "Cleaner look", value: true },
  { group: "Whole site", section: "Look", key: "classicFont", label: "Classic font (Roboto)", value: true },
  { group: "Whole site", section: "Look", key: "grayAvatars", label: "Monochrome profile pictures", value: false },
  { group: "Whole site", section: "Thumbnails", key: "frames", label: "Video frames as thumbnails", value: true },
  { group: "Whole site", section: "Thumbnails", key: "grayThumbs", label: "Monochrome thumbnails", value: false },
  { group: "Whole site", section: "Thumbnails", key: "noHoverBg", label: "No hover highlight on videos", value: true },
  { group: "Whole site", section: "Thumbnails", key: "thumbnails", label: "Hide thumbnails", value: false },
  { group: "Whole site", section: "Thumbnails", key: "previews", label: "No video preview on hover", value: true },
  { group: "Whole site", section: "Top bar and sidebar", key: "notifications", label: "Hide notification bell", value: false },
  { group: "Whole site", section: "Top bar and sidebar", key: "subscriptions", label: "Hide subscriptions", value: false },
  { group: "Whole site", section: "Top bar and sidebar", key: "extras", label: "Hide extra sidebar links", value: true },
  { group: "Whole site", section: "Numbers", key: "hideViews", label: "Hide view counts", value: false },
  { group: "Whole site", section: "Numbers", key: "hideLikes", label: "Hide like counts", value: false },
  { group: "Whole site", section: "Numbers", key: "hideSubs", label: "Hide subscriber counts", value: false },
  { group: "Home and feeds", section: "", key: "home", label: "Hide home feed", value: false },
  { group: "Home and feeds", section: "", key: "dense", label: "Custom grid size", value: true },
  { group: "Home and feeds", section: "", key: "perRow", label: "Videos per row", value: 5, min: 2, max: 8 },
  { group: "Video page", section: "Below the video", key: "title", label: "Hide title", value: false },
  { group: "Video page", section: "Below the video", key: "channel", label: "Hide channel and subscribe", value: false },
  { group: "Video page", section: "Below the video", key: "actions", label: "Hide like and share buttons", value: false },
  { group: "Video page", section: "Below the video", key: "description", label: "Hide description", value: false },
  { group: "Video page", section: "Below the video", key: "comments", label: "Hide comments", value: false },
  { group: "Video page", section: "Beside the video", key: "related", label: "Hide recommended videos", value: false },
  { group: "Video page", section: "Beside the video", key: "center", label: "Centre video without recommendations", value: true },
  { group: "Video page", section: "Beside the video", key: "chat", label: "Hide live chat", value: false },
  { group: "Video player", section: "", key: "autoplay", label: "Turn off autoplay", value: false },
  { group: "Video player", section: "", key: "endcards", label: "Hide end cards", value: false },
  { group: "Video player", section: "", key: "endscreen", label: "Hide end-of-video suggestions", value: false },
];

const DEFAULTS = Object.fromEntries(SETTINGS.map((s) => [s.key, s.value]));

// The profiles everyone starts with. "preset" is applied on top of DEFAULTS;
// changes made in the menu are saved per profile under "profile:<id>".
const PROFILES = {
  focused: {
    label: "Ultra focused", about: "Search only. No feeds, comments or autoplay.",
    preset: {
      home: true, subscriptions: true, notifications: true, comments: true, chat: true,
      related: true, endcards: true, endscreen: true, autoplay: true,
    },
  },
  balanced: { label: "Balanced", about: "Your everyday setup.", preset: {} },
  relaxed: { label: "Relaxed", about: "Quieter thumbnails, sidebar extras shown.", preset: { extras: false, previews: false } },
};

// The lock only guards the menu: it adds friction before anything is loosened.
// "stored.lock" is { mode: "wait" | "type" | "timed", until, then }.
function activeLock(stored, now = Date.now()) {
  const { mode = "none", until = 0, then = "none" } = stored.lock ?? {};
  if (mode !== "timed") return { mode, until: 0 };
  return until > now ? { mode, until } : { mode: then, until: 0 };
}

// Does going from "before" to "after" need to get past the lock? Only turning
// the whole extension off does, or weakening the lock so that it can be.
function loosens(before, after, now = Date.now()) {
  const lock = activeLock(before, now);
  const next = activeLock(after, now);
  const longerTimer = next.mode === "timed" && next.until > lock.until;
  if (lock.mode !== "none" && !longerTimer && (lock.mode !== next.mode || lock.until !== next.until)) return true;
  return before.enabled !== false && after.enabled === false;
}

// Schedule rules look like { profile, days: [0 (Sunday) to 6], from: "09:00", to: "17:00" }.
// A "to" earlier than "from" runs past midnight.
function inRule({ days, from, to }, date) {
  const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const now = date.getHours() * 60 + date.getMinutes();
  const day = date.getDay();
  const start = minutes(from);
  const end = minutes(to);
  if (start === end) return days.includes(day);
  if (start < end) return days.includes(day) && now >= start && now < end;
  return (days.includes(day) && now >= start) || (days.includes((day + 6) % 7) && now < end);
}

// The local date, for the daily limit.
function today(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

// Turns everything in storage into the state to show.
function resolve(stored, date = new Date()) {
  // "profileList" appears once someone adds, renames or deletes a profile.
  const list = stored.profileList
    ?? Object.entries(PROFILES).map(([id, { label }]) => ({ id, label }));
  const has = (id) => list.some((p) => p.id === id);
  const chosen = has(stored.profile) ? stored.profile : has("balanced") ? "balanced" : list[0].id;
  // A running schedule wins over the profile picked by hand.
  const scheduled = (stored.schedule ?? []).find((rule) => has(rule.profile) && inRule(rule, date));
  let active = scheduled?.profile ?? chosen;
  // A profile can have its own minutes per day. Once they are used up, its
  // "then" profile takes over, or YouTube stops ("stop").
  const used = stored.usage?.day === today(date) ? stored.usage.profiles ?? {} : {};
  const spent = [];
  let out = false;
  const isSpent = (id) => stored.budgets?.[id]?.minutes && (used[id] ?? 0) >= stored.budgets[id].minutes * 60;
  // Once any budget is used up, picking another profile by hand (or by
  // schedule) does not get around it: that budget's "then" still applies.
  if (!isSpent(active)) active = list.find((p) => isSpent(p.id))?.id ?? active;
  while (isSpent(active)) {
    spent.push(active);
    const { then } = stored.budgets[active];
    if (!has(then) || spent.includes(then)) {
      out = true;
      break;
    }
    active = then;
  }
  // Before profiles, switches were saved one by one. They carry into Balanced.
  const legacy = active === "balanced"
    ? Object.fromEntries(Object.keys(DEFAULTS).filter((k) => k in stored).map((k) => [k, stored[k]]))
    : {};
  const values = { ...DEFAULTS, ...PROFILES[active]?.preset, ...legacy, ...stored[`profile:${active}`] };
  // "offPages" holds the menu pages switched off as a whole. Their switches keep
  // their positions in "values" but do nothing in "applied".
  const applied = { ...values };
  for (const { group, key } of SETTINGS) {
    if (values.offPages?.includes(group) && typeof applied[key] === "boolean") applied[key] = false;
  }
  return { enabled: stored.enabled !== false, list, active, scheduled, spent, out, values, applied };
}
