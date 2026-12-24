const id = params.get("id");
let data = null; // { player, points: [{ date, points, position, played, won }], matches, names } for the chosen season

async function showSeason(season) {
  const [ranking, history, league, reports] = await Promise.all(
    ["", "-history", "-league", "-matches"].map((name) => getJson(season + name)));
  if ($("season").value !== season) return; // another season was chosen meanwhile
  const player = ranking.players.find((p) => p.id === id);
  const points = (history.players[id] || []).flatMap((row, i) => (row
    ? [{ date: history.dates[i], points: row[0], position: row[1], played: row[2], won: row[3] }] : []));
  const names = new Map(ranking.players.map((p) => [p.id, p.name]));
  const ratings = new Map(ranking.players.map((p) => [p.id, p.points]));
  data = { season, player, players: ranking.players, points, names, ratings, matches: findMatches(league, reports), hasReports: Object.keys(reports).length > 0, compared: Boolean(ranking.comparedWith) };
  render();
}

function render() {
  const t = renderTexts();
  document.title = data?.player ? `${data.player.name} · ${t.title}` : t.title;
  if (!data) return;
  const { player, season } = data;
  setSeasonLinks(season);
  $("player").hidden = $("follow").hidden = !player;
  const isMe = preferences.me === id;
  $("me").hidden = !player && !isMe;
  $("me").textContent = `${isMe ? "✓ " : ""}${t.me}`;
  $("me").setAttribute("aria-pressed", isMe);
  $("me").title = isMe ? t.unmarkMe : t.markMe;
  if (!player) {
    $("status").textContent = t.notInSeason;
    return;
  }
  $("name").textContent = player.name;
  $("status").innerHTML = `${t.licence[1]} ${escapeHtml(id)}<br>${[...player.teams].sort((a, b) => b.played - a.played)
    .map((team) => `${teamLink(season, team.division, team.club)} (${escapeHtml(team.division)})`).join("<br>")}`;
  renderStar($("follow"), preferences.followed.has(id), player.name, t);
  $("stats").innerHTML = playerStats(player, data.compared, t);
  $("record-section").hidden = !data.matches.some(isSingles);
  renderChart(t);
  renderRecord(t);
  $("analysis").hidden = $("form-section").hidden = !data.matches.some(isSingles);
  renderStanding(t);
  renderForm(t);
  renderSplits(t);
  renderBestWins(t);
  renderRivals(t);
  renderCloseness(t);
  renderMatches(t);
  renderLog(t);
  renderTeams(t);
  $("help").innerHTML = abbreviations(t, ["position", "played", "won", "lost", "gamesWon", "gamesLost", "pct"]);
  addSectionLinks(t);
}

// Return this player's individual matches, latest first, as seen from their side.
function findMatches(league, reports) {
  return league.groups.flatMap((group) => group.matches.flatMap((match) => [...(reports[match.id] || [])].reverse() // latest first
    .filter(([home, away]) => home.includes(id) || away.includes(id))
    .map(([home, away, games]) => {
      const atHome = home.includes(id);
      return {
        date: match.date, atHome, division: group.division, team: atHome ? match.away : match.home,
        partner: (atHome ? home : away).filter((p) => p !== id), opponents: atHome ? away : home,
        games: atHome ? games : games.map(([h, a]) => [a, h]),
      };
    }))).sort((a, b) => b.date.localeCompare(a.date));
}

const isSingles = (match) => !match.partner.length;

