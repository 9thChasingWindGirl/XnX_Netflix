# XnX Player — New UI Prototype Guide

Scope: a replacement front-end prototype. This document defines only page responsibilities, navigation relationships, required interactions, and data contracts. It does not define design systems, colors, typography, or visual themes.

---

## 1. Navigation

Primary navigation order: **Home → Discover → Library → Calendar → Addons → Settings**.

Secondary entries:

- Search is entered from the navigation bar.
- Details are entered from movie/series items and have two states: sidecard and full.
- The Player is entered from a play action in Details or a stream row, and is full screen.
- Media source configuration is entered from Discover; addon management from the primary "Addons" entry; some built-in addons are configured on a dedicated associated page.
- Onboarding appears when no user profile exists or login is required.
- Unmatched routes fall back to 404.

Preserve only the relative order, entry hierarchy, and back behavior. Do not bind literal path strings: the program side determines actual routes when the UI is merged.

---

## 2. Page responsibilities

### Home

Informational content page: spotlight carousel, playlists from data sources, and continue watching. Content comes from data sources; it is not required to be a real local library, and no item is guaranteed to have a playable stream.

- A movie item can trigger a cross-library stream lookup; when a matching stream exists, the item can be played.
- When no stream matches, keep the informational display; do not fabricate streams.

### Discover

A poster wall of real media libraries. Items all come from configured media sources; **every item has streams and is playable**.

- Media source/catalog selection: chooses which source or catalog to browse — the content-origin dimension.
- Filters: narrow within the selected catalog by type, genre, keyword, etc. — the content-filtering dimension.
- These are separate features. Present and operate them independently; do not merge them into one filter group.
- A selected item opens a sidecard preview; the media source configuration entry is always available on this page.

### Library

A cross-library collection of stream favorites: items are movies/series the user collected from different media sources, for convenient cross-library collecting and replay. It is not a "local files library". It works without login; login is only for cross-device sync.

- Supports type filtering, sorting, and search.
- Empty state guides the user to add a media source or log in for sync.

### Calendar

Organizes movie/series updates by year and month, with table, list, day-detail, and episode views.

- Most library titles are already released/finished or currently airing, so their relation to the calendar is weak; they are not the primary source.
- The main interaction comes from Home: subscribe upcoming/unreleased movies and ongoing/unfinished or not-yet-aired series to the Calendar.
- Works without login; do not reserve an empty column when there are no subscriptions.

### Search

Keyword input returning movie/series results across media sources; item interactions match Discover.

### Details (two states)

The same metadata and play entry must support both states:

- **sidecard**: a preview card opened over the source page, preserving current-page context; shows synopsis, primary actions, episode list, and stream list.
- **full**: full-screen detail page with large background art and complete synopsis, cast, and tags; the right side hosts the episode and stream panels.

Each episode row contains a thumbnail, number/title, release date, and watched/progress markers; season selection, episode search, and mark-as-watched are supported. Movies go directly to the stream list.

### Addons

Addon management; a media source addon is only one category. **Addons are not media sources.**

- Only later-installed official/third-party addons can be installed, uninstalled, or configured here.
- Built-in addons generally cannot be uninstalled or configured here; if configuration is needed, a dedicated associated page provides the entry.
- The media source configuration entry stays on Discover and is not replaced here.
- Presented as a card grid with brand and function glyphs; no addon-sharing entry.
- Media source types: local files, magnet, Emby, Jellyfin, Plex, WebDAV, OpenList.
- A local source configures the movie directory and series directory separately; both are scanned; series are grouped by show into episode lists.
- A magnet source offers the download-component installer and a recheck entry.

### Settings

Grouped into Preferences, Device, Account, and Help:

- Preferences: interface, player, third-party integrations.
- Device: playback/video output settings, cache, and data-source export.
- Account: login/registration and cross-device sync.
- Help: shortcuts, diagnostics, help and about.

### Onboarding

Login/registration form and password-reset entry.

### Player

Full-screen playback with control bar, menus for subtitles/audio tracks/speed/episodes/casting/statistics, buffering and error states, and a next-episode prompt.

### 404

Fallback page for unmatched routes.

---

## 3. Global components and interactions

- Content display: poster cards, horizontal content rows, continue-watching items, episode rows (thumbnail + title + date + progress/watched), image loading and placeholders.
- Overlays: filter sheet, media source configuration dialog, addon details dialog, context menu, notices and error states.
- Controls: buttons, text inputs, search box, toggle, segmented control, slider, dropdown, multiselect.
- Global capabilities: platform external linking (`openExternal`, uses the system browser in the shell), gamepad/arrow-key spatial navigation, refresh after configuration changes, and empty-state handling.

---

## 4. Data contracts

- Media sources are installed through `transportUrl`, with configuration encoded as `ipc://xnx/<kind>/<base64url(config)>/manifest.json` and written to `addons` in the profile.
- Home movie items support cross-library stream lookup; a play entry appears only when a stream matches.
- Episode items provide a `thumbnail` field; show a placeholder icon when missing, and never hide the episode because of it.
- Play requests enter the Player from Details or stream actions; external player calls return an openable link.
- Usable without login: Home, Discover, Library, Calendar, Search, Details, Player; account capabilities are only for sync.

---

## 5. External links

- Real link in Settings / Help: QQ community `https://qm.qq.com/q/ysUSBmCAdW`.
- Do not copy other external links from the old frontend. Do not hard-code legacy auth, terms, share, or download URLs; define them with the new product.
