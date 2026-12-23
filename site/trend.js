// The chart of league points per round, shared by the league and team pages.
// League points of every team in a group after each round, 2 per win. `ownName` is the team to highlight, if any.
// The second phase carries on from the first one, as in its standings.
function buildTrend(divisionGroups, current, ownName) {
  const phases = [1, 2].filter((phase) => phase <= current.phase);
  const rounds = phases.flatMap((phase) => {
    const before = divisionGroups.filter((g) => g.phase === phase && g.teams.some(({ name }) => current.teams.some((team) => team.name === name)));
    const last = Math.max(0, ...before.flatMap((g) => g.matches.filter((m) => m.score).map((m) => m.round)));
    return Array.from({ length: last }, (_, i) => ({ phase, round: i + 1 }));
  });
  const matches = divisionGroups.flatMap((group) => group.matches.filter((m) => m.score).map((m) => ({ ...m, phase: group.phase })));
  const teams = current.teams.filter((team) => !team.name.endsWith("(retirat)")).map(({ name }) => {
    let points = 0;
    return { name, points: [0, ...rounds.map(({ phase, round }) => {
      const won = matches.filter((m) => m.phase === phase && m.round === round
        && ((m.home === name && m.score[0] > m.score[1]) || (m.away === name && m.score[1] > m.score[0])));
      return (points += 2 * won.length);
    })] };
  });
  // The highlighted team first, in the main colour. The rest keep their colour whatever their position.
  teams.sort((a, b) => (b.name === ownName) - (a.name === ownName) || a.name.localeCompare(b.name));
  teams.forEach((team, i) => { team.color = `var(--team-${i + 1})`; });
  return rounds.length ? { rounds, teams, own: teams.find((team) => team.name === ownName), adjusted: current.teams.some((team) => team.adjustment) } : null;
}

const swatch = (team) => `<span class="swatch" style="background:${team.color}"></span>`;
const rankedAt = (teams, i) => [...teams].sort((a, b) => b.points[i] - a.points[i] || a.name.localeCompare(b.name));

// The chart and its legend. `ownNote` says which team is highlighted; `current` is the team whose page this is.
function trendSection(trend, season, division, t, ownNote, current) {
  if (!trend) return "";
  const { teams, rounds, own, adjusted } = trend;
  const legend = rankedAt(teams, rounds.length).map((team) => `<li data-team="${teams.indexOf(team)}"${team === own ? ' class="own"' : ""}>${swatch(team)}
    ${team.name === current ? escapeHtml(team.name) : teamLink(season, division, team.name)} <span class="muted">${team.points[rounds.length]}</span></li>`);
  return `<section><h2 id="trend">${t.trend}</h2><p class="muted">${[t.trendNote, own && ownNote, t.trendTies, adjusted && t.trendAdjustment].filter(Boolean).join(" ")}</p>
    <div id="chart" class="chart"></div><ul class="teams-legend">${legend.join("")}</ul></section>`;
}