// One dot per singles match at the rival's points, wins above losses.
function renderRivals(t) {
  const { player, names, ratings } = data;
  const box = $("rivals");
  const width = box.clientWidth;
  const dots = data.matches.filter((m) => isSingles(m) && ratings.has(m.opponents[0])).map((m) => {
    const [won, lost] = gamesWon(m.games);
    return { ...m, points: ratings.get(m.opponents[0]), won: won > lost, score: `${won}–${lost}` };
  }).sort((a, b) => a.points - b.points);
  if (!dots.length || !width) {
    box.innerHTML = "";
    return;
  }
  const edge = { left: 72, right: 16, top: 26, bottom: 26 };
  const values = [player.points, ...dots.map((d) => d.points)];
  const step = niceStep(Math.max(...values) - Math.min(...values));
  const low = Math.floor(Math.min(...values) / step) * step;
  const high = Math.max(Math.ceil(Math.max(...values) / step) * step, low + step);
  const x = (points) => edge.left + ((points - low) / (high - low)) * (width - edge.left - edge.right);

  // Dots that would overlap are stacked.
  const size = 13;
  const rows = [true, false].map((won) => {
    const levels = [];
    for (const dot of dots.filter((d) => d.won === won)) {
      dot.x = x(dot.points);
      dot.level = levels.findIndex((end) => dot.x - end >= size);
      if (dot.level < 0) dot.level = levels.length;
      levels[dot.level] = dot.x;
    }
    return { won, height: Math.max(levels.length, 1) * size + 24 };
  });
  let bottom = edge.top;
  for (const row of rows) {
    bottom += row.height;
    row.base = bottom;
    for (const dot of dots.filter((d) => d.won === row.won)) dot.y = bottom - 12 - size / 2 - dot.level * size;
  }
  const height = bottom + edge.bottom;
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step);
  const own = x(player.points);
  const describe = (d) => `${names.get(d.opponents[0])}, ${d.points}, ${d.score}`;
  const summary = `${t.rivalPoints}. ${rows.map((row) => `${row.won ? t.wins : t.losses}: ${dots.filter((d) => d.won === row.won).map(describe).join("; ") || 0}`).join(". ")}. ${t.browseMatches}`;
  box.innerHTML = `<svg width="${width}" height="${height}" tabindex="0" role="img" aria-label="${escapeHtml(summary)}">
    ${ticks.map((v) => `<line class="grid" x1="${x(v)}" x2="${x(v)}" y1="${edge.top}" y2="${bottom}"/>
      <text x="${x(v)}" y="${height - 6}" text-anchor="middle">${v}</text>`).join("")}
    ${rows.map((row) => `<line class="grid" x1="0" x2="${width - edge.right}" y1="${row.base}" y2="${row.base}"/>
      <text x="0" y="${row.base - row.height / 2}" dy="0.35em">${row.won ? t.wins : t.losses}</text>`).join("")}
    <line class="own-points" x1="${own}" x2="${own}" y1="${edge.top - 6}" y2="${bottom}"/>
    <text class="end" x="${own}" y="13" text-anchor="${own > width / 2 ? "end" : "start"}">${t.ownPoints(player.points)}</text>
    ${dots.map((d) => `<circle class="${d.won ? "won" : "lost"}" cx="${d.x}" cy="${d.y}" r="6"/>`).join("")}
  </svg><div class="tooltip" hidden></div>`;

  const [svg, tooltip] = box.children;
  const circles = svg.querySelectorAll("circle");
  let current = dots.length - 1;
  const hide = () => {
    tooltip.hidden = true;
    circles[current].setAttribute("r", 6);
  };
  const show = (i) => {
    hide();
    current = i;
    const d = dots[i];
    circles[i].setAttribute("r", 8);
    tooltip.innerHTML = `<strong>${escapeHtml(names.get(d.opponents[0]))}</strong> ${d.points}
      <div>${d.score} ${(d.won ? t.win : t.loss)[1]} · ${shortDate(`${d.date}T12:00`)}</div>`;
    tooltip.hidden = false;
    tooltip.style.left = `${Math.max(0, Math.min(d.x - tooltip.offsetWidth / 2, width - tooltip.offsetWidth))}px`;
    const above = d.y - tooltip.offsetHeight - 12;
    tooltip.style.top = `${above >= 0 ? above : d.y + 12}px`;
  };
  const nearest = (event) => {
    const area = svg.getBoundingClientRect();
    const distance = (d) => Math.hypot(d.x - event.clientX + area.left, d.y - event.clientY + area.top);
    show(dots.reduce((best, d, i) => (distance(d) < distance(dots[best]) ? i : best), 0));
  };
  svg.addEventListener("pointermove", nearest);
  svg.addEventListener("pointerdown", nearest);
  svg.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && hide());
  svg.addEventListener("focus", () => show(current));
  svg.addEventListener("blur", hide);
  svg.addEventListener("keydown", (event) => {
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: dots.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    show(Math.max(0, Math.min(next, dots.length - 1)));
  });
}

