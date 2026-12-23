// Charts made of dots on a line of points or percentages, shared by several pages.

// Round steps (1, 2 or 5 × 10ⁿ) giving at most about five gridlines.
function niceStep(range) {
  const rough = Math.max(range, 4) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((n) => n * power).find((step) => step >= rough);
}

// A scale that covers some values: where each goes, in %, and its round marks.
function dotScale(values) {
  const step = niceStep(Math.max(...values) - Math.min(...values));
  const low = Math.floor(Math.min(...values) / step) * step;
  const high = Math.max(Math.ceil(Math.max(...values) / step) * step, low + step);
  return {
    at: (value) => (100 * (value - low)) / (high - low),
    marks: Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step),
  };
}

const dot = (left, tip, css = "", bottom) => `<span class="dot ${css}" style="left:${left}%${bottom === undefined ? "" : `;bottom:${bottom}px`}" data-tip="${escapeHtml(tip)}"></span>`;
const dotAxis = (scale, unit = "") => `<div class="axis" aria-hidden="true">${scale.marks.map((v) => `<span style="left:${scale.at(v)}%">${v}${unit}</span>`).join("")}</div>`;
const dotTrack = (scale, label, content, height) => `<div class="track" role="img" aria-label="${escapeHtml(label)}"${height ? ` style="height:${height}px"` : ""}>
  ${scale.marks.map((v) => `<i style="left:${scale.at(v)}%"></i>`).join("")}${content}</div>`;

// Dots with similar values are stacked, so that the height shows how many there are. Items: { value, tip, css }.
function dotStacks(items, label) {
  const scale = dotScale(items.map((item) => item.value));
  const columns = 40;
  const size = 8;
  const levels = Array(columns).fill(0);
  const dots = items.map(({ value, tip, css }) => {
    const column = Math.min(columns - 1, Math.floor((scale.at(value) / 100) * columns));
    return dot(((column + 0.5) * 100) / columns, tip, css, levels[column]++ * size + 2);
  });
  return dotTrack(scale, label, dots.join(""), Math.max(...levels) * size + 8) + dotAxis(scale);
}

// Show the details of the dot nearest to the pointer.
const dotTip = document.createElement("div");
dotTip.className = "tooltip dot-tip";
dotTip.hidden = true;
document.body.append(dotTip);
let activeDot = null;
function showDot(event) {
  const track = event.target.closest?.(".track");
  activeDot?.classList.remove("active");
  activeDot = null;
  let nearest = Infinity;
  for (const candidate of track?.querySelectorAll(".dot") || []) {
    const area = candidate.getBoundingClientRect();
    const distance = Math.hypot(area.x + area.width / 2 - event.clientX, area.y + area.height / 2 - event.clientY);
    if (distance < nearest) [nearest, activeDot] = [distance, candidate];
  }
  dotTip.hidden = !activeDot;
  if (!activeDot) return;
  activeDot.classList.add("active");
  dotTip.textContent = activeDot.dataset.tip;
  const area = activeDot.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  dotTip.style.left = `${Math.max(4, Math.min(area.x + area.width / 2 - dotTip.offsetWidth / 2, width - dotTip.offsetWidth - 4))}px`;
  dotTip.style.top = `${area.y > dotTip.offsetHeight + 10 ? area.y - dotTip.offsetHeight - 6 : area.bottom + 6}px`;
}
document.addEventListener("pointermove", showDot);
document.addEventListener("pointerdown", showDot);
document.addEventListener("scroll", () => {
  if (activeDot) showDot({ target: document });
}, { passive: true });
