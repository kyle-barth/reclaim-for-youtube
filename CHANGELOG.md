# Changelog

## 1.2.2 (2026-12-22)

- **Quiet guide now removes the whole "More" group** in YouTube's December menu, as it did with the
  old Explore and "More from YouTube" sections. The "More" heading, YouTube Labs and Memberships go
  with the rest, so the menu is just Home, Shorts, Subscriptions and your own sections.
- The safety guard is wider: no section or group holding Home, Subscriptions, You, History,
  playlists or Shorts is ever hidden whole. In a layout like that, only the promo entries go.
- Tests: a guard fixture (a group with a core entry stays) and a live check of the whole-group rule.

## 1.2.1 (2026-12-18)

- **Fixed: the whole left menu disappeared with Quiet guide on.** YouTube's December guide no longer
  gives Explore and "More from YouTube" sections of their own: it folds them into a "More" group
  inside the main section, next to Home and Subscriptions, so hiding "the section with the Explore
  links" hid the entire menu. Quiet guide now hides those entries one by one in the new layout
  (Premium, YouTube Music, YouTube Kids, Movies & TV, Gaming, Podcasts, Playables, and the Music and
  Live topic channels inside that group). Home, Shorts, Subscriptions, YouTube Labs and Memberships
  stay. The classic layout is handled as before.
  - A section holding Home, Subscriptions, You or History is never hidden whole any more, so if
    YouTube merges sections again only the listed entries can go, never the menu.
- Tests: a fixture of the merged guide, captured from the live site, and 2 new fixture tests. The
  live canaries accept either layout and check that Home and Subscriptions stay visible.

## 1.2.0 (2026-12-09)

- **New: Hide featured sections on Home** (on by default, in the popup under Browsing). The shelves
  YouTube slips between your Home videos, such as "Get more from memberships", Playables games, news
  and posts, are removed in every Home mode, including *YouTube default*. Single tiles badged "YouTube
  featured" go too, on Home, Subscriptions and Up next. Hooks are tag names and a badge style, so
  every UI language matches.
  - Shorts shelves still follow the Shorts setting, and the "history is off" nudge still follows
    *Hide promo pop-ups and banners*.
  - Search and channel pages are left alone, apart from YouTube's own brand shelf.
- *First page only* on Home now only stops endless scrolling. Removing the injected sections moved to
  the new setting, so the two can be combined freely.
- Tests: a fixture built from markup captured on a signed-in account, 7 new fixture tests and a
  signed-in check.

## 1.1.0 (2026-12-02)

- **New: Frame thumbnails** (on by default, in the popup under Browsing). Video thumbnails are
  replaced with a frame from the video itself, so you see the video, not the clickbait. It uses
  the frame stills YouTube generates on its own image server: `hq720_1.jpg` for HD videos, then
  `hq1.jpg` (about a quarter of the way in). If neither exists, the original thumbnail comes back.
  Frames at an exact time such as 30s need a per-video signature that feed pages don't carry, so
  frame 1 is the earliest one available without extra requests.
  - Also covers YouTube's A/B-test thumbnail variants (`hqdefault_custom_N`).
  - Shorts art, live thumbnails, chapter frames, avatars, ads and the player are never touched.
  - Swaps happen before the original is painted, survive lazy loading and recycled tiles, and stop
    if YouTube keeps putting its thumbnail back. Switching the setting off restores the exact
    original image.
- Tests: the fixture suite now runs fully offline, because outside requests are refused by the
  local fixture server. 15 new tests cover the frame fallback chain, and a live test confirms real
  frames load.

## 1.0.2 (2026-11-19)

- **Fixed: the "Experiencing interruptions?" popup is hidden again.** YouTube now shows it as a
  snackbar (`snackbar-container > snackbar-view-model`), with only the text and no help link, so the
  previous hooks never matched. The snackbar is hidden while it shows this message, along with its
  container so nothing invisible is left blocking clicks. New snackbars are caught before they are
  painted, so the popup never flashes. Other snackbars, such as "Saved to Watch later", still appear.
  Confirmed on a real affected account.
- The text match now accepts any whitespace between the words, including the no-break spaces YouTube
  sometimes uses.
- New fixture tests reproduce the captured markup, and a live canary checks that the snackbar host
  still exists.

## 1.0.1 (2026-11-19)

- Hide the screen-reader copy of the "Experiencing interruptions?" message (`yt-ephemeral-actions`).
  This turned out not to be the visible popup; 1.0.2 has the real fix.

## 1.0.0 (2026-11-19)

First release:
- Hide the "Experiencing interruptions?" popup.
- Shorts only in the Shorts tab, or removed entirely.
- Chronological Subscriptions.
- Plus ten further features: home and Up next feeds that end after the first page, dimmed watched
  videos, search results only, a quiet left menu, a nag scrubber, autoplay off, a clear player, no
  hover previews, original audio, and clean links.
