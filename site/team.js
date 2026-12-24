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
    ${groups.filter((g) => g.teams.length).map((g) => `<section><h2 id="standings-${g.phase}">${t.standings} · ${escapeHtml(groupLabel(g, t))}</h2>
      ${standingsTable(g, season, t, { current: teamName, favourites })}${g.chances ? `<h3 id="chances">${t.chances}</h3>${teamChances(g, teamName, t)}` : ""}</section>`).join("")}
    ${groups.some((g) => g.teams.length) ? leagueHelp(t) : ""}
    <section><h2 id="next">${t.next}</h2>${next.length ? shortTable(next, season, t, { label: t.next, team: teamName, heading, venues, compare: (m) => (m === upcoming ? "" : compare(m)) }) : `<p class="muted">${t.noNext}</p>`}</section>
    <section><h2 id="results">${t.results}</h2>${warning}${played.length ? shortTable(played, season, t, { label: t.results, team: teamName, heading, reports, names }) : `<p class="muted">${t.noResults}</p>`}</section>
    ${trendSection(data.trend, season, division, t, t.trendOwn, teamName)}
    ${roundsGrid(played, t)}
    <section><h2 id="players">${t.players}</h2>${players.length ? playersTable(players, season, t) : `<p class="muted">${t.noPlayers}</p>`}</section>`;
  const rounds = document.querySelector(".rounds");
  if (rounds) rounds.parentElement.scrollLeft = rounds.offsetWidth; // the latest rounds, if they don't all fit
  renderTrend(data.trend, t);
  addSectionLinks(t);
}

// The three nearest matches, with the rest folded away.
function shortTable(matches, season, t, options) {
  const rest = matches.slice(3);
  return matchTable(matches.slice(0, 3), season, t, options) + (rest.length
    ? `<details class="help"><summary>${t.moreMatches(rest.length)}</summary>${matchTable(rest, season, t, options)}</details>` : "");
}

const legend = (t) => `<p class="legend muted"><span><span class="mark won"></span> ${t.wins}</span><span><span class="mark lost"></span> ${t.losses}</span></p>`;

// The next match's two teams compared, at the top of the page.
function nextRival(match, compare, t) {
  if (!match) return "";
  const atHome = match.home === teamName;
  return `<section><h2 id="rival">${t.nextRival}: ${teamLink(data.season, match.group.division, atHome ? match.away : match.home)}</h2>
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
  return `<section><h2 id="rounds">${t.byRound}</h2><p class="muted">${t.byRoundNote}</p>${legend(t)}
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
  const trend = current && !teamName.endsWith("(retirat)") && buildTrend(league.groups.filter((g) => g.division === division && g.teams.length), current, teamName);
  const otherDivisions = league.groups.some((g) => g.division !== division && g.teams.some((team) => team.name === teamName));
  const names = new Map(ranking.players.map((p) => [p.id, p.name]));
  data = { season, groups, allGroups: league.groups, ranking, reports, names, trend, venues: league.venues, sharedName: otherDivisions && groups.some((g) => g.phase === 3) };
  data.players = teamPlayers(ranking, division, teamName);
  render();
}).catch(showError);
