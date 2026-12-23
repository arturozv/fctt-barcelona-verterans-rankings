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

const divisionId = (division) => `division-${division.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")}`; // 4a "A": division-4a-a

function renderIndex(t) {
  $("heading").textContent = `${t.league} · ${t.standings}`;
  $("status").textContent = resultsUntil(splitMatches(data.groups.flatMap((g) => g.matches)).played, t);
  const favourites = favouriteTeams(data.season, data.ranking);
  // The latest group of each of the reader's teams.
  const own = new Set([...favourites].map((key) => data.groups.find((g) => g.teams.some((team) => teamKey(g.division, team.name) === key))).filter(Boolean));
  const table = (g, label, id) => `<div>
      <h3${id ? ` id="${id}"` : ""}><a href="${escapeHtml(groupUrl(data.season, g.id))}">${escapeHtml(label)}</a></h3>
      ${g.teams.length ? standingsTable(g, data.season, t, { favourites }) : ""}</div>`;
  const divisions = [...new Set(data.groups.map((g) => g.division))];
  $("content").innerHTML = `<p class="siblings">${divisions.map((division) => `<a href="#${divisionId(division)}">${escapeHtml(division)}</a>`).join(" ")}</p>
    ${leagueHelp(t)}${own.size ? `<section><h2 id="your-groups">${t.yourGroups}</h2><div class="groups">${[...own].map((g) =>
      table(g, `Veterans ${g.division} · ${groupLabel(g, t)}`)).join("")}</div></section>` : ""}${divisions.map((division) => `<section><h2 id="${divisionId(division)}">Veterans ${escapeHtml(division)}</h2>
    <div class="groups">${data.groups.filter((g) => g.division === division).map((g) => table(g, groupLabel(g, t), `group-${g.id}`)).join("")}</div></section>`).join("")}`;
  addSectionLinks(t);
}

function renderGroup(group, t) {
  const { next, played } = splitMatches(group.matches.map((m) => ({ ...m, group })));
  const title = `Veterans ${group.division} · ${groupLabel(group, t)}`;
  document.title = `${title} · ${t.league}`;
  $("heading").textContent = title;
  $("status").textContent = resultsUntil(played, t);
  const siblings = data.groups.filter((g) => g.division === group.division);
  const options = { reports: data.reports, names: data.names, heading: (m) => escapeHtml(roundLabel(group, m.round, t)), headingId: (m) => roundId(m) };
  const earlier = splitMatches(siblings.flatMap((g) => g.matches.map((m) => ({ ...m, group: g })))).played;
  const compare = (match) => comparison(match, earlier, data, t);
  const favourites = favouriteTeams(data.season, data.ranking);
  const favourite = [...favourites].find((key) => group.teams.some((team) => teamKey(group.division, team.name) === key));
  const trend = group.teams.length ? buildTrend(siblings.filter((g) => g.teams.length), group, favourite?.split("|")[1]) : null;
  // A round's link is the same before and after it is played. If it is split, the pending matches get another.
  const isPlayed = new Set(played.map((m) => m.round));
  const roundId = (m) => `round-${m.round}${!m.score && isPlayed.has(m.round) ? "-pending" : ""}`;
  // Keep each round together even if one of its matches was moved.
  next.sort((a, b) => a.round - b.round);
  played.sort((a, b) => b.round - a.round);
  $("content").innerHTML = `<p class="siblings">${siblings.map((g) => (g === group ? `<strong>${escapeHtml(groupLabel(g, t))}</strong>`
    : `<a href="${escapeHtml(groupUrl(data.season, g.id))}">${escapeHtml(groupLabel(g, t))}</a>`)).join(" ")}</p>
    ${group.teams.length ? `<section><h2 id="standings">${t.standings}</h2>${standingsTable(group, data.season, t, { favourites: favourites })}${leagueHelp(t)}</section>` : ""}
    ${groupChances(group, data.season, t, favourites)}
    ${trendSection(trend, data.season, group.division, t, t.trendYours)}
    ${resultsGrid(group, siblings, t)}
    ${teamStrength(group, t)}
    <div class="columns">
      <section><h2 id="next">${t.next}</h2>${next.length ? matchTable(next, data.season, t, { ...options, label: t.next, compare }) : `<p class="muted">${t.noNext}</p>`}</section>
      <section><h2 id="results">${t.results}</h2>${played.length ? matchTable(played, data.season, t, { ...options, label: t.results }) : `<p class="muted">${t.noResults}</p>`}</section>
    </div>`;
  renderTrend(trend, t);
  addSectionLinks(t);
}

const dayMonth = (date) => date.split("-").slice(1).reverse().map(Number).join("/"); // 2027-02-16: 16/2

// Every home match of each team in a row. The second phase also counts the matches of the first one.
function resultsGrid(group, siblings, t) {
  if (!group.teams.length) return "";
  const teams = group.teams.filter((team) => !team.name.endsWith("(retirat)"));
  const matches = siblings.filter((g) => g.phase <= group.phase).flatMap((g) => g.matches);
  const cell = (home, away) => {
    if (home === away) return '<td class="self"></td>';
    const match = matches.find((m) => m.home === home.name && m.away === away.name);
    if (!match) return "<td></td>";
    if (!match.score) return `<td class="muted">${dayMonth(match.date)}</td>`;
    const [us, them] = match.score;
    return `<td class="${us > them ? "up" : "down"}" title="${escapeHtml(`${home.name} – ${away.name}`)}">${us}–${them}</td>`;
  };
  return `<section><h2 id="grid">${t.grid}</h2><p class="muted">${t.gridNote}</p>
    <div class="scroll"><table class="grid-table" aria-label="${t.grid}"><thead><tr><th scope="col">${t.teams}</th>${teams.map((team) =>
      `<th scope="col" title="${escapeHtml(team.name)}" aria-label="${escapeHtml(team.name)}">${team.position}</th>`).join("")}</tr></thead>
    <tbody>${teams.map((home) => `<tr><th scope="row"><span class="position">${home.position}</span> ${teamLink(data.season, group.division, home.name)}</th>
      ${teams.map((away) => cell(home, away)).join("")}</tr>`).join("")}</tbody></table></div></section>`;
}

// Each team's players by ranking points.
function teamStrength(group, t) {
  const teams = group.teams.map(({ name }) => ({ name, players: teamPlayers(data.ranking, group.division, name).filter((p) => p.played) })).filter((team) => team.players.length);
  if (!teams.length) return "";
  const scale = dotScale(teams.flatMap((team) => team.players.map((p) => p.points)));
  return `<section><h2 id="strength">${t.strength}</h2><p class="muted">${t.strengthNote}</p><div class="strips">${teams.map(({ name, players }) =>
    `<div>${teamLink(data.season, group.division, name)}</div>${dotTrack(scale, `${name}: ${players.map((p) => `${p.name} ${p.points}`).join(", ")}`,
      players.map((p) => dot(scale.at(p.points), `${p.name} · ${p.points}`)).join(""))}`).join("")}<div class="axis-label"></div>${dotAxis(scale)}</div></section>`;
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
