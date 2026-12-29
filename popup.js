const $ = (id) => document.getElementById(id);

// Sidebar pages: the groups in settings.js, then Profiles.
const PAGES = {
  "Whole site": ["Applies everywhere on YouTube", "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"],
  "Home and feeds": ["What you see before you pick a video", "M4 11l8-7l8 7v9h-5v-6h-6v6H4z"],
  "Video page": ["Everything around the video", "M4 5h16v14H4zM4 15h16"],
  "Video player": ["Playback and the end of a video", "M7 5l12 7l-12 7z"],
  Profiles: ["Your switches are saved to the profile in use", "M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M5 20c0-4 3-6 7-6s7 2 7 6"],
  Time: ["Limits, breaks and schedules", "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3 2"],
  Lock: ["Make it harder to give in", "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3"],
  About: ["Ballast and where to find it", "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 11v6M12 7.5v.01"],
};
const THEMES = {
  // A half-filled circle, a sun and a moon.
  auto: ["Match the browser", "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 3v18M12 7l5 0M12 12h9M12 17h5"],
  light: ["Light", "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"],
  dark: ["Dark", "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"],
};
let stored = {};
let tab = "Whole site";

// Every change goes through here, so the lock cannot be walked around.
function save(changes, removed = []) {
  const next = { ...stored, ...changes };
  for (const key of removed) delete next[key];
  const commit = () => {
    stored = next;
    browser.storage.local.set(changes);
    if (removed.length) browser.storage.local.remove(removed);
    render();
  };
  const lock = activeLock(stored);
  if (lock.mode === "none" || !loosens(stored, next)) commit();
  else gate(lock, commit);
}

const until = (time) => new Date(time).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });
const WAIT_SECONDS = 30;
const SENTENCE = "I am choosing to be distracted";

// Asks for the friction the user picked, then runs "commit".
function gate(lock, commit) {
  let timer;
  const box = make("dialog");
  const cancel = button({ className: "cancel", textContent: lock.mode === "timed" ? "OK" : "Keep it on" }, () => box.close());
  const confirm = button({ className: "confirm", textContent: "Turn off", disabled: true }, () => {
    box.close();
    commit();
  });
  const body = [];

  if (lock.mode === "timed") {
    body.push(make("h2", { textContent: "Locked" }),
      make("p", { textContent: `You locked Ballast until ${until(lock.until)}. You can still change the other switches.` }));
  } else if (lock.mode === "wait") {
    let left = WAIT_SECONDS;
    const count = make("strong", { className: "count", textContent: left });
    body.push(make("h2", { textContent: "Still want to?" }),
      make("p", { textContent: "Give it a moment. The button unlocks when the countdown ends." }), count);
    timer = setInterval(() => {
      count.textContent = --left;
      if (left > 0) return;
      clearInterval(timer);
      confirm.disabled = false;
    }, 1000);
  } else {
    const input = make("input", { type: "text", ariaLabel: "Sentence", autocomplete: "off" });
    input.addEventListener("input", () => {
      confirm.disabled = input.value.trim().toLowerCase() !== SENTENCE.toLowerCase();
    });
    input.addEventListener("paste", (e) => e.preventDefault());
    body.push(make("h2", { textContent: "Still want to?" }),
      make("p", { textContent: `Type: ${SENTENCE}` }), input);
  }

  box.append(...body, make("div", { className: "actions" }, cancel, ...(lock.mode === "timed" ? [] : [confirm])));
  box.addEventListener("close", () => {
    clearInterval(timer);
    box.remove();
  });
  box.setAttribute("aria-label", "Confirm turning the extension off");
  document.body.append(box);
  box.showModal();
}

