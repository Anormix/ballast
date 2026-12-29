// Daily time limit, time per profile, break reminders and scheduled profiles. Runs beside
// content.js, which provides load() and shownProfile.

const TICK = 5; // seconds

function stopScreen(kind, minutes, names) {
  if (document.getElementById("ballast-stop")?.dataset.kind === kind) return;
  document.getElementById("ballast-stop")?.remove();
  if (!kind) return;

  const box = document.createElement("div");
  box.id = "ballast-stop";
  box.dataset.kind = kind;
  box.setAttribute("role", "alertdialog");
  box.setAttribute("aria-label", "Ballast");
  const title = document.createElement("h1");
  const note = document.createElement("p");
  box.append(title, note);

  if (kind === "handover" || kind === "spent") {
    title.textContent = `Your ${names.from} time is used up`;
    note.textContent = kind === "spent" ? "That was your YouTube for today." : `You can carry on with the ${names.to} profile.`;
    if (kind === "handover") {
      const go = document.createElement("button");
      go.type = "button";
      go.textContent = `Continue in ${names.to}`;
      go.addEventListener("click", async () => {
        const { usage } = await browser.storage.local.get("usage");
        await browser.storage.local.set({ usage: { ...usage, notice: null } });
        box.remove();
      });
      box.append(go);
    }
  } else if (kind === "limit") {
    title.textContent = "That's your YouTube for today";
    note.textContent = `You reached your daily limit of ${minutes} minutes.`;
  } else {
    title.textContent = "Time for a break";
    note.textContent = `You have been watching for ${minutes} minutes. Look away, stretch, drink some water.`;
    const go = document.createElement("button");
    go.type = "button";
    let left = 30;
    go.disabled = true;
    go.textContent = `Continue in ${left}`;
    const timer = setInterval(() => {
      go.textContent = `Continue in ${--left}`;
      if (left > 0 && go.isConnected) return;
      clearInterval(timer);
      go.disabled = false;
      go.textContent = "Continue";
    }, 1000);
    go.addEventListener("click", async () => {
      const { usage } = await browser.storage.local.get("usage");
      await browser.storage.local.set({ usage: { ...usage, sinceBreak: 0 } });
      box.remove();
    });
    box.append(go);
  }

  if (document.fullscreenElement) document.exitFullscreen();
  document.documentElement.append(box);
  for (const video of document.querySelectorAll("video")) video.pause();
}

// A quiet "23 min left" in YouTube's top bar. No seconds, on purpose.
function showTimeLeft(seconds) {
  const bar = document.querySelector("ytd-masthead #end");
  let label = document.getElementById("ballast-left");
  if (seconds === null || !bar) return label?.remove();
  if (!label) {
    label = document.createElement("span");
    label.id = "ballast-left";
  }
  if (label.parentElement !== bar) bar.prepend(label);
  const minutes = Math.ceil(seconds / 60);
  label.textContent = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m left` : `${minutes} min left`;
}

async function tick(counting = true) {
  const stored = await browser.storage.local.get(null);
  let state = resolve(stored);

  const now = Date.now();
  const day = today();
  const usage = stored.usage?.day === day ? stored.usage : { day, seconds: 0, sinceBreak: 0, last: 0 };
  const playing = [...document.querySelectorAll("video")].some((v) => !v.paused);
  const watching = document.visibilityState === "visible" && (document.hasFocus() || playing);
  const blocked = document.getElementById("ballast-stop");

  // "last" is shared, so two open windows do not count the same seconds twice.
  if (counting && watching && !blocked && now - usage.last >= (TICK - 1) * 1000) {
    if (now - usage.last > 5 * 60000) usage.sinceBreak = 0; // Being away is a break.
    usage.seconds += TICK;
    usage.sinceBreak += TICK;
    usage.last = now;
    usage.profiles = { ...usage.profiles, [state.active]: (usage.profiles?.[state.active] ?? 0) + TICK };
    const after = resolve({ ...stored, usage });
    if (after.active !== state.active) usage.notice = { from: state.active, to: after.active };
    state = after;
    await browser.storage.local.set({ usage });
  }
  // A schedule started or ended, or a profile ran out of time.
  if (state.active !== shownProfile) load();

  const { limit = 0, breakEvery = 0, showLeft = true } = stored;
  const nameOf = (id) => state.list.find((p) => p.id === id)?.label ?? "";
  // The label shows whichever runs out first: the day or the profile.
  const own = stored.budgets?.[state.active]?.minutes;
  const left = [
    ...(limit ? [limit * 60 - usage.seconds] : []),
    ...(own ? [own * 60 - (usage.profiles?.[state.active] ?? 0)] : []),
  ];
  showTimeLeft(state.enabled && showLeft && left.length ? Math.max(0, Math.min(...left)) : null);
  if (!state.enabled) stopScreen(null);
  else if (limit && usage.seconds >= limit * 60) stopScreen("limit", limit);
  else if (state.out) stopScreen("spent", 0, { from: nameOf(state.spent.at(-1)) });
  else if (usage.notice) stopScreen("handover", 0, { from: nameOf(usage.notice.from), to: nameOf(usage.notice.to) });
  else if (breakEvery && usage.sinceBreak >= breakEvery * 60) stopScreen("break", breakEvery);
  else stopScreen(null);
}

// Keyboard shortcuts must not restart the video behind the stop screen.
document.addEventListener("play", (e) => {
  if (document.getElementById("ballast-stop")) e.target.pause?.();
}, true);

setInterval(tick, TICK * 1000);
tick(false);
browser.storage.onChanged.addListener((changes) => {
  if ("limit" in changes || "breakEvery" in changes || "showLeft" in changes || "budgets" in changes || "profile" in changes || "enabled" in changes) tick(false);
});