// Every player of the main team's division by ranking points.
function renderStanding(t) {
  const { player, players } = data;
  const [{ division }] = [...player.teams].sort((a, b) => b.played - a.played);
  const rivals = players.filter((p) => p.teams.some((team) => team.division === division));
  const place = rivals.filter((p) => p.points > player.points).length + 1;
  $("standing-note").textContent = t.standingNote(place, rivals.length, `Veterans ${division}`);
  // This player goes at the bottom of its column, where it is easy to find.
  $("standing").innerHTML = dotStacks([player, ...rivals.filter((p) => p !== player)].map((p) => ({
    value: p.points, tip: `${p.name} · ${p.points}`, css: p === player ? "own" : "" })), `${t.standing}: ${$("standing-note").textContent}`);
}

const wonMatch = (match) => {
  const [won, lost] = gamesWon(match.games);
  return won > lost;
};
const playerName = (p) => data.names.get(p) || p;

// The last singles matches, oldest first, and the current streak.
function renderForm(t) {
  const latest = data.matches.filter(isSingles);
  if (!latest.length) return;
  const last = wonMatch(latest[0]);
  const end = latest.findIndex((m) => wonMatch(m) !== last);
  const recent = latest.slice(0, 10).reverse();
  const won = recent.filter(wonMatch).length;
  $("form-note").textContent = `${t.formNote(won, recent.length)} ${t.streak(end < 0 ? latest.length : end, last)}`;
  $("form").innerHTML = `<ol class="form-strip">${recent.map((m) => {
    const [letter, label] = wonMatch(m) ? t.win : t.loss;
    return `<li class="${wonMatch(m) ? "won" : "lost"}"><span title="${label}">${letter}</span>
      <small>${gamesWon(m.games).join("–")}</small><span class="visually-hidden">${escapeHtml(playerName(m.opponents[0]))}</span></li>`;
  }).join("")}</ol>`;
}

// Win rates at home, away and by the rival's strength.
function renderSplits(t) {
  const { player, ratings } = data;
  const singles = data.matches.filter(isSingles);
  const rated = singles.filter((m) => ratings.has(m.opponents[0]));
  const stronger = (m) => ratings.get(m.opponents[0]) > player.points;
  const rows = [[t.atHome, singles.filter((m) => m.atHome)], [t.away, singles.filter((m) => !m.atHome)],
    [t.stronger, rated.filter(stronger)], [t.weaker, rated.filter((m) => !stronger(m))]];
  $("splits").innerHTML = rows.map(([label, list]) => {
    const won = list.filter(wonMatch).length;
    const lost = list.length - won;
    const part = (count, css) => (count ? `<span class="${css}" style="width:${(100 * count) / list.length}%"></span>` : "");
    return `<span>${label}</span><div class="bar">${part(won, "won")}${part(lost, "lost")}</div>
      <span>${list.length ? `<strong>${percent(won, lost)}%</strong> <span class="muted">${won} / ${list.length}</span>` : "–"}</span>`;
  }).join("");
}

