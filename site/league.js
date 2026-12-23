// Without a group in the address, show the standings of every group.
const groupId = params.get("group");
let data = null;

function render() {
  const t = renderTexts();
  document.title = `${t.league} · ${t.title}`;
  if (!data) return;
  const group = data.groups.find((g) => g.id === groupId);
  setSeasonLinks(data.season, group ? `lligues${data.season}/${group.id}.pdf` : `calendaris_${data.season}.html`);
  if (groupId && !group) {
    $("heading").textContent = t.league;
    $("status").textContent = t.groupNotFound;
  } else if (group) renderGroup(group, t);
  else renderIndex(t);
}

function renderIndex(t) {
  $("heading").textContent = `${t.league} · ${t.standings}`;
  $("status").textContent = resultsUntil(splitMatches(data.groups.flatMap((g) => g.matches)).played, t);
  const favourites = favouriteTeams(data.season, data.ranking);
  // The latest group of each of the reader's teams.
  const own = new Set([...favourites].map((key) => data.groups.find((g) => g.teams.some((team) => teamKey(g.division, team.name) === key))).filter(Boolean));
  const table = (g, label) => `<div>
      <h3><a href="${escapeHtml(groupUrl(data.season, g.id))}">${escapeHtml(label)}</a></h3>
      ${g.teams.length ? standingsTable(g, data.season, t, { favourites }) : ""}</div>`;
  const divisions = [...new Set(data.groups.map((g) => g.division))];
  $("content").innerHTML = `<p class="siblings">${divisions.map((division, i) => `<a href="#division-${i}">${escapeHtml(division)}</a>`).join(" ")}</p>
    ${leagueHelp(t)}${own.size ? `<section><h2>${t.yourGroups}</h2><div class="groups">${[...own].map((g) =>
      table(g, `Veterans ${g.division} · ${groupLabel(g, t)}`)).join("")}</div></section>` : ""}${divisions.map((division, i) => `<section id="division-${i}"><h2>Veterans ${escapeHtml(division)}</h2>
    <div class="groups">${data.groups.filter((g) => g.division === division).map((g) => table(g, groupLabel(g, t))).join("")}</div></section>`).join("")}`;
}

function renderGroup(group, t) {
  const { next, played } = splitMatches(group.matches.map((m) => ({ ...m, group })));
  const title = `Veterans ${group.division} · ${groupLabel(group, t)}`;
  document.title = `${title} · ${t.league}`;
  $("heading").textContent = title;
  $("status").textContent = resultsUntil(played, t);
  const siblings = data.groups.filter((g) => g.division === group.division);
  const options = { reports: data.reports, names: data.names, heading: (m) => escapeHtml(roundLabel(group, m.round, t)) };
  const earlier = splitMatches(siblings.flatMap((g) => g.matches.map((m) => ({ ...m, group: g })))).played;
  const compare = (match) => comparison(match, earlier, data, t);
  // Keep each round together even if one of its matches was moved.
  next.sort((a, b) => a.round - b.round);
  played.sort((a, b) => b.round - a.round);
  $("content").innerHTML = `<p class="siblings">${siblings.map((g) => (g === group ? `<strong>${escapeHtml(groupLabel(g, t))}</strong>`
    : `<a href="${escapeHtml(groupUrl(data.season, g.id))}">${escapeHtml(groupLabel(g, t))}</a>`)).join(" ")}</p>
    ${group.teams.length ? `<section><h2>${t.standings}</h2>${standingsTable(group, data.season, t, { favourites: favouriteTeams(data.season, data.ranking) })}${leagueHelp(t)}</section>` : ""}
    ${groupChances(group, data.season, t, favouriteTeams(data.season, data.ranking))}
    <div class="columns">
      <section><h2>${t.next}</h2>${next.length ? matchTable(next, data.season, t, { ...options, label: t.next, compare }) : `<p class="muted">${t.noNext}</p>`}</section>
      <section><h2>${t.results}</h2>${played.length ? matchTable(played, data.season, t, { ...options, label: t.results }) : `<p class="muted">${t.noResults}</p>`}</section>
    </div>`;
}

renderTexts();
loadSeasons().then(async (season) => {
  shownSeason = season;
  data = await getJson(`${season}-league`);
  if (preferences.me && !groupId) data.ranking = await getJson(season);
  if (groupId) {
    const [reports, ranking] = await Promise.all([getJson(`${season}-matches`), getJson(season)]);
    Object.assign(data, { reports, ranking, names: new Map(ranking.players.map((p) => [p.id, p.name])) });
  }
  sortGroups(data.groups);
  render();
}).catch(showError);
