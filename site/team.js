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
  const key = teamKey(division, teamName);
  const isMine = myTeams(data.ranking).some((team) => team.key === key);
  const favourites = favouriteTeams(season, data.ranking);
  $("follow").hidden = isMine; // the reader's own teams are always followed
  renderStar($("follow"), favourites.has(key), teamName, t);
  $("status").innerHTML = [...(isMine ? [`<strong>${t.yourTeam}</strong>`] : []), `Veterans ${escapeHtml(division)}`, ...groups.map((g) =>
    `<a href="${escapeHtml(groupUrl(season, g.id))}">${escapeHtml(groupLabel(g, t))}</a>`)].join(" · ");

  const own = groups.flatMap((group) => group.matches
    .filter((m) => m.home === teamName || m.away === teamName).map((m) => ({ ...m, group })));
  const { next, played } = splitMatches(own);
  const heading = groups.length > 1 ? (m) => escapeHtml(groupLabel(m.group, t)) : undefined;
  const warning = sharedName ? `<p class="muted">${t.sameName}</p>` : "";
  const compare = (match) => comparison(match, played, data, t, teamName);
  const upcoming = next.find(isComparable);
  $("content").innerHTML = `
    ${nextRival(upcoming, compare, t)}
    ${groups.filter((g) => g.teams.length).map((g) => `<section><h2>${t.standings} · ${escapeHtml(groupLabel(g, t))}</h2>
      ${standingsTable(g, season, t, { current: teamName, favourites })}${g.chances ? `<h3>${t.chances}</h3>${teamChances(g, teamName, t)}` : ""}</section>`).join("")}
    ${groups.some((g) => g.teams.length) ? leagueHelp(t) : ""}
    <section><h2>${t.next}</h2>${next.length ? shortTable(next, season, t, { label: t.next, team: teamName, heading, venues, compare: (m) => (m === upcoming ? "" : compare(m)) }) : `<p class="muted">${t.noNext}</p>`}</section>
    <section><h2>${t.results}</h2>${warning}${played.length ? shortTable(played, season, t, { label: t.results, team: teamName, heading, reports, names }) : `<p class="muted">${t.noResults}</p>`}</section>
    ${data.trend ? `<section><h2>${t.trend}</h2><p class="muted">${t.trendNote}${data.trend.adjusted ? ` ${t.trendAdjustment}` : ""}</p>
      <div id="chart" class="chart"></div>${trendLegend(season)}</section>` : ""}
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
  // This team first, in the main colour. The rest keep their colour whatever their position.
  teams.sort((a, b) => (b.name === teamName) - (a.name === teamName) || a.name.localeCompare(b.name));
  teams.forEach((team, i) => { team.color = `var(--team-${i + 1})`; });
  return rounds.length ? { rounds, teams, adjusted: current.teams.some((team) => team.adjustment) } : null;
}

const swatch = (team) => `<span class="swatch" style="background:${team.color}"></span>`;
const rankedAt = (teams, i) => [...teams].sort((a, b) => b.points[i] - a.points[i] || a.name.localeCompare(b.name));

function trendLegend(season) {
  const { teams, rounds } = data.trend;
  return `<ul class="teams-legend">${rankedAt(teams, rounds.length).map((team) => `<li${team.name === teamName ? ' class="own"' : ""}>${swatch(team)}
    ${team.name === teamName ? escapeHtml(team.name) : teamLink(season, division, team.name)} <span class="muted">${team.points[rounds.length]}</span></li>`).join("")}</ul>`;
}

function renderTrend(t) {
  const { rounds, teams } = data.trend;
  const box = $("chart");
  const [width, height] = [box.clientWidth, box.clientHeight];
  const edge = { left: 34, right: 40, top: 30, bottom: 40 };
  const last = rounds.length;
  const x = (i) => edge.left + (i / last) * (width - edge.left - edge.right);
  const highest = Math.max(2, ...teams.map((team) => team.points[last]));
  const step = 2 * Math.ceil(highest / 10);
  const top = Math.ceil(highest / step) * step;
  const y = (points) => edge.top + (1 - points / top) * (height - edge.top - edge.bottom);
  // Tied teams are drawn side by side, this one in the middle: 0, 1, -1, 2, -2...
  const gap = Math.min(4, (y(0) - y(2)) / teams.length);
  const shift = (i) => (i % 2 ? (i + 1) / 2 : -i / 2) * gap;
  const path = (team, n) => team.points.map((points, i) => `${x(i)},${y(points) + shift(n)}`).join(" ");
  const [own] = teams;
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
    ${teams.map((team, n) => `<polyline class="line${n ? "" : " own-team"}" style="stroke:${team.color}" points="${path(team, n)}"/>`).reverse().join("")}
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

const legend = (t) => `<p class="legend muted"><span><span class="mark won"></span> ${t.wins}</span><span><span class="mark lost"></span> ${t.losses}</span></p>`;

// The next match's two teams compared, at the top of the page.
function nextRival(match, compare, t) {
  if (!match) return "";
  const atHome = match.home === teamName;
  return `<section><h2>${t.nextRival}: ${teamLink(data.season, match.group.division, atHome ? match.away : match.home)}</h2>
    <p class="muted">${matchDate(match.date)}${match.time ? ` ${match.time}` : ""} · ${atHome ? t.atHome : t.away}. ${t.nextRivalNote}</p>
    ${compare(match)}</section>`;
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

$("follow").addEventListener("click", () => {
  toggleTeam(data.season, teamKey(division, teamName));
  render();
});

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
  data.players = teamPlayers(ranking, division, teamName);
  render();
}).catch(showError);