function renderBestWins(t) {
  const { season, names, ratings } = data;
  const best = data.matches.filter((m) => isSingles(m) && wonMatch(m) && ratings.has(m.opponents[0]))
    .sort((a, b) => ratings.get(b.opponents[0]) - ratings.get(a.opponents[0])).slice(0, 5);
  $("best").innerHTML = best.length ? best.map((m) => `<li>${playerLinks(m.opponents, season, names, ratings)}
    <strong>${gamesWon(m.games).join("–")}</strong> <span class="muted">${shortDate(`${m.date}T12:00`)}</span></li>`).join("") : `<li class="muted">${t.noWins}</li>`;
}

function renderCloseness(t) {
  const scores = data.matches.filter(isSingles).map((m) => gamesWon(m.games).join("–"));
  const rows = ["3–0", "3–1", "3–2", "2–3", "1–3", "0–3"].map((score) => [score, scores.filter((s) => s === score).length]);
  const most = Math.max(...rows.map(([, count]) => count));
  $("closeness").innerHTML = rows.map(([score, count], i) => `<span>${score} <span class="${i < 3 ? "up" : "down"}">${(i < 3 ? t.win : t.loss)[0]}</span></span>
    <div class="bar">${count ? `<span class="${i < 3 ? "won" : "lost"}" style="width:${(100 * count) / most}%"></span>` : ""}</div><span>${count}</span>`).join("");
}

function renderMatches(t) {
  const { matches, season, names, ratings, hasReports } = data;
  if (!matches.length) {
    $("matches").innerHTML = `<p class="muted">${hasReports ? t.noResults : t.noReports}</p>`;
    return;
  }
  $("matches").innerHTML = `<p class="muted">${t.matchesNote}</p><div class="scroll"><table class="roster" aria-label="${t.matches}">
    <thead><tr><th scope="col" class="text">${t.date}</th><th scope="col" class="text">${t.opponent}</th>
      <th scope="col">${t.result}</th><th scope="col" class="text medium">${t.games}</th></tr></thead>
    <tbody>${matches.map((m) => {
      const [won, lost] = gamesWon(m.games);
      const [letter, label] = won > lost ? t.win : t.loss;
      return `<tr><td class="text when">${shortDate(`${m.date}T12:00`)}</td>
        <td class="text">${playerLinks(m.opponents, season, names, ratings)}
          <div class="muted">${teamLink(season, m.division, m.team)}${m.partner.length ? ` · ${t.doublesWith} ${playerLinks(m.partner, season, names)}` : ""}</div>
          <div class="muted narrow">${gameScores(m.games)}</div></td>
        <td class="score">${won}–${lost} <span class="${won > lost ? "up" : "down"}" title="${label}">${letter}</span></td>
        <td class="text medium">${gameScores(m.games)}</td></tr>`;
    }).join("")}</tbody></table></div>`;
}

