/*
 * Frame thumbnails: show a frame from the video instead of its (often clickbait) thumbnail.
 *
 * YouTube auto-generates frame stills for every video on its own image server:
 *   https://i.ytimg.com/vi/<id>/hq1.jpg      480x360, roughly a quarter of the way in (all videos)
 *   https://i.ytimg.com/vi/<id>/hq720_1.jpg  1280x720, the same frame (HD videos only)
 * Frames at an exact time (e.g. 30s) exist too, but only with a per-video signature YouTube
 * doesn't put on feed pages, so frame 1 is the earliest one available without extra requests.
 *
 * Only landscape video thumbnails are swapped (default/mq/hq/sd/maxres/hq720 and YouTube's
 * A/B-test "_custom_N" variants). Untouched: Shorts' vertical art (oar*), live thumbnails,
 * chapter frames, avatars, anything inside the player or hover preview.
 *
 * Fallback chain on a load error: hq720_1 -> hq1 -> the original thumbnail (never retried for
 * that video). The original src is kept on the element so switching off restores it exactly.
 * Swaps happen synchronously from the shared observer (childList + src attribute), before paint.
 * No request goes anywhere but i.ytimg.com, which the page uses for thumbnails anyway.
 */
(function () {
  'use strict';
  const R = globalThis.Reclaim;
  const ORIG = 'data-rfy-thumb-orig'; // the thumbnail URL YouTube set
  const STEP = 'data-rfy-thumb-step'; // 'hd' | 'sd' while a frame is shown, 'failed' if none exists
  const THUMB = /^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/([A-Za-z0-9_-]{11})\/(default|mqdefault|hqdefault|sddefault|maxresdefault|hq720)(?:_custom_\d{1,2})?\.(?:jpg|webp)(?:[?#]|$)/;
  const FRAME = /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/(?:hq720_1|hq1)\.jpg$/;
  const CANDIDATES = 'img[src*="i.ytimg.com/vi"]';
  const EXCLUDE = '#movie_player, ytd-video-preview';
  const HD = new Set(['hq720', 'maxresdefault', 'sddefault']);
  const MAX_SWAPS = 4; // if YouTube keeps putting the same thumbnail back, stop arguing
  const swaps = new WeakMap(); // img -> { orig, count }

  function frameUrl(id, hd) {
    return `https://i.ytimg.com/vi/${id}/${hd ? 'hq720_1' : 'hq1'}.jpg`;
  }

  function apply(img) {
    if (!R.on('frameThumbnails')) return;
    const src = img.getAttribute('src') || '';
    if (FRAME.test(src)) return; // already showing a frame
    if (img.getAttribute(STEP) === 'failed' && img.getAttribute(ORIG) === src) return; // no frame for this video
    const m = THUMB.exec(src);
    if (!m || img.closest(EXCLUDE)) return;

    const seen = swaps.get(img);
    if (seen && seen.orig === src) {
      if (++seen.count > MAX_SWAPS) return;
    } else {
      swaps.set(img, { orig: src, count: 1 }); // new video (or a recycled tile)
    }
    const hd = HD.has(m[2]);
    img.setAttribute(ORIG, src);
    img.setAttribute(STEP, hd ? 'hd' : 'sd');
    img.setAttribute('src', frameUrl(m[1], hd));
  }

  function onError(event) {
    const img = event.target;
    if (!img || img.tagName !== 'IMG' || !img.hasAttribute(ORIG)) return;
    if (!FRAME.test(img.getAttribute('src') || '')) return; // not our frame failing
    const orig = img.getAttribute(ORIG);
    const m = THUMB.exec(orig);
    if (img.getAttribute(STEP) === 'hd' && m) {
      img.setAttribute(STEP, 'sd');
      img.setAttribute('src', frameUrl(m[1], false));
      return;
    }
    img.setAttribute(STEP, 'failed');
    img.setAttribute('src', orig); // no frame exists: the original thumbnail it is
  }

  function restoreAll() {
    for (const img of document.querySelectorAll(`img[${ORIG}]`)) {
      if (FRAME.test(img.getAttribute('src') || '')) img.setAttribute('src', img.getAttribute(ORIG));
      img.removeAttribute(ORIG);
      img.removeAttribute(STEP);
    }
  }

  function applyWithin(node) {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG') apply(node);
    else for (const img of node.querySelectorAll(CANDIDATES)) apply(img);
  }

  R.register({
    id: 'thumbnails',

    init() {
      document.addEventListener('error', onError, true); // image errors don't bubble; capture does
    },

    update(state, prev) {
      const was = prev.enabled && prev.frameThumbnails;
      if (was && !R.on('frameThumbnails')) restoreAll();
    },

    // Synchronous, from the shared observer: swap before the original is painted.
    mutations(records) {
      if (!R.on('frameThumbnails')) return;
      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.attributeName === 'src' && record.target.tagName === 'IMG') apply(record.target);
        } else {
          for (const node of record.addedNodes) applyWithin(node);
        }
      }
    },

    // Backstop: images already on the page, and after the setting is switched on.
    scan() {
      if (!R.on('frameThumbnails')) return;
      for (const img of document.querySelectorAll(CANDIDATES)) apply(img);
    },
  });
})();