function lockPage() {
  const lock = activeLock(stored);
  const timed = lock.mode === "timed";
  const modes = [
    ["none", "No lock", "The extension turns off right away"],
    ["wait", `Wait ${WAIT_SECONDS} seconds`, "A countdown before the extension turns off"],
    ["type", "Type a sentence", "Write it out before the extension turns off"],
  ].map(([mode, label, hint]) => {
    const el = button({ className: "row", disabled: timed }, () => save({ lock: { mode } }),
      text(label, hint), make("span", { className: "radio" }));
    el.setAttribute("role", "radio");
    el.setAttribute("aria-checked", lock.mode === mode);
    return el;
  });

  const durations = [["15 minutes", 15], ["1 hour", 60], ["1 day", 1440], ["1 week", 10080]].map(([label, minutes]) => {
    const end = Date.now() + minutes * 60000;
    const action = make("span", { className: "use", textContent: "Lock" });
    // There is no undo, so ask with a second click.
    const el = button({ className: "row", disabled: timed && end <= lock.until }, () => {
      if (action.textContent === "Lock") {
        action.textContent = "Click again";
        return;
      }
      save({ lock: { mode: "timed", until: end, then: timed ? stored.lock.then : lock.mode } });
    }, text(label), action);
    return el;
  });

  return [
    make("h2", { textContent: "Before turning the extension off" }),
    make("section", {}, ...modes),
    make("h2", { textContent: timed ? `Locked until ${until(lock.until)}` : "Lock for a while, with no undo" }),
    make("section", {}, ...durations),
    make("p", { className: "note", textContent: "The lock covers only the extension's own on switch: your browser can still disable or remove any extension." }),
  ];
}

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

function button(props, onClick, ...children) {
  const el = make("button", { type: "button", ...props }, ...children);
  el.addEventListener("click", onClick);
  return el;
}

function icon(path) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const line = document.createElementNS(ns, "path");
  line.setAttribute("d", path);
  svg.append(line);
  return svg;
}

// A label with a short explanation under it.
function text(label, hint) {
  return make("span", { className: "text" }, make("span", { textContent: label }),
    ...(hint ? [make("small", { textContent: hint })] : []));
}

function change(values) {
  const id = `profile:${resolve(stored).active}`;
  save({ [id]: { ...stored[id], ...values } });
}

function hideTip() {
  $("tip")?.remove();
}

// An "i" that explains a switch on hover, keyboard focus or click.
function infoButton(label, tip) {
  const el = button({ className: "info", textContent: "i", ariaLabel: `What "${label}" does` }, () => show());
  const show = () => {
    hideTip();
    const box = make("div", { id: "tip", role: "tooltip" }, drawing(tip), make("p", { textContent: tip.text }));
    document.body.append(box);
    const at = el.getBoundingClientRect();
    const below = at.bottom + 8;
    box.style.top = `${below + box.offsetHeight < innerHeight ? below : at.top - 8 - box.offsetHeight}px`;
    box.style.left = `${Math.min(at.left - 40, innerWidth - box.offsetWidth - 12)}px`;
    el.setAttribute("aria-describedby", "tip");
  };
  el.addEventListener("mouseenter", show);
  el.addEventListener("focus", show);
  el.addEventListener("mouseleave", hideTip);
  el.addEventListener("blur", hideTip);
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !$("tip")) return;
    e.preventDefault();
    hideTip();
  });
  return el;
}

function settingRow({ key, label, min, max }, values) {
  if (!max) {
    const el = button({ className: "row" }, () => change({ [key]: !values[key] }),
      text(label), make("span", { className: "switch" }));
    el.setAttribute("role", "switch");
    el.setAttribute("aria-checked", values[key]);
    return TIPS[key] ? make("div", { className: "wrap" }, el, infoButton(label, TIPS[key])) : el;
  }
  const step = (by, symbol, name) => {
    const next = values[key] + by;
    return button({ className: "step", textContent: symbol, ariaLabel: name, disabled: next < min || next > max },
      () => change({ [key]: next, dense: true }));
  };
  return make("div", { className: "row" }, text(label), make("span", { className: "stepper" },
    step(-1, "−", "Fewer videos per row"), make("output", { textContent: values[key] }), step(1, "+", "More videos per row")));
}

function settingsPage(values) {
  const rows = SETTINGS.filter((s) => s.group === tab);
  const off = values.offPages ?? [];
  const on = !off.includes(tab);

  // Switches this one page off, keeping the positions of its switches.
  const page = tab;
  const master = button({ className: "row" },
    () => change({ offPages: on ? [...off, page] : off.filter((p) => p !== page) }),
    text(`${page} switches`, on ? "Turns off only what is on this page" : "Off. Nothing on this page applies"),
    make("span", { className: "switch" }));
  master.setAttribute("role", "switch");
  master.setAttribute("aria-checked", on);

  return [
    make("section", { className: "page-switch" }, master),
    make("div", { className: on ? "" : "off" }, ...[...new Set(rows.map((s) => s.section))].flatMap((section) => [
      ...(section ? [make("h2", { textContent: section })] : []),
      make("section", {}, ...rows.filter((s) => s.section === section).map((s) => settingRow(s, values))),
    ])),
  ];
}