function renderLog(t) {
  const start = { points: data.player.initial, played: 0, won: 0 };
  const rows = data.points
    .map((now, i) => ({ now, before: data.points[i - 1] || start }))
    .filter(({ now, before }) => before === start || now.points !== before.points || now.played !== before.played)
    .reverse();
  const head = [t.date, t.points[0], t.change, t.played[0], t.won[0], t.position[0]];
  const titles = ["", "", "", t.played[1], t.won[1], t.position[1]];
  $("log").setAttribute("aria-label", t.log);
  $("log").innerHTML = `<thead><tr>${head.map((h, i) => `<th scope="col" class="${i ? "" : "text"}" title="${titles[i]}">${h}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(({ now, before }) => `<tr><td class="text">${shortDate(now.date)}</td><td class="points">${now.points}</td>
      <td>${change(now.points - before.points)}</td><td>${now.played - before.played}</td><td>${now.won - before.won}</td>
      <td>${now.position}${before === start ? "" : move(before.position - now.position)}</td></tr>`).join("")}
      <tr><td class="text">${t.start}</td><td class="points">${start.points}</td><td></td><td></td><td></td><td></td></tr></tbody>`;
}

function renderTeams(t) {
  const columns = [["club", "text"], ["division", "text medium"], ["played", ""], ["won", ""], ["lost", ""], ["wonPct", ""],
    ["gamesWon", "medium"], ["gamesLost", "medium"], ["gamesPct", "medium"]];
  $("teams").setAttribute("aria-label", t.teams);
  $("teams").innerHTML = `<thead><tr>${columns.map(([key, css]) => `<th scope="col" class="${css}" title="${t[key][1]}">${t[key][0]}</th>`).join("")}</tr></thead>
    <tbody>${data.player.teams.map((team) => `<tr><td class="text">${teamLink(data.season, team.division, team.club)}<div class="muted narrow">${escapeHtml(team.division)}</div></td><td class="text medium">${escapeHtml(team.division)}</td>
      <td>${team.played}</td><td>${team.won}</td><td>${team.lost}</td><td>${percent(team.won, team.lost)}%</td>
      <td class="medium">${team.games_won}</td><td class="medium">${team.games_lost}</td><td class="medium">${percent(team.games_won, team.games_lost)}%</td></tr>`).join("")}</tbody>`;
}

function renderChart(t) {
  const box = $("chart");
  const width = box.clientWidth;
  const height = 260;
  const edge = { top: 24, right: 44, bottom: 30, left: 44 };
  const points = [{ label: t.start, points: data.player.initial },
    ...data.points.map((p) => ({ label: shortDate(p.date), ...p }))];

  // The PDF does not date the season's start, so it sits a fixed gap before the first snapshot.
  const plot = width - edge.left - edge.right;
  const times = data.points.map((p) => new Date(p.date).getTime());
  const span = times.at(-1) - times[0];
  const gap = span ? Math.min(80, plot * 0.2) : plot;
  const xs = [edge.left, ...times.map((time) => edge.left + gap + (span ? ((time - times[0]) / span) * (plot - gap) : 0))];

  const values = points.map((p) => p.points);
  const step = niceStep(Math.max(...values) - Math.min(...values));
  const low = Math.floor(Math.min(...values) / step) * step;
  const high = Math.max(Math.ceil(Math.max(...values) / step) * step, low + step);
  const y = (value) => edge.top + ((high - value) / (high - low)) * (height - edge.top - edge.bottom);
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step);

  const at = (i) => `${xs[i]},${y(values[i])}`;
  const last = points.length - 1;
  const dots = points.map((_, i) => i).filter((i) => points.length <= 16 || i === 0 || i === last);
  const dates = [0, ...(xs[last] - xs[1] > 120 ? [1] : []), last];
  const summary = `${t.evolution}: ${points.map((p) => `${p.label}, ${p.points}`).join("; ")}. ${t.chartHelp}`;
  box.innerHTML = `<svg width="${width}" height="${height}" tabindex="0" role="img" aria-label="${escapeHtml(summary)}">
    ${ticks.map((v) => `<line class="grid" x1="${edge.left}" x2="${width - edge.right}" y1="${y(v)}" y2="${y(v)}"/>
      <text x="${edge.left - 10}" y="${y(v)}" dy="0.35em" text-anchor="end">${v}</text>`).join("")}
    ${dates.map((i) => `<text x="${xs[i]}" y="${height - 6}" text-anchor="${i === last ? "end" : "start"}">${points[i].label}</text>`).join("")}
    <line id="crosshair" y1="${edge.top}" y2="${height - edge.bottom}" visibility="hidden"/>
    <polyline class="line undated" points="${at(0)} ${at(1)}"/>
    <polyline class="line" points="${points.slice(1).map((_, i) => at(i + 1)).join(" ")}"/>
    ${dots.map((i) => `<circle cx="${xs[i]}" cy="${y(values[i])}" r="5"/>`).join("")}
    <circle id="active" r="7" visibility="hidden"/>
    <text class="end" x="${xs[last] + 10}" y="${y(values[last])}" dy="0.35em">${values[last]}</text>
  </svg><div id="tooltip" class="tooltip" hidden></div>`;

  const svg = box.firstElementChild;
  const [crosshair, active, tooltip] = ["crosshair", "active", "tooltip"].map($);
  let current = last;
  const show = (i) => {
    current = i;
    const p = points[i];
    for (const mark of [crosshair, active]) mark.setAttribute("visibility", "visible");
    crosshair.setAttribute("x1", xs[i]);
    crosshair.setAttribute("x2", xs[i]);
    active.setAttribute("cx", xs[i]);
    active.setAttribute("cy", y(p.points));
    tooltip.innerHTML = `<strong>${p.points}</strong> ${i ? change(p.points - points[i - 1].points) : ""}
      <div>${p.label}${p.position ? ` · ${t.position[0]} ${p.position}` : ""}</div>`;
    tooltip.hidden = false;
    const left = xs[i] - tooltip.offsetWidth / 2;
    tooltip.style.left = `${Math.max(0, Math.min(left, width - tooltip.offsetWidth))}px`;
    const above = y(p.points) - tooltip.offsetHeight - 14;
    tooltip.style.top = `${above >= 0 ? above : y(p.points) + 14}px`;
  };
  const hide = () => {
    tooltip.hidden = true;
    for (const mark of [crosshair, active]) mark.setAttribute("visibility", "hidden");
  };
  const nearest = (event) => {
    const x = event.clientX - svg.getBoundingClientRect().left;
    show(xs.reduce((best, value, i) => (Math.abs(value - x) < Math.abs(xs[best] - x) ? i : best), 0));
  };
  svg.addEventListener("pointermove", nearest);
  svg.addEventListener("pointerdown", nearest);
  svg.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && hide());
  svg.addEventListener("focus", () => show(current));
  svg.addEventListener("blur", hide);
  svg.addEventListener("keydown", (event) => {
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    show(Math.max(0, Math.min(next, last)));
  });
}

// Singles won and lost so far after each day this player played.
function renderRecord(t) {
  const box = $("record");
  const [width, height] = [box.clientWidth, 260];
  const days = [{ won: 0, lost: 0 }];
  for (const { date, games } of data.matches.filter(isSingles).reverse()) {
    const [won, lost] = gamesWon(games);
    if (days.at(-1).date !== date) days.push({ ...days.at(-1), date });
    days.at(-1)[won > lost ? "won" : "lost"] += 1;
  }
  const last = days.length - 1;
  if (!last || !width) {
    box.innerHTML = "";
    return;
  }
  const edge = { top: 24, right: 44, bottom: 30, left: 44 };
  const highest = Math.max(days[last].won, days[last].lost);
  const step = Math.max(1, niceStep(highest));
  const top = Math.ceil(highest / step) * step;
  const x = (i) => edge.left + (i / last) * (width - edge.left - edge.right);
  const y = (n) => edge.top + (1 - n / top) * (height - edge.top - edge.bottom);
  const label = (day) => shortDate(`${day.date}T12:00`);
  const lines = [["won", "up"], ["lost", "down"]].map(([key, color]) => ({ key, color: `var(--${color})`, end: y(days[last][key]) }));
  // Keep the final numbers apart when both are close.
  const [upper, lower] = [...lines].sort((a, b) => a.end - b.end);
  const overlap = Math.max(0, 16 - (lower.end - upper.end)) / 2;
  upper.end -= overlap;
  lower.end += overlap;
  const every = Math.ceil(last / ((width - edge.left - edge.right) / 64)); // dates that fit, always with the last
  const summary = `${t.record}: ${days.slice(1).map((day) => `${label(day)}, ${day.won}–${day.lost}`).join("; ")}. ${t.chartHelp}`;
  box.innerHTML = `<p class="legend muted">${lines.map(({ key, color }) => `<span><span class="swatch" style="background:${color}"></span> ${key === "won" ? t.wins : t.losses}</span>`).join("")}</p>
  <svg width="${width}" height="${height}" tabindex="0" role="img" aria-label="${escapeHtml(summary)}">
    ${Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((v) => `<line class="grid" x1="${edge.left}" x2="${width - edge.right}" y1="${y(v)}" y2="${y(v)}"/>
      <text x="${edge.left - 10}" y="${y(v)}" dy="0.35em" text-anchor="end">${v}</text>`).join("")}
    ${days.map((day, i) => (i && (last - i) % every === 0 ? `<text x="${x(i)}" y="${height - 6}" text-anchor="middle">${label(day)}</text>` : "")).join("")}
    <line class="crosshair" y1="${edge.top}" y2="${height - edge.bottom}" visibility="hidden"/>
    ${lines.map(({ key, color }) => `<polyline class="line" style="stroke:${color}" points="${days.map((day, i) => `${x(i)},${y(day[key])}`).join(" ")}"/>`).join("")}
    ${lines.map(({ key, color }) => `<circle style="fill:${color}" cx="${x(last)}" cy="${y(days[last][key])}" r="5"/>`).join("")}
    ${lines.map(({ key, end }) => `<text class="end" x="${x(last) + 10}" y="${end}" dy="0.35em">${days[last][key]}</text>`).join("")}
  </svg><div class="tooltip" hidden></div>`;

  const [, svg, tooltip] = box.children;
  const crosshair = svg.querySelector(".crosshair");
  let current = last;
  const show = (i) => {
    current = Math.max(1, Math.min(i, last));
    const { won, lost } = days[current];
    crosshair.setAttribute("visibility", "visible");
    crosshair.setAttribute("x1", x(current));
    crosshair.setAttribute("x2", x(current));
    tooltip.innerHTML = `<strong>${label(days[current])}</strong><div>${t.wins}: ${won}</div><div>${t.losses}: ${lost}</div><div>${percent(won, lost)}% ${t.wins.toLowerCase()}</div>`;
    tooltip.hidden = false;
    const left = x(current) > width / 2 ? x(current) - tooltip.offsetWidth - 14 : x(current) + 14;
    tooltip.style.left = `${Math.max(0, Math.min(left, width - tooltip.offsetWidth))}px`;
    tooltip.style.top = `${svg.offsetTop || box.firstElementChild.offsetHeight}px`;
  };
  const hide = () => {
    tooltip.hidden = true;
    crosshair.setAttribute("visibility", "hidden");
  };
  const nearest = (event) => show(Math.round(((event.clientX - svg.getBoundingClientRect().left - x(0)) / (x(last) - x(0))) * last));
  svg.addEventListener("pointermove", nearest);
  svg.addEventListener("pointerdown", nearest);
  svg.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && hide());
  svg.addEventListener("focus", () => show(current));
  svg.addEventListener("blur", hide);
  svg.addEventListener("keydown", (event) => {
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 1, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    show(next);
  });
}

$("season").addEventListener("change", (event) => {
  history.replaceState(null, "", `?season=${event.target.value}&id=${encodeURIComponent(id)}`);
  showSeason(event.target.value).catch(showError);
});
$("follow").addEventListener("click", () => {
  toggleFollowed(id);
  render();
});
$("me").addEventListener("click", () => {
  toggleMe(id);
  render();
});
for (const button of document.querySelectorAll("[data-lang]")) {
  button.addEventListener("click", () => {
    setLanguage(button.dataset.lang);
    render();
  });
}
let chartWidth = 0;
new ResizeObserver(([entry]) => {
  if (data?.player && entry.contentRect.width !== chartWidth) {
    renderChart(TEXTS[preferences.lang]);
    renderRecord(TEXTS[preferences.lang]);
    renderRivals(TEXTS[preferences.lang]);
  }
  chartWidth = entry.contentRect.width;
}).observe($("player"));

renderTexts();
loadSeasons().then(showSeason).catch(showError);
