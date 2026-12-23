// As in the ranking, a team is a name within a division.
const division = params.get("division");
const teamName = params.get("name");
let data = null;

function render() {
  const t = renderTexts();
  document.title = `${teamName} · ${t.league}`;
  $("heading").textContent = teamName;
  if (!data) return;
  const { season, groups, players, venues, sharedName, reports, names } = data;
  setSeasonLinks(season, `calendaris_${season}.html`);
  if (!groups.length && !players.length) {
    $("status").textContent = t.notInLeague;
    return;
  }
  $("status").innerHTML = [`Veterans ${escapeHtml(division)}`, ...groups.map((g) =>
    `<a href="${escapeHtml(groupUrl(season, g.id))}">${escapeHtml(groupLabel(g, t))}</a>`)].join(" · ");

  const own = groups.flatMap((group) => group.matches
    .filter((m) => m.home === teamName || m.away === teamName).map((m) => ({ ...m, group })));
  const { next, played } = splitMatches(own);
  const heading = groups.length > 1 ? (m) => escapeHtml(groupLabel(m.group, t)) : undefined;
  const warning = sharedName ? `<p class="muted">${t.sameName}</p>` : "";
  $("content").innerHTML = `
    ${nextRival(next, played, t)}
    ${groups.filter((g) => g.teams.length).map((g) => `<section><h2>${t.standings} · ${escapeHtml(groupLabel(g, t))}</h2>
      ${standingsTable(g, season, t, teamName)}</section>`).join("")}
    ${groups.some((g) => g.teams.length) ? leagueHelp(t) : ""}
    <section><h2>${t.next}</h2>${next.length ? shortTable(next, season, t, { label: t.next, team: teamName, heading, venues }) : `<p class="muted">${t.noNext}</p>`}</section>
    <section><h2>${t.results}</h2>${warning}${played.length ? shortTable(played, season, t, { label: t.results, team: teamName, heading, reports, names }) : `<p class="muted">${t.noResults}</p>`}</section>
    ${data.trend ? `<section><h2>${t.trend}</h2><p class="muted">${t.trendNote}${data.trend.adjusted ? ` ${t.trendAdjustment}` : ""}</p>
      <div id="chart" class="chart"></div></section>` : ""}
    ${roundsGrid(played, t)}
    <section><h2>${t.players}</h2>${players.length ? playersTable(players, season, t) : `<p class="muted">${t.noPlayers}</p>`}</section>`;
  const rounds = document.querySelector(".rounds");
  if (rounds) rounds.parentElement.scrollLeft = rounds.offsetWidth; // the latest rounds, if they don't all fit
  if (data.trend) {
    renderTrend(t);
    resize.observe($("chart"));
  }
}

// The three nearest matches, with the rest folded away.
function shortTable(matches, season, t, options) {
  const rest = matches.slice(3);
  return matchTable(matches.slice(0, 3), season, t, options) + (rest.length
    ? `<details class="help"><summary>${t.moreMatches(rest.length)}</summary>${matchTable(rest, season, t, options)}</details>` : "");
}

