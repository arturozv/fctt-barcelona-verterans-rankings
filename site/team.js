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
    <section><h2>${t.next}</h2>${next.length ? matchTable(next, season, t, { team: teamName, heading, venues }) : `<p class="muted">${t.noNext}</p>`}</section>
    ${groups.filter((g) => g.teams.length).map((g) => `<section><h2>${t.standings} · ${escapeHtml(groupLabel(g, t))}</h2>
      ${standingsTable(g, season, t, teamName)}</section>`).join("")}
    <section><h2>${t.results}</h2>${warning}${played.length ? matchTable(played, season, t, { team: teamName, heading, reports, names }) : `<p class="muted">${t.noResults}</p>`}</section>
    <section><h2>${t.players}</h2>${players.length ? playersTable(players, season, t) : `<p class="muted">${t.noPlayers}</p>`}</section>`;
}

function playersTable(players, season, t) {
  const head = [["name", "text"], ["points", ""], ["position", ""], ["played", ""], ["won", ""], ["wonPct", ""]]
    .map(([key, css]) => `<th scope="col" class="${css}" title="${t[key][1]}">${t[key][0]}</th>`).join("");
  return `<p class="muted">${t.playersNote}</p><div class="scroll"><table class="roster"><thead><tr>${head}</tr></thead><tbody>${players.map((p) => `<tr>
    <td class="text"><a href="player.html?season=${season}&id=${p.id}">${escapeHtml(p.name)}</a></td>
    <td class="points">${p.points}</td><td>${p.position}</td><td>${p.played}</td><td>${p.won}</td>
    <td>${percent(p.won, p.played - p.won)}%</td></tr>`).join("")}</tbody></table></div>`;
}

const hasTeam = (group) => group.teams.some((team) => team.name === teamName)
  || group.matches.some((m) => m.home === teamName || m.away === teamName);

renderTexts();
loadSeasons().then(async (season) => {
  shownSeason = season;
  const [league, ranking, reports] = await Promise.all([getJson(`${season}-league`), getJson(season), getJson(`${season}-matches`)]);
  const groups = sortGroups(league.groups.filter((g) => g.division === division && hasTeam(g)));
  const players = ranking.players.flatMap((player) => {
    // A player can be listed twice when two teams of a club share a name.
    const entries = player.teams.filter((team) => team.division === division && team.club === teamName);
    const sum = (field) => entries.reduce((total, team) => total + team[field], 0);
    return entries.length ? [{ ...player, played: sum("played"), won: sum("won") }] : [];
  });
  const otherDivisions = league.groups.some((g) => g.division !== division && g.teams.some((team) => team.name === teamName));
  const names = new Map(ranking.players.map((p) => [p.id, p.name]));
  data = { season, groups, players, reports, names, venues: league.venues, sharedName: otherDivisions && groups.some((g) => g.phase === 3) };
  render();
}).catch(showError);