function profilesPage({ list, active, values }) {
  const cards = list.map(({ id, label }) => {
    const name = make("input", { type: "text", value: label, maxLength: 30, ariaLabel: "Profile name" });
    name.addEventListener("change", () => {
      const next = name.value.trim() || label;
      save({ profileList: list.map((p) => (p.id === id ? { id, label: next } : p)) });
    });

    const use = button({ className: "use", textContent: id === active ? "In use" : "Use", disabled: id === active },
      () => save({ profile: id }));

    // Firefox closes popups that open confirm(), so ask with a second click.
    const remove = button({ className: "remove", textContent: "Delete", disabled: list.length === 1 || (stored.enabled !== false && !!stored.budgets?.[id]?.minutes) }, () => {
      if (remove.textContent === "Delete") {
        remove.textContent = "Click again";
        return;
      }
      save({ profileList: list.filter((p) => p.id !== id) }, [`profile:${id}`]);
    });

    const about = make("small", { textContent: resolve(stored).spent.includes(id) ? "Time used up for today." : PROFILES[id]?.about ?? "Your own setup." });
    return make("div", { className: id === active ? "card active" : "card" },
      make("div", { className: "text" }, name, about), use, remove);
  });

  // A new profile starts as a copy of the one in use.
  const add = button({ className: "add", textContent: "New profile" }, () => {
    const id = `p${Date.now()}`;
    save({
      profileList: [...list, { id, label: `Profile ${list.length + 1}` }],
      [`profile:${id}`]: { ...values },
      profile: id,
    });
  });

  const { scheduled } = resolve(stored);
  const note = scheduled
    ? [make("p", { className: "note", textContent: `A schedule is in charge until ${scheduled.to}. A profile picked here takes over afterwards.` })]
    : [];
  if (resolve(stored).spent.length) {
    note.push(make("p", { className: "note", textContent: "A time budget is used up, so picking another profile takes effect tomorrow." }));
  }
  return [...note, ...cards, add];
}

const LIMITS = [0, 15, 30, 45, 60, 90, 120, 180, 240];
const BREAKS = [0, 10, 20, 30, 45, 60];
const DAYS = [[1, "Mo", "Monday"], [2, "Tu", "Tuesday"], [3, "We", "Wednesday"], [4, "Th", "Thursday"],
  [5, "Fr", "Friday"], [6, "Sa", "Saturday"], [0, "Su", "Sunday"]];

const duration = (minutes) => {
  if (!minutes) return "Off";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return !hours ? `${rest}m` : rest ? `${hours}h ${rest}m` : `${hours}h`;
};

// Reads "45", "45m", "2h", "1h 30" or "off". Returns null for anything else.
function parseMinutes(typed) {
  const value = typed.trim().toLowerCase();
  if (value === "" || value === "off") return 0;
  const match = value.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+)\s*(?:m|min)?)?$/);
  if (!match) return null;
  return Math.min(1440, Math.round(Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0)));
}

// A field for any number of minutes. Calls "set" with the new value.
function minutesField(label, current, set) {
  const field = make("input", { type: "text", className: "minutes", value: duration(current), maxLength: 8,
    ariaLabel: `${label}, in minutes`, title: "Type your own, like 25 or 1h 30" });
  field.addEventListener("focus", () => field.select());
  field.addEventListener("keydown", (e) => e.key === "Enter" && field.blur());
  field.addEventListener("change", () => {
    const next = parseMinutes(field.value);
    if (next === null) field.value = duration(current);
    else set(next);
  });
  return field;
}