// League points of every team in this team's current group after each round, 2 per win.
// The second phase carries on from the first one, as in its standings.
function buildTrend(divisionGroups, current) {
  const phases = [1, 2].filter((phase) => phase <= current.phase);
  const rounds = phases.flatMap((phase) => {
    const own = divisionGroups.find((g) => g.phase === phase && g.teams.some((team) => team.name === teamName));
    const last = Math.max(0, ...own.matches.filter((m) => m.score).map((m) => m.round));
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
  return rounds.length ? { rounds, teams, adjusted: current.teams.some((team) => team.adjustment) } : null;
}

function renderTrend(t) {
  const { rounds, teams } = data.trend;
  const box = $("chart");
  const [width, height] = [box.clientWidth, box.clientHeight];
  const edge = { left: 34, right: 40, top: 22, bottom: 26 };
  const last = rounds.length;
  const x = (i) => edge.left + (i / last) * (width - edge.left - edge.right);
  const highest = Math.max(2, ...teams.map((team) => team.points[last]));
  const step = 2 * Math.ceil(highest / 10);
  const top = Math.ceil(highest / step) * step;
  const y = (points) => edge.top + (1 - points / top) * (height - edge.top - edge.bottom);
  const path = (team) => team.points.map((points, i) => `${x(i)},${y(points)}`).join(" ");
  const own = teams.find((team) => team.name === teamName);
  const every = Math.ceil(last / ((width - edge.left - edge.right) / 26)); // round labels that fit
  const second = rounds.findIndex((r) => r.phase === 2);
  const summary = `${t.trend}: ${rounds.map((r, i) => `${t.round} ${r.round}, ${own.points[i + 1]}`).join("; ")}. ${t.chartHelp}`;
  box.innerHTML = `<svg width="${width}" height="${height}" tabindex="0" role="img" aria-label="${escapeHtml(summary)}">
    ${Array.from({ length: top / step + 1 }, (_, i) => i * step).map((v) => `<line class="grid" x1="${edge.left}" x2="${width - edge.right}" y1="${y(v)}" y2="${y(v)}"/>
      <text x="${edge.left - 10}" y="${y(v)}" dy="0.35em" text-anchor="end">${v}</text>`).join("")}
    ${rounds.map((r, i) => ((r.round - 1) % every ? "" : `<text x="${x(i + 1)}" y="${height - 6}" text-anchor="middle">${r.round}</text>`)).join("")}
    ${second > 0 ? `<line class="grid" x1="${x(second)}" x2="${x(second)}" y1="${edge.top}" y2="${height - edge.bottom}"/>
      <text x="${x(second) + 6}" y="12">${t.phase(2)}</text>` : ""}
    <line id="crosshair" y1="${edge.top}" y2="${height - edge.bottom}" visibility="hidden"/>
    ${teams.filter((team) => team !== own).map((team) => `<polyline class="line other" points="${path(team)}"/>`).join("")}
    <polyline class="line" points="${path(own)}"/>
    <circle cx="${x(last)}" cy="${y(own.points[last])}" r="5"/>
    <circle id="active" r="7" visibility="hidden"/>
    <text class="end" x="${x(last) + 10}" y="${y(own.points[last])}" dy="0.35em">${own.points[last]}</text>
  </svg><div id="tooltip" class="tooltip" hidden></div>`;

  const svg = box.firstElementChild;
  const [crosshair, active, tooltip] = ["crosshair", "active", "tooltip"].map($);
  let current = last;
  const show = (i) => {
    current = i;
    for (const mark of [crosshair, active]) mark.setAttribute("visibility", "visible");
    crosshair.setAttribute("x1", x(i));
    crosshair.setAttribute("x2", x(i));
    active.setAttribute("cx", x(i));
    active.setAttribute("cy", y(own.points[i]));
    const ranked = [...teams].sort((a, b) => b.points[i] - a.points[i] || a.name.localeCompare(b.name));
    tooltip.innerHTML = `<strong>${t.round} ${rounds[i - 1].round}</strong>${ranked.map((team) =>
      `<div${team === own ? ' class="own"' : ""}><span>${escapeHtml(team.name)}</span> <span>${team.points[i]}</span></div>`).join("")}`;
    tooltip.hidden = false;
    // Beside the round, on the side with more room.
    const left = x(i) > width / 2 ? x(i) - tooltip.offsetWidth - 14 : x(i) + 14;
    tooltip.style.left = `${Math.max(0, Math.min(left, width - tooltip.offsetWidth))}px`;
    tooltip.style.top = "0";
  };
  const hide = () => {
    tooltip.hidden = true;
    for (const mark of [crosshair, active]) mark.setAttribute("visibility", "hidden");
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

let chartWidth = 0;
const resize = new ResizeObserver(([entry]) => {
  if (entry.contentRect.width !== chartWidth) renderTrend(TEXTS[preferences.lang]);
  chartWidth = entry.contentRect.width;
});

const playerLink = (season, player) => `<a href="player.html?season=${season}&id=${player.id}">${escapeHtml(player.name)}</a>`;
const legend = (t) => `<p class="legend muted"><span><span class="mark won"></span> ${t.wins}</span><span><span class="mark lost"></span> ${t.losses}</span></p>`;

// Both teams' players side by side for the next match, and their earlier matches.
function nextRival(next, played, t) {
  const { season, players, reports, names } = data;
  const match = next.find((m) => m.date >= today() && m.home !== "BYE" && m.away !== "BYE");
  if (!match) return "";
  const atHome = match.home === teamName;
  const rival = atHome ? match.away : match.home;
  const sides = [[teamName, players], [rival, teamPlayers(match.group.division, rival)]];
  const most = Math.max(...sides.flatMap(([, team]) => team.map((p) => p.points)));
  const previous = played.filter((m) => m.home === rival || m.away === rival);
  return `<section><h2>${t.nextRival}: ${teamLink(season, match.group.division, rival)}</h2>
    <p class="muted">${matchDate(match.date)}${match.time ? ` ${match.time}` : ""} · ${atHome ? t.atHome : t.away}. ${t.nextRivalNote}</p>
    <div class="rivals">${sides.map(([name, team]) => `<div><h3>${escapeHtml(name)}</h3>${team.length ? `<ul>${team.map((p) => `<li>
      <div class="who">${playerLink(season, p)}<strong>${p.points}</strong></div>
      <div class="who"><div class="bar"><span class="rating-bar" style="width:${(100 * p.points) / most}%"></span></div>
        <span class="muted nowrap">${p.played} ${t.played[0]}</span></div></li>`).join("")}</ul>` : `<p class="muted">${t.noPlayers}</p>`}</div>`).join("")}</div>
    ${previous.length ? `<h3>${t.previous}</h3>${matchTable(previous, season, t, { label: t.previous, team: teamName, reports, names })}` : ""}</section>`;
}

// Each player's singles in every match, oldest first.
function roundsGrid(played, t) {
  const { season, reports, names, sharedName } = data;
  const matches = played.filter((m) => reports[m.id] && !(sharedName && m.group.phase === 3)).reverse();
  if (!matches.length) return "";
  const results = new Map(); // player: { match id: [won, ...] }
  for (const match of matches) {
    for (const [home, away, games] of reports[match.id]) {
      if (home.length > 1) continue;
      const [h, a] = gamesWon(games);
      const [player] = match.home === teamName ? home : away;
      if (!results.has(player)) results.set(player, {});
      (results.get(player)[match.id] ||= []).push(match.home === teamName ? h > a : a > h);
    }
  }
  const rows = [...results].sort(([, a], [, b]) => Object.keys(b).length - Object.keys(a).length);
  const cell = (list) => {
    if (!list) return "<td></td>";
    const won = list.filter(Boolean).length;
    return `<td><span role="img" aria-label="${t.wins}: ${won}, ${t.losses}: ${list.length - won}">${list.map((w) => `<span class="mark ${w ? "won" : "lost"}"></span>`).join("")}</span></td>`;
  };
  return `<section><h2>${t.byRound}</h2><p class="muted">${t.byRoundNote}</p>${legend(t)}
    <div class="scroll"><table class="rounds" aria-label="${t.byRound}"><thead><tr><th scope="col">${t.round}</th>${matches.map((m) =>
      `<th scope="col" title="${escapeHtml(`${m.home} – ${m.away}`)}">${m.round}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([player, list]) => `<tr><th scope="row">${playerLinks([player], season, names)}</th>${matches.map((m) => cell(list[m.id])).join("")}</tr>`).join("")}
      <tr><th scope="row">${t.result}</th>${matches.map((m) => {
        const [us, them] = m.home === teamName ? m.score : [...m.score].reverse();
        return `<td class="nowrap ${us > them ? "up" : "down"}">${us}–${them}</td>`;
      }).join("")}</tr></tbody></table></div></section>`;
}

function playersTable(players, season, t) {
  const most = Math.max(...players.map((p) => p.played));
  const part = (count, css) => (count ? `<span class="${css}" style="width:${(100 * count) / most}%"></span>` : "");
  const head = [["name", "text"], ["points", ""], ["position", "medium"], ["matches", "text"], ["wonPct", ""]].map(([key, css]) => {
    const [short, long] = key === "matches" ? [t.matches, t.matches] : t[key];
    return `<th scope="col" class="${css}" title="${long}">${short}</th>`;
  }).join("");
  return `<p class="muted">${t.playersNote}</p><div class="scroll"><table class="roster" aria-label="${t.players}"><thead><tr>${head}</tr></thead>
    <tbody>${[...players].sort((a, b) => b.won - a.won || a.played - b.played).map((p) => {
      const lost = p.played - p.won;
      return `<tr><td class="text">${playerLink(season, p)}</td><td class="points">${p.points}</td><td class="medium">${p.position}</td>
        <td class="text record"><div class="bar">${part(p.won, "won")}${part(lost, "lost")}</div>
          ${p.won} <span class="up" title="${t.win[1]}">${t.win[0]}</span> · ${lost} <span class="down" title="${t.loss[1]}">${t.loss[0]}</span></td>
        <td>${percent(p.won, lost)}%</td></tr>`;
    }).join("")}</tbody></table></div>`;
}

function teamPlayers(division, name) {
  return data.ranking.players.flatMap((player) => {
    // A player can be listed twice when two teams of a club share a name.
    const entries = player.teams.filter((team) => team.division === division && team.club === name);
    const sum = (field) => entries.reduce((total, team) => total + team[field], 0);
    return entries.length ? [{ ...player, played: sum("played"), won: sum("won") }] : [];
  });
}

const hasTeam = (group) => group.teams.some((team) => team.name === teamName)
  || group.matches.some((m) => m.home === teamName || m.away === teamName);

renderTexts();
loadSeasons().then(async (season) => {
  shownSeason = season;
  const [league, ranking, reports] = await Promise.all([getJson(`${season}-league`), getJson(season), getJson(`${season}-matches`)]);
  const groups = sortGroups(league.groups.filter((g) => g.division === division && hasTeam(g)));
  const current = groups.find((g) => g.teams.length);
  const trend = current && !teamName.endsWith("(retirat)") && buildTrend(league.groups.filter((g) => g.division === division && g.teams.length), current);
  const otherDivisions = league.groups.some((g) => g.division !== division && g.teams.some((team) => team.name === teamName));
  const names = new Map(ranking.players.map((p) => [p.id, p.name]));
  data = { season, groups, ranking, reports, names, trend, venues: league.venues, sharedName: otherDivisions && groups.some((g) => g.phase === 3) };
  data.players = teamPlayers(division, teamName);
  render();
}).catch(showError);