function drawTrend(trend, t) {
  const { rounds, teams, own } = trend;
  const box = $("chart");
  const [width, height] = [box.clientWidth, box.clientHeight];
  const edge = { left: 34, right: 40, top: 30, bottom: 40 };
  const last = rounds.length;
  const x = (i) => edge.left + (i / last) * (width - edge.left - edge.right);
  const highest = Math.max(2, ...teams.map((team) => team.points[last]));
  const step = 2 * Math.ceil(highest / 10);
  const top = Math.ceil(highest / step) * step;
  const y = (points) => edge.top + (1 - points / top) * (height - edge.top - edge.bottom);
  // Tied teams are drawn side by side, the highlighted one in the middle: 0, 1, -1, 2, -2...
  const gap = Math.min(4, (y(0) - y(2)) / teams.length);
  const shift = (i) => (i % 2 ? (i + 1) / 2 : -i / 2) * gap;
  const path = (team, n) => team.points.map((points, i) => `${x(i)},${y(points) + shift(n)}`).join(" ");
  const every = Math.ceil(last / ((width - edge.left - edge.right) / 26)); // round labels that fit
  const second = rounds.findIndex((r) => r.phase === 2);
  const values = own ? rounds.map((r, i) => `${t.round} ${r.round}, ${own.points[i + 1]}`) : rankedAt(teams, last).map((team) => `${team.name}, ${team.points[last]}`);
  const summary = `${t.trend}: ${values.join("; ")}. ${t.chartHelp}`;
  box.innerHTML = `<svg width="${width}" height="${height}" tabindex="0" role="img" aria-label="${escapeHtml(summary)}">
    ${Array.from({ length: top / step + 1 }, (_, i) => i * step).map((v) => `<line class="grid" x1="${edge.left}" x2="${width - edge.right}" y1="${y(v)}" y2="${y(v)}"/>
      <text x="${edge.left - 10}" y="${y(v)}" dy="0.35em" text-anchor="end">${v}</text>`).join("")}
    ${rounds.map((r, i) => ((r.round - 1) % every ? "" : `<text x="${x(i + 1)}" y="${height - 6}" text-anchor="middle">${r.round}</text>`)).join("")}
    ${second > 0 ? `<line class="grid" x1="${x(second)}" x2="${x(second)}" y1="${edge.top}" y2="${height - edge.bottom}"/>
      <text x="${x(second) + 6}" y="12">${t.phase(2)}</text>` : ""}
    <line id="crosshair" y1="${edge.top}" y2="${height - edge.bottom}" visibility="hidden"/>
    ${teams.map((team, n) => `<polyline data-team="${n}" class="line${team === own ? " own-team" : ""}" style="stroke:${team.color}" points="${path(team, n)}"/>`).reverse().join("")}
    ${own ? `<circle data-team="0" cx="${x(last)}" cy="${y(own.points[last])}" r="5"/>
    <circle id="active" r="7" visibility="hidden"/>
    <text data-team="0" class="end" x="${x(last) + 10}" y="${y(own.points[last])}" dy="0.35em">${own.points[last]}</text>` : ""}
  </svg><div id="tooltip" class="tooltip" hidden></div>`;

  const svg = box.firstElementChild;
  const [crosshair, active, tooltip] = ["crosshair", "active", "tooltip"].map($);
  const marks = own ? [crosshair, active] : [crosshair];
  let current = last;
  const show = (i) => {
    current = i;
    for (const mark of marks) mark.setAttribute("visibility", "visible");
    crosshair.setAttribute("x1", x(i));
    crosshair.setAttribute("x2", x(i));
    if (own) {
      active.setAttribute("cx", x(i));
      active.setAttribute("cy", y(own.points[i]));
    }
    tooltip.innerHTML = `<strong>${t.round} ${rounds[i - 1].round}</strong>${rankedAt(teams, i).map((team) =>
      `<div${team === own ? ' class="own"' : ""}><span>${swatch(team)} ${escapeHtml(team.name)}</span> <span>${team.points[i]}</span></div>`).join("")}`;
    tooltip.hidden = false;
    // Beside the round, on the side with more room.
    const left = x(i) > width / 2 ? x(i) - tooltip.offsetWidth - 14 : x(i) + 14;
    tooltip.style.left = `${Math.max(0, Math.min(left, width - tooltip.offsetWidth))}px`;
    tooltip.style.top = "0";
  };
  const hide = () => {
    tooltip.hidden = true;
    for (const mark of marks) mark.setAttribute("visibility", "hidden");
  };
  const clamp = (i) => Math.max(1, Math.min(i, last));
  const nearest = (event) => show(clamp(Math.round(((event.clientX - svg.getBoundingClientRect().left - x(0)) / (x(last) - x(0))) * last)));
  svg.addEventListener("pointermove", nearest);
  svg.addEventListener("pointerdown", nearest);
  svg.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && hide());
  svg.addEventListener("focus", () => show(current));
  svg.addEventListener("blur", hide);
  svg.addEventListener("keydown", (event) => {
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 1, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    show(clamp(next));
  });
}

// Draw the chart, and again whenever its width changes.
let shownTrend = null;
let chartWidth = 0;
const resize = new ResizeObserver(([entry]) => {
  if (entry.contentRect.width !== chartWidth) drawTrend(shownTrend, TEXTS[preferences.lang]);
  chartWidth = entry.contentRect.width;
});
function renderTrend(trend, t) {
  if (!trend) return;
  shownTrend = trend;
  drawTrend(trend, t);
  resize.observe($("chart"));
  // Pointing at a team in the legend, or reaching it with the keyboard, fades the others in the chart.
  const highlight = (index) => {
    for (const mark of $("chart").querySelectorAll("[data-team]")) mark.classList.toggle("faded", index !== undefined && mark.dataset.team !== index);
  };
  for (const item of $("chart").nextElementSibling.children) {
    for (const type of ["mouseenter", "focusin"]) item.addEventListener(type, () => highlight(item.dataset.team));
    for (const type of ["mouseleave", "focusout"]) item.addEventListener(type, () => highlight());
  }
}
