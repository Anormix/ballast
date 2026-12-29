// Explanations for the switches whose name is not enough. Each has a small
// "before and after" drawing: [x, y, width, height, colour, corner radius].
// Colours: "l" faint, "m" grey, "a" accent.

const frame = [0, 0, 100, 64, "l", 6];
const card = [[10, 8, 80, 36, "m", 4], [10, 49, 62, 4, "m", 2], [10, 56, 40, 3, "m", 1]];
const rows = (count) => Array.from({ length: count }, (_, i) => [10, 8 + i * 9, 56, 4, "m", 2]);

const TIPS = {
  clean: {
    text: "Hides extra buttons, filter chips and the glow around the player, and adds space between videos.",
    before: [frame, [8, 10, 26, 10, "a", 5], [37, 10, 26, 10, "a", 5], [66, 10, 26, 10, "a", 5],
      [8, 24, 26, 10, "a", 5], [37, 24, 26, 10, "a", 5], [66, 24, 26, 10, "a", 5], [8, 42, 84, 14, "m", 4]],
    after: [frame, [8, 12, 26, 10, "m", 5], [37, 12, 26, 10, "m", 5], [8, 38, 84, 14, "m", 4]],
  },
  frames: {
    text: "Swaps the uploaded thumbnail for a real picture from the middle of the video.",
    before: [frame, [30, 10, 30, 30, "a", 15], [39, 27, 12, 9, "l", 4], [68, 10, 7, 24, "a", 3],
      [68, 38, 7, 7, "a", 3], [10, 50, 80, 8, "a", 2]],
    after: [frame, [66, 10, 14, 14, "m", 7], [8, 38, 50, 20, "m", 10], [40, 30, 52, 28, "m", 14]],
  },
  noHoverBg: {
    text: "Removes the coloured card and text tint that appear when the pointer is over a video.",
    before: [[0, 0, 100, 64, "a", 8], ...card, [80, 48, 12, 12, "a", 6]],
    after: [frame, ...card],
  },
  extras: {
    text: "Hides the More section (Premium, Music, Kids, Gaming and so on) and the footer links.",
    before: [frame, ...rows(3), [10, 35, 56, 4, "a", 2], [10, 44, 56, 4, "a", 2], [10, 53, 56, 4, "a", 2]],
    after: [frame, ...rows(3)],
  },
  endcards: {
    text: "Hides the video and subscribe boxes that cover the last seconds of a video.",
    before: [frame, [10, 10, 34, 22, "a", 3], [56, 10, 34, 22, "a", 3], [40, 40, 18, 18, "a", 9]],
    after: [frame],
  },
  endscreen: {
    text: "Hides the wall of suggested videos and the Up next countdown when a video ends.",
    before: [frame, ...[8, 37, 66].flatMap((x) => [[x, 10, 26, 20, "a", 3], [x, 34, 26, 20, "a", 3]])],
    after: [frame, [40, 22, 20, 20, "m", 10]],
  },
};

function drawing({ before, after }) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 232 64");
  svg.setAttribute("aria-hidden", "true");
  const add = (tag, attributes) => {
    const el = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    svg.append(el);
  };
  for (const [shapes, offset] of [[before, 0], [after, 132]]) {
    for (const [x, y, width, height, colour, rx] of shapes) {
      add("rect", { x: x + offset, y, width, height, rx, class: colour });
    }
  }
  add("path", { d: "M108 32h16M119 27l5 5l-5 5" });
  return svg;
}
