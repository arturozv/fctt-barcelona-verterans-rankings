// The page of a reader who marked themselves as a player: their next matches, ranking, teams and who they follow.
let data = null;

function render() {
  const t = renderTexts();
  document.title = `${t.home} · ${t.title}`;
  $("heading").textContent = t.home;
  if (!data) return;
  const { season, ranking, groups } = data;
  setSeasonLinks(season);
  $("content").innerHTML = "";
  const player = ranking.players.find((p) => p.id === preferences.me);
  if (!preferences.me) {
    $("status").innerHTML = `${t.hint} <a href="index.html?season=${season}">${t.ranking}</a>`;
    return;
  }
  if (!player) {
    const earlier = $("season").selectedOptions[0].nextElementSibling;
    $("status").innerHTML = `${t.notInRanking}${earlier ? ` <a href="home.html?season=${earlier.value}">${t.showSeason(earlier.textContent)}</a>` : ""}`;
    return;
  }
  $("heading").textContent = player.name;
  const updated = resultsUntil(splitMatches(groups.flatMap((g) => g.matches)).played, t);
  $("status").textContent = `${t.updated} ${formatDate(ranking.updated)}. ${updated}`;

  const own = myTeams(ranking).map(withMatches);
  own.sort((a, b) => b.played - a.played || lastPlayed(b).localeCompare(lastPlayed(a)));
  const [main, ...others] = own;
  const when = (match) => match.date + (match.time || ""); // at the same time, the main team goes first
  const next = own.filter((team) => team.next).sort((a, b) => when(a.next).localeCompare(when(b.next)));
  const latest = own.filter((team) => team.results.length).sort((a, b) => when(b.results[0]).localeCompare(when(a.results[0])));
  const favourites = favouriteTeams(season, ranking);
  $("content").innerHTML = `
    <section><h2 id="next">${next.length > 1 ? t.next : t.nextMatch}</h2>${next.map((team) => oneMatch(team, team.next, t)).join("") || `<p class="muted">${t.noNext}</p>`}</section>
    <section><h2 id="ranking">${t.yourRanking}</h2><dl id="stats">${playerStats(player, ranking.comparedWith, t)}</dl>
      <p><a href="player.html?season=${season}&id=${player.id}">${t.profile}</a></p></section>
    <div class="columns">
      <section>${main.group ? `<h2 id="standings">${t.standings} · ${groupLink(main.group, t)}</h2>${standingsTable(main.group, season, t, { favourites })}${main.group.chances ? `<h3 id="chances">${t.chances}</h3>${teamChances(main.group, main.name, t)}` : ""}${leagueHelp(t)}` : ""}
        ${others.length ? `<h3 id="other-teams">${t.otherTeams}</h3><ul class="own-matches">${others.map((team) => teamLine(team, t)).join("")}</ul>` : ""}</section>
      <section><h2 id="results">${t.latest}</h2>${latest.map((team) => oneMatch(team, team.results[0], t) + ownMatches(team.results[0], t)).join("") || `<p class="muted">${t.noResults}</p>`}</section>
    </div>
    ${following(own, t)}`;
  addSectionLinks(t);
}

const groupLink = (group, t) => `<a href="${escapeHtml(groupUrl(data.season, group.id))}">${escapeHtml(`Veterans ${group.division} · ${groupLabel(group, t)}`)}</a>`;

// Add a team's current group, next match and results, latest first.
function withMatches(team) {
  const groups = data.groups.filter((g) => g.division === team.division);
  const { next, played } = splitMatches(groups.flatMap((group) => group.matches
    .filter((m) => m.home === team.name || m.away === team.name).map((m) => ({ ...m, group }))));
  return { ...team, group: groups.find((g) => g.teams.some(({ name }) => name === team.name)), next: next.find(isComparable), results: played };
}

const singlesOf = (match) => (data.reports[match.id] || []).filter(([home, away]) => home.includes(preferences.me) || away.includes(preferences.me));
const lastPlayed = (team) => team.results.find((m) => singlesOf(m).length)?.date || "";

