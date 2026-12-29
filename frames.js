// Swaps uploaded thumbnails for a frame from the video. YouTube already makes
// three per video (hq1-hq3.jpg), so no outside service is involved.
const THUMBNAIL = /^https:\/\/i\d?\.ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\/(?:(?:mq|hq|sd|maxres)?default|hq720)\w*\.(?:jpg|webp)/;

const picks = new Map(); // video id -> frame number, so a picture stays put
let framesOn = false;

function swap(img) {
  const id = framesOn && img.src.match(THUMBNAIL)?.[1];
  if (!id || img.src === img.dataset.ballastFailed) return;
  if (!picks.has(id)) picks.set(id, 1 + Math.floor(Math.random() * 3));

  const original = img.src;
  const frame = `https://i.ytimg.com/vi/${id}/hq${picks.get(id)}.jpg`;
  img.dataset.ballastOriginal = original;
  img.dataset.ballastFrame = frame;
  // Some videos (live streams, very new uploads) have no frames. YouTube then
  // sends a 120px grey placeholder, so go back to the uploaded thumbnail.
  img.addEventListener("load", () => {
    if (img.src === frame && img.naturalWidth <= 120) restore(img, true);
  }, { once: true });
  img.src = frame;
}

function restore(img, failed = false) {
  if (img.src !== img.dataset.ballastFrame) return; // YouTube reused the element.
  if (failed) img.dataset.ballastFailed = img.dataset.ballastOriginal;
  img.src = img.dataset.ballastOriginal;
}

function setFrames(on) {
  framesOn = on;
  for (const img of document.querySelectorAll("img")) {
    if (on) swap(img);
    else if (img.dataset.ballastFrame) restore(img);
  }
}

new MutationObserver((mutations) => {
  for (const { type, target, addedNodes } of mutations) {
    if (type === "attributes" && target.nodeName === "IMG") swap(target);
    for (const node of addedNodes) {
      if (node.nodeName === "IMG") swap(node);
      else node.querySelectorAll?.("img").forEach(swap);
    }
  }
}).observe(document.documentElement, {
  subtree: true,
  childList: true,
  attributes: true,
  attributeFilter: ["src"],
});
