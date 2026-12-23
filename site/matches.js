// Standings and match lists, shared by the league and team pages.
const groupUrl = (season, id) => `league.html?${new URLSearchParams({ season, group: id })}`;
const isWithdrawn = (match) => [match.home, match.away].some((name) => name.endsWith("(retirat)"));
const today = () => new Date().toLocaleDateString("sv", { timeZone: "Europe/Madrid" }); // YYYY-MM-DD
const matchDate = (date) => new Date(`${date}T12:00`).toLocaleDateString(preferences.lang, { weekday: "short", day: "numeric", month: "short" });
const byDate = (a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`) || a.id - b.id;

function groupLabel(group, t) {
  const name = /^(\d+|[A-Z])$/.test(group.group) ? `${t.group} ${group.group}` : group.group;
  return group.phase === 2 ? `${name} (${t.phase(2)})` : name;
}

// Play-off rounds have their own names; the others are just numbered.
const roundLabel = (group, round, t) => (group.phase === 3 && group.rounds[round]) || `${t.round} ${round}`;

// Groups in display order: by division, latest phase first.
const sortGroups = (groups) => groups.sort((a, b) =>
  a.division.localeCompare(b.division) || b.phase - a.phase || a.id.localeCompare(b.id));

// Split matches into the ones to play, soonest first, and the played ones, latest first.
function splitMatches(matches) {
  const sorted = matches.filter((m) => !isWithdrawn(m)).sort(byDate);
  return { next: sorted.filter((m) => !m.score), played: sorted.filter((m) => m.score).reverse() };
}

const leagueHelp = (t) => abbreviations(t, ["position", "played", "won", "lost", "gamesWon", "gamesLost", "leaguePoints"]);

// `favourites` are the team keys to highlight.
function standingsTable(group, season, t, { current, favourites } = {}) {
  const columns = [["position", "position"], ["teams", "text"], ["played", ""], ["won", ""], ["lost", ""],
    ["gamesWon", "medium"], ["gamesLost", "medium"], ["leaguePoints", ""]];
  const head = columns.map(([key, css]) => {
    const [short, long] = key === "teams" ? [t.teams, t.teams] : t[key];
    return `<th scope="col" class="${css}" title="${long}">${short}</th>`;
  }).join("");
  const rows = group.teams.map((team) => `<tr class="${team.name === current ? "current" : ""}${favourites?.has(teamKey(group.division, team.name)) ? " mine" : ""}">
    <td class="position">${team.position}</td>
    <td class="text">${team.name === current ? escapeHtml(team.name) : teamLink(season, group.division, team.name)}</td>
    <td>${team.played}</td><td>${team.won}</td><td>${team.lost}</td>
    <td class="medium">${team.games_won}</td><td class="medium">${team.games_lost}</td>
    <td class="points"${team.adjustment ? ` title="${t.adjustment(signed(team.adjustment))}"` : ""}>${team.points}${team.adjustment ? "*" : ""}</td></tr>`).join("");
  const notes = group.teams.filter((team) => team.adjustment)
    .map((team) => `<p class="muted">* ${escapeHtml(team.name)}: ${t.adjustment(signed(team.adjustment))}</p>`).join("");
  return `<div class="scroll"><table class="standings" aria-label="${escapeHtml(`${t.standings}, ${group.division}, ${groupLabel(group, t)}`)}"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>${notes}`;
}

// Matches carry their group in `match.group`. `team` marks whose matches they are;
// `heading(match)` starts a new section whenever its text changes.
function matchTable(matches, season, t, { label, team, heading, venues, reports = {}, names, compare } = {}) {
  const name = (match, side) => {
    const own = match[side];
    if (own === "BYE" || own === team) return escapeHtml(own);
    return teamLink(season, match.group.division, own);
  };
  const result = (match) => {
    if (!match.score) return match.date < today() ? `<span class="muted">${t.noResult}</span>` : "–";
    const [home, away] = match.score;
    const score = reports[match.id] ? `<button type="button" class="report-toggle" aria-expanded="false" aria-label="${home}–${away}. ${t.showMatches}" title="${t.showMatches}">${home}–${away}</button>` : `${home}–${away}`;
    if (!team) return score;
    const won = match.home === team ? home > away : away > home;
    const [letter, label] = won ? t.win : t.loss;
    return `${score} <span class="${won ? "up" : "down"}" title="${label}">${letter}</span>`;
  };
  let section;
  return `<div class="scroll"><table class="matches" aria-label="${label}"><tbody>${matches.map((match) => {
    const title = heading?.(match);
    const start = title !== section ? `<tr class="section"><td colspan="4">${title}</td></tr>` : "";
    section = title;
    const [home, away] = match.score || [0, 0];
    const note = match.note === "C.Camp" ? t.fieldChange : match.note;
    const venue = venues?.[match.home];
    const compared = compare && isComparable(match) ? compare(match) : "";
    const button = compared ? `<button type="button" class="report-toggle" aria-expanded="false">${t.compare}</button>` : "";
    return `${start}<tr>
      <td class="text when">${matchDate(match.date)}${match.time ? ` <span class="time">${match.time}</span>` : ""}
        ${team ? `<div class="muted">${escapeHtml(roundLabel(match.group, match.round, t))}</div>` : ""}</td>
      <td class="home${home > away ? " winner" : ""}">${name(match, "home")}</td>
      <td class="score">${result(match)}${note ? `<div class="muted">${escapeHtml(note)}</div>` : ""}</td>
      <td class="text${away > home ? " winner" : ""}">${name(match, "away")}</td></tr>
      ${reports[match.id] ? reportRow(reports[match.id], season, names, t) : ""}
      ${venue || button ? `<tr class="venue"><td></td><td colspan="3" class="text muted">${venue ? `<div>${escapeHtml(venue)}</div>` : ""}${button}</td></tr>` : ""}
      ${compared ? `<tr class="report compare" hidden><td colspan="4">${compared}</td></tr>` : ""}`;
  }).join("")}</tbody></table></div>`;
}

const isComparable = (match) => !match.score && match.date >= today() && match.home !== "BYE" && match.away !== "BYE";

function teamPlayers(ranking, division, name) {
  return ranking.players.flatMap((player) => {
    // A player can be listed twice when two teams of a club share a name.
    const entries = player.teams.filter((team) => team.division === division && team.club === name);
    const sum = (field) => entries.reduce((total, team) => total + team[field], 0);
    return entries.length ? [{ ...player, played: sum("played"), won: sum("won") }] : [];
  });
}

// Both teams' players side by side, and the earlier matches between them. `team` goes first.
function comparison(match, played, { season, ranking, reports, names }, t, team = match.home) {
  const rival = team === match.home ? match.away : match.home;
  const sides = [team, rival].map((name) => [name, teamPlayers(ranking, match.group.division, name)]);
  const most = Math.max(...sides.flatMap(([, players]) => players.map((p) => p.points)));
  const previous = played.filter((m) => [m.home, m.away].includes(team) && [m.home, m.away].includes(rival));
  return `<div class="rivals">${sides.map(([name, players]) => `<div><h3>${escapeHtml(name)}</h3>${players.length ? `<ul>${players.map((p) => `<li>
      <div class="who">${playerLink(season, p)}<strong>${p.points}</strong></div>
      <div class="who"><div class="bar"><span class="rating-bar" style="width:${(100 * p.points) / most}%"></span></div>
        <span class="muted nowrap">${p.played} ${t.played[0]} · ${percent(p.won, p.played - p.won)}%</span></div></li>`).join("")}</ul>` : `<p class="muted">${t.noPlayers}</p>`}</div>`).join("")}</div>
    ${previous.length ? `<h3>${t.previous}</h3>${matchTable(previous, season, t, { label: t.previous, team, reports, names })}` : ""}`;
}

function reportRow(singles, season, names, t) {
  return `<tr class="report" hidden><td colspan="4"><table aria-label="${t.matches}">${singles.map(([home, away, games]) => {
    const [h, a] = gamesWon(games);
    return `<tr><td class="home${h > a ? " winner" : ""}">${playerLinks(home, season, names)}</td><td class="score">${h}–${a}</td>
      <td class="text${a > h ? " winner" : ""}">${playerLinks(away, season, names)}<div class="muted">${gameScores(games)}</div></td></tr>`;
  }).join("")}</table></td></tr>`;
}

document.addEventListener("click", (event) => {
  const button = event.target.closest(".report-toggle");
  if (!button) return;
  const row = button.closest("tr").nextElementSibling;
  row.hidden = !row.hidden;
  button.setAttribute("aria-expanded", !row.hidden);
});

const resultsUntil = (played, t) => (played.length ? `${t.resultsUntil} ${formatDate(`${played[0].date}T12:00`)}.` : t.noResults);

// Links are only valid within a season, so another season starts at its list of groups, or at the reader's own page.
$("season").addEventListener("change", (event) => {
  const season = event.target.value;
  event.target.value = shownSeason; // what the page still shows if the reader comes back
  location.href = `${location.pathname.endsWith("home.html") ? "home" : "league"}.html?season=${season}`;
});
for (const button of document.querySelectorAll("[data-lang]")) {
  button.addEventListener("click", () => {
    setLanguage(button.dataset.lang);
    render();
  });
}
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  loadPreferences();
  render();
});
let shownSeason;