function oneMatch(team, match, t) {
  const { season, venues, reports, names } = data;
  return matchTable([match], season, t, {
    label: match.score ? t.latest : t.nextMatch, team: team.name, reports, names, venues: match.score ? undefined : venues,
    heading: (m) => groupLink(m.group, t),
    compare: (m) => comparison(m, team.results, data, t, team.name),
  });
}

// The reader's own part in a team match, from their side.
function ownMatches(match, t) {
  if (!data.reports[match.id]) return "";
  const { season, names, ratings } = data;
  const list = singlesOf(match).map(([home, away, games]) => {
    const atHome = home.includes(preferences.me);
    const [us, them] = atHome ? [home, away] : [away, home];
    const mine = atHome ? games : games.map(([h, a]) => [a, h]);
    const [won, lost] = gamesWon(mine);
    const partner = us.filter((p) => p !== preferences.me);
    const [letter, label] = won > lost ? t.win : t.loss;
    return `<li><strong>${won}–${lost}</strong> <span class="${won > lost ? "up" : "down"}" title="${label}">${letter}</span>
      ${playerLinks(them, season, names, ratings)}${partner.length ? ` <span class="muted">${t.doublesWith}</span> ${playerLinks(partner, season, names)}` : ""}
      <div class="muted">${gameScores(mine)}</div></li>`;
  });
  return list.length ? `<h3>${t.yourMatches}</h3><ul class="own-matches">${list.join("")}</ul>` : `<p class="muted">${t.didNotPlay}</p>`;
}

function teamLine(team, t) {
  const row = team.group?.teams.find(({ name }) => name === team.name);
  return `<li>${teamLink(data.season, team.division, team.name)}
    <div class="muted">${team.group ? `${groupLink(team.group, t)} · ${t.position[1]} ${row.position} · ${row.points} ${t.leaguePoints[0].toLowerCase()}` : `Veterans ${escapeHtml(team.division)}`}</div></li>`;
}

function following(own, t) {
  const { season, ranking } = data;
  const players = ranking.players.filter((p) => preferences.followed.has(p.id) && p.id !== preferences.me);
  const teams = followedTeams(season).filter((key) => !own.some((team) => team.key === key)).map((key) => {
    const [division, name] = key.split("|");
    return withMatches({ key, division, name });
  });
  const table = `<div class="scroll"><table class="roster" aria-label="${t.followed}"><thead><tr>
    ${["position", "name", "points", "difference"].map((key) => `<th scope="col" class="${key === "name" ? "text" : ""}" title="${t[key][1]}">${t[key][0]}</th>`).join("")}</tr></thead>
    <tbody>${players.map((p) => `<tr><td class="position">${p.position}</td><td class="text">${playerLink(season, p)}</td>
      <td class="points">${p.points}</td><td>${change(p.points - p.initial)}</td></tr>`).join("")}</tbody></table></div>`;
  return `<section><h2 id="following">${t.following}</h2>${players.length ? table : ""}
    ${teams.map((team) => `<h3>${teamLink(season, team.division, team.name)}</h3>${[team.next, team.results[0]].filter(Boolean).map((m) => oneMatch(team, m, t)).join("")}`).join("")}
    ${players.length || teams.length ? "" : `<p class="muted">${t.followHint}</p>`}</section>`;
}

renderTexts();
loadSeasons().then(async (season) => {
  shownSeason = season;
  const [ranking, league, reports] = await Promise.all(["", "-league", "-matches"].map((name) => getJson(season + name)));
  data = {
    season, ranking, reports, venues: league.venues, allGroups: league.groups, groups: sortGroups(league.groups),
    names: new Map(ranking.players.map((p) => [p.id, p.name])), ratings: new Map(ranking.players.map((p) => [p.id, p.points])),
  };
  render();
}).catch(showError);
