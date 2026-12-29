<div align="center">

<img src="icons/ballast-128.png" alt="Ballast logo" width="96" height="96">

# Ballast

**YouTube, without the pull.**

_Ballast is the weight that keeps a ship steady._

One extension that blocks Shorts, quietens the page and lets you decide what YouTube shows you.

![Version](https://img.shields.io/badge/version-1.0.0-1d6a7a)
![Firefox](https://img.shields.io/badge/Firefox-140%2B-1d6a7a)
![Chrome](https://img.shields.io/badge/Chrome-Manifest%20V3-1d6a7a)
![License](https://img.shields.io/badge/license-GPL--3.0-1d6a7a)
![Data collected](https://img.shields.io/badge/data%20collected-none-1d6a7a)

[Features](#features) · [Install](#install) · [Profiles](#profiles) · [Privacy](#privacy) · [Contributing](CONTRIBUTING.md)

</div>

---

## Why

YouTube is useful. The feed around it is built to keep you there. Ballast
replaces the usual pile of single-purpose extensions (one for Shorts, one for
thumbnails, one for comments) with a single menu.

## Screenshots

<p align="center"><img src="docs/img/menu-light.png" alt="The Ballast menu" width="560"></p>

_Screenshot: YouTube before and after. Coming soon._

## Features

**Shorts are always blocked**, even when the extension is switched off. Shorts
links open as normal videos, and shelves, tabs and sidebar entries are hidden.

| Area | What you can change |
| --- | --- |
| **Look** | Black and white mode, cleaner layout, the classic Roboto font, monochrome profile pictures |
| **Thumbnails** | Real video frames instead of uploaded thumbnails, monochrome or hidden thumbnails, no hover preview or highlight |
| **Top bar and sidebar** | Hide the notification bell, subscriptions and extra links |
| **Home and feeds** | Hide the home feed, choose 2 to 8 videos per row |
| **Video page** | Hide the title, channel, buttons, description, comments, live chat and recommendations |
| **Numbers** | Hide view, like and subscriber counts |
| **Time** | A daily limit, minutes per profile with a fallback, break reminders, and profiles that switch on a schedule |
| **Video player** | Turn off autoplay, hide end cards and end-of-video suggestions |

An optional lock adds friction before the whole extension can be turned off: a 30-second
wait, a sentence to type, or a timed lock.

The menu has a master switch, editable profiles, and light, dark and automatic themes.

## Install

Store listings are not available yet. Install from source:

```bash
git clone https://github.com/Anormix/ballast.git
```

**Firefox 140 or newer**

1. Open `about:debugging#/runtime/this-firefox`.
2. Choose **Load Temporary Add-on**.
3. Pick `manifest.json`. The add-on stays until you close Firefox.

**Chrome**

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and pick the `ballast` folder.

Then refresh any YouTube tabs that were already open.

## Profiles

| Profile | What it does |
| --- | --- |
| **Ultra focused** | Search and watch. No home feed, subscriptions, recommendations, comments, chat, end screens or autoplay. |
| **Balanced** | Quieter thumbnails and layout, with your feeds and comments intact. |
| **Relaxed** | Like Balanced, with sidebar extras and hover previews back. |

Every profile is editable, and you can create, rename and delete your own.

## Privacy

Ballast collects nothing. Settings stay in your browser's extension storage.
It runs only on `www.youtube.com`. See [PRIVACY.md](PRIVACY.md).

## Development

No dependencies and no build step for local use: edit, reload the extension, refresh YouTube.

| File | Purpose |
| --- | --- |
| `settings.js` | Every switch and profile, in one list |
| `content.css` | What gets hidden or restyled |
| `content.js`, `frames.js` | Shorts blocking, autoplay, thumbnail frames |
| `popup.html`, `popup.js`, `popup.css` | The menu |
| `build.py` | Packages for the Firefox and Chrome stores (Python 3) |

```bash
python build.py
```

## Roadmap

- [ ] Default playback speed and quality
- [ ] Block channels and keywords
- [ ] Firefox and Chrome store listings

## Support

Ballast is free. If it helps you, you can
buy me a coffee:

<a href="https://buymeacoffee.com/velizarstanev"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="48"></a>

## License

Ballast contributors. [GNU GPL v3](LICENSE) or later. Ballast is not affiliated with or endorsed by YouTube or Google.