// A row with - and + for common values, and a field for any other.
function minutesRow(label, key, choices) {
  const current = stored[key] ?? 0;
  const lower = choices.filter((c) => c < current).pop();
  const higher = choices.find((c) => c > current);
  const step = (next, symbol, name) => button(
    { className: "step", textContent: symbol, ariaLabel: `${name} ${label.toLowerCase()}`, disabled: next === undefined },
    () => save({ [key]: next }));

  const field = minutesField(label, current, (next) => save({ [key]: next }));

  return make("div", { className: "row" }, text(label), make("span", { className: "stepper" },
    step(lower, "−", "Shorter"), field, step(higher, "+", "Longer")));
}

// Minutes per day for one profile, and what happens after them.
function budgetRow({ id, label }, list) {
  const budget = stored.budgets?.[id] ?? { minutes: 0, then: "stop" };
  const set = (changes) => save({ budgets: { ...stored.budgets, [id]: { ...budget, ...changes } } });

  // Changing a budget means turning the extension off first, past the lock.
  const fixed = stored.enabled !== false;
  const then = make("select", { ariaLabel: `After ${label}`, disabled: fixed || !budget.minutes },
    ...[...list.filter((p) => p.id !== id), { id: "stop", label: "Stop YouTube" }]
      .map((p) => make("option", { value: p.id, textContent: p.id === "stop" ? p.label : `Then ${p.label}`, selected: p.id === budget.then })));
  then.addEventListener("change", () => set({ then: then.value }));

  const seconds = stored.usage?.day === today() ? stored.usage.profiles?.[id] ?? 0 : 0;
  return make("div", { className: "row" },
    text(label, budget.minutes ? `${Math.round(seconds / 60)} of ${budget.minutes} minutes used` : ""),
    make("span", { className: "stepper" },
      Object.assign(minutesField(`${label} time per day`, budget.minutes, (minutes) => set({ minutes })), { disabled: fixed }), then));
}

function showLeftRow() {
  const on = stored.showLeft ?? true;
  const el = button({ className: "row" }, () => save({ showLeft: !on }),
    text("Show time left on YouTube"), make("span", { className: "switch" }));
  el.setAttribute("role", "switch");
  el.setAttribute("aria-checked", on);
  return el;
}

function ruleCard(rule, index, list) {
  const rules = stored.schedule;
  // Typing a time must not redraw the page under the cursor.
  const update = (changes, redraw = true) => {
    const schedule = stored.schedule.map((r, i) => (i === index ? { ...r, ...changes } : r));
    if (redraw) return save({ schedule });
    stored.schedule = schedule;
    browser.storage.local.set({ schedule });
  };

  const profile = make("select", { ariaLabel: "Profile to use" },
    ...list.map(({ id, label }) => make("option", { value: id, textContent: label, selected: id === rule.profile })));
  profile.addEventListener("change", () => update({ profile: profile.value }));

  const time = (key, label) => {
    const input = make("input", { type: "time", value: rule[key], ariaLabel: label, required: true });
    input.addEventListener("change", () => input.value && update({ [key]: input.value }, false));
    return input;
  };

  const days = DAYS.map(([day, short, name]) => {
    const on = rule.days.includes(day);
    const el = button({ className: "day", textContent: short, ariaLabel: name },
      () => update({ days: on ? rule.days.filter((d) => d !== day) : [...rule.days, day] }));
    el.setAttribute("aria-pressed", on);
    return el;
  });

  return make("div", { className: "rule" },
    make("div", { className: "line" }, profile, time("from", "Starts at"), make("span", { textContent: "to" }), time("to", "Ends at"),
      button({ className: "remove", textContent: "Remove" }, () => save({ schedule: rules.filter((_, i) => i !== index) }))),
    make("div", { className: "line" }, ...days));
}

function timePage({ list }) {
  const rules = stored.schedule ?? [];
  const seconds = stored.usage?.day === today() ? stored.usage.seconds : 0;
  const add = button({ className: "add", textContent: "Add a schedule" }, () => {
    const profile = list.some((p) => p.id === "focused") ? "focused" : list[0].id;
    save({ schedule: [...rules, { profile, days: [1, 2, 3, 4, 5], from: "09:00", to: "17:00" }] });
  });
  return [
    make("h2", { textContent: "Watching" }),
    make("section", {}, minutesRow("Daily limit", "limit", LIMITS), minutesRow("Remind me to take a break", "breakEvery", BREAKS), showLeftRow()),
    make("p", { className: "note", textContent: `On YouTube today: ${Math.round(seconds / 60)} minutes.`
      + (stored.limit ? ` Left: ${Math.max(0, Math.ceil(stored.limit - seconds / 60))}.` : "") }),
    make("h2", { textContent: "Time per profile, each day" }),
    make("section", {}, ...list.map((profile) => budgetRow(profile, list))),
    make("p", { className: "note", textContent: stored.enabled !== false
      ? "To change these, turn the extension off first."
      : "Click a time and type one, such as 30. Off means no limit for that profile. Turn the extension back on when done." }),
    make("h2", { textContent: "Use a profile at set times" }),
    ...rules.map((rule, index) => ruleCard(rule, index, list)),
    add,
  ];
}

