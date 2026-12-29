// Mirrors each setting onto <html> as a "ballast-<key>" class; content.css does the hiding.
let settings = { ...DEFAULTS };

// Marks counts that have no element of their own. Feeds with a play icon are
// handled by content.css; these text matches cover English layouts.
function tagCounts() {
  if (!settings.hideViews && !settings.hideSubs) return;
  for (const el of document.querySelectorAll(".ytContentMetadataViewModelMetadataText")) {
    const text = el.getAttribute("aria-label") || el.textContent;
    el.classList.toggle("ballast-count-views", /\d.*\b(views?|watching)\b/i.test(text));
    el.classList.toggle("ballast-count-subs", /\d.*\bsubscribers?\b/i.test(text));
  }
}

function apply() {
  for (const [key, value] of Object.entries(settings)) {
    if (typeof value === "boolean") document.documentElement.classList.toggle(`ballast-${key}`, value);
  }
  document.documentElement.style.setProperty("--ballast-per-row", settings.perRow);
  setFrames(settings.frames);
  stopAutoplay();
}

// Never shows the Shorts player: one Short opens as a normal video, the feed
// goes home, and a channel's Shorts tab goes back to the channel.
function blockShorts(url = location.href) {
  const { pathname } = new URL(url, location.origin);
  const video = pathname.match(/^\/shorts\/([\w-]+)/);
  const channelTab = pathname.match(/^(\/(?:@[^/]+|(?:channel|c|user)\/[^/]+))\/shorts/);

  if (video) location.replace(`/watch?v=${video[1]}`);
  else if (/^\/shorts\/?$/.test(pathname)) location.replace("/");
  else if (channelTab) location.replace(channelTab[1]);
}

// The "Shorts" filter button above search results can only be found by its text.
// YouTube reuses these buttons, so set the class both ways.
function hideShortsChips() {
  for (const chip of document.querySelectorAll("yt-chip-cloud-chip-renderer")) {
    chip.classList.toggle("ballast-shorts-chip", chip.textContent.trim() === "Shorts");
  }
}

// Switches off the player's own autoplay toggle if it is on.
function stopAutoplay() {
  if (!settings.autoplay) return;
  const toggle = document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]');
  toggle?.closest("button")?.click();
}

// Hover previews: hidden by content.css, and paused here so nothing plays unseen.
document.addEventListener("play", (e) => {
  if (settings.previews && e.target.closest?.("ytd-video-preview, #video-preview")) e.target.pause();
}, true);

blockShorts();
apply(); // Defaults first, so hidden things don't flash while storage loads.

// Switched off means every setting is false. Saved choices are left alone.
let shownProfile;

function load() {
  browser.storage.local.get(null).then((stored) => {
    const { enabled, active, applied: values } = resolve(stored);
    shownProfile = active;
    settings = enabled ? values : Object.fromEntries(Object.keys(values).map((k) => [k, false]));
    apply();
    // The grid and player only re-measure themselves on resize.
    window.dispatchEvent(new Event("resize"));
  });
}

load();
// Watch time is saved every few seconds and changes nothing on the page.
browser.storage.onChanged.addListener((changes) => {
  if (Object.keys(changes).some((key) => key !== "usage")) load();
});

// YouTube changes pages without reloading, and builds the player late.
document.addEventListener("yt-navigate-start", (e) => e.detail?.url && blockShorts(e.detail.url));
document.addEventListener("yt-navigate-finish", () => {
  blockShorts();
  apply();
});
window.addEventListener("popstate", () => blockShorts());
setInterval(() => {
  blockShorts(); // Safety net in case YouTube renames its events.
  stopAutoplay();
  hideShortsChips();
  tagCounts();
  document.documentElement.style.setProperty("--ballast-per-row", settings.perRow);
}, 500);