function aboutPage() {
  const { name, version } = browser.runtime.getManifest();
  const link = (label, hint, href) =>
    make("a", { className: "row", href, target: "_blank", rel: "noopener" },
      text(label, hint), make("span", { textContent: "↗", ariaHidden: "true" }));

  return [
    make("section", { className: "hero" },
      make("img", { src: "icons/ballast-96.png", alt: "", width: 56, height: 56 }),
      make("strong", { textContent: name }),
      make("small", { textContent: `Version ${version} · GPL-3.0 license` }),
      make("small", { textContent: "Built in the Netherlands, Europe" }),
      make("small", { textContent: "No data collection. Not affiliated with YouTube or Google." })),
    make("section", {},
      link("Website", "What Ballast does", SITE_URL),
      link("GitHub", "Read the code", REPO_URL),
      link("Privacy", "What is stored and where", `${SITE_URL}privacy.html`),
      link("Report a problem", "Something slipped through", `${REPO_URL}/issues`)),
      ...(SUPPORT_URL
      ? [make("a", { className: "coffee", href: SUPPORT_URL, target: "_blank", rel: "noopener" },
          make("img", { src: "icons/bmc-button.png", alt: "Buy me a coffee", height: 44 }))]
      : []),
  ];
}

function render() {
  const focusable = () => [...document.querySelectorAll("button, input, select, a")];
  const focused = focusable().indexOf(document.activeElement);
  hideTip();
  const state = resolve(stored);
  const theme = stored.theme ?? "auto";

  if (theme === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;

  $("tabs").replaceChildren(...Object.entries(PAGES).map(([name, [, path]]) => {
    const el = button({}, () => {
      tab = name;
      $("page").scrollTop = 0;
      render();
    }, icon(path), name);
    if (state.values.offPages?.includes(name)) el.append(make("small", { textContent: "Off" }));
    el.setAttribute("aria-pressed", name === tab);
    return el;
  }));

  $("themes").replaceChildren(...Object.entries(THEMES).map(([mode, [name, path]]) => {
    const el = button({ title: name, ariaLabel: name }, () => save({ theme: mode }), icon(path));
    el.setAttribute("aria-pressed", mode === theme);
    return el;
  }));

  $("profile-name").textContent = state.list.find((p) => p.id === state.active).label;
  $("profile").firstElementChild.textContent = state.spent.length ? "Profile (time used up)" : state.scheduled ? "Profile (scheduled)" : "Profile";
  $("title").textContent = tab;
  $("subtitle").textContent = state.enabled || tab === "Time" ? PAGES[tab][0] : "Switched off";
  $("enabled-label").textContent = state.enabled ? "Extension on" : "Extension off";
  $("enabled").setAttribute("aria-checked", state.enabled);

  // Rebuilding the page must not jump the scroll position.
  const scroll = $("page").scrollTop;
  $("page").classList.toggle("off", !state.enabled && tab !== "About" && tab !== "Lock" && tab !== "Time");
  const page = tab === "About" ? aboutPage() : tab === "Lock" ? lockPage() : tab === "Time" ? timePage(state) : tab === "Profiles" ? profilesPage(state) : settingsPage(state.values);
  $("page").replaceChildren(...page);
  $("page").scrollTop = scroll;
  if (focused >= 0) focusable()[focused]?.focus({ preventScroll: true });
  hideTip();
}

$("enabled").addEventListener("click", () => save({ enabled: !resolve(stored).enabled }));
$("profile").addEventListener("click", () => {
  tab = "Profiles";
  render();
});

browser.storage.local.get(null).then((all) => {
  stored = all;
  render();
});
