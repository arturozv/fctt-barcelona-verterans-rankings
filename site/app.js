// Columns in display order: [key, CSS class]. "medium" and "wide" hide on small screens.
const COLUMNS = [
  ["position", ""], ["licence", "medium"], ["name", "text"], ["club", "text medium"], ["division", "text wide"],
  ["played", "medium"], ["won", "medium"], ["lost", "medium"], ["wonPct", "medium"],
  ["gamesWon", "wide"], ["gamesLost", "wide"], ["gamesPct", "wide"],
  ["points", ""], ["week", ""], ["initial", "medium"], ["difference", ""],
];
const TEXT_COLUMNS = ["name", "club", "division"];

const state = {
  open: new Set(),
  sort: "position",
  ascending: true,
  data: null,
};

const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// Flatten a player into one value per column, adding up all their teams.
function prepare(player) {
  const sum = (field) => player.teams.reduce((total, team) => total + team[field], 0);
  const [won, lost, gamesWon, gamesLost] = ["won", "lost", "games_won", "games_lost"].map(sum);
  return {
    ...player,
    licence: Number(player.id),
    club: player.teams[0].club,
    division: player.teams[0].division,
    played: sum("played"), won, lost, wonPct: percent(won, lost),
    gamesWon, gamesLost, gamesPct: percent(gamesWon, gamesLost),
    difference: player.points - player.initial,
    move: player.week?.position,
    weekPlayed: player.week?.played,
    weekWon: player.week?.won,
    week: player.week?.points,
    searchText: plain([player.name, ...player.teams.map((team) => team.club)].join(" ")),
  };
}

const visibleColumns = () => COLUMNS.filter(([key]) => key !== "week" || state.data.comparedWith);
const hasChanged = (p) => Boolean(p.week || p.weekPlayed);

function visiblePlayers() {
  const words = plain($("search").value).split(/\s+/).filter(Boolean);
  const { sort, ascending } = state;
  return state.data.players
    .filter((p) => words.every((word) => p.searchText.includes(word) || p.id.startsWith(word)))
    .filter((p) => !state.data.comparedWith || !$("changed").checked || hasChanged(p))
    .sort((a, b) => {
      if (a[sort] === undefined || b[sort] === undefined) return (a[sort] === undefined) - (b[sort] === undefined);
      const order = TEXT_COLUMNS.includes(sort) ? a[sort].localeCompare(b[sort], "ca") : a[sort] - b[sort];
      return (ascending ? order : -order) || a.position - b.position;
    });
}

function cell(p, key, t, section) {
  const more = p.teams.length > 1 ? ` <span class="more">${t.moreTeams(p.teams.length - 1)}</span>` : "";
  switch (key) {
    case "position": {
      const move = p.move ? `${p.move > 0 ? "▲" : "▼"}${Math.abs(p.move)}` : "";
      return `${p.position}${state.data.comparedWith ? ` <span class="move ${tone(p.move)}">${move}</span>` : ""}`;
    }
    case "name":
      return `<button type="button" class="name" data-open="${section}-${p.id}" aria-expanded="${state.open.has(`${section}-${p.id}`)}">${escapeHtml(p.name)}</button>
        <span class="small-club">${escapeHtml(p.club)}${more}</span>`;
    case "club": return teamLink(state.data.season, p.division, p.club) + more;
    case "wonPct": case "gamesPct": return `${p[key]}%`;
    case "week": return p.week === undefined ? "" : `<span class="${tone(p.week)}">${signed(p.week)}</span>`;
    case "difference": return `<span class="${tone(p.difference)}">${signed(p.difference)}</span>`;
    default: return escapeHtml(p[key]);
  }
}

function detail(p, t, span) {
  const head = ["club", "division", "played", "won", "lost", "gamesWon", "gamesLost"]
    .map((key, i) => `<th scope="col" class="${i < 2 ? "text" : ""}" title="${t[key][1]}">${t[key][0]}</th>`).join("");
  const teams = p.teams.map((team) => `<tr><td class="text">${teamLink(state.data.season, team.division, team.club)}</td><td class="text">${escapeHtml(team.division)}</td>
    ${["played", "won", "lost", "games_won", "games_lost"].map((f) => `<td>${team[f]}</td>`).join("")}</tr>`).join("");
  const week = p.weekPlayed > 0 ? `<p>${t.weekMatches(p.weekPlayed, p.weekWon)}</p>` : "";
  return `<tr class="detail"><td colspan="${span}">${week}<p class="muted">${t.licence[1]} ${p.id}</p>
    <p><a href="player.html?season=${state.data.season}&id=${p.id}">${t.details}</a></p>
    <table><thead><tr>${head}</tr></thead><tbody>${teams}</tbody></table></td></tr>`;
}

function rows(players, t, section) {
  const columns = visibleColumns();
  return players.map((p) => {
    const followed = preferences.followed.has(p.id);
    const label = escapeHtml(`${followed ? t.unfollow : t.follow}: ${p.name}`);
    const cells = columns.map(([key, css]) => `<td class="${css} ${key}">${cell(p, key, t, section)}</td>`).join("");
    return `<tr class="player"><td><button type="button" class="star" data-follow="${p.id}" aria-pressed="${followed}"
      aria-label="${label}" title="${label}">${followed ? "★" : "☆"}</button></td>${cells}</tr>
      ${state.open.has(`${section}-${p.id}`) ? detail(p, t, columns.length + 1) : ""}`;
  }).join("");
}

function render() {
  const t = renderTexts();
  document.title = t.title;
  $("search").placeholder = t.search;
  $("search").setAttribute("aria-label", t.search);
  if (!state.data) return;

  const { updated, comparedWith, season } = state.data;
  $("status").textContent = `${t.updated} ${formatDate(updated)}. ${comparedWith ? `${t.comparedWith} ${formatDate(comparedWith)}` : t.noComparison}.`;
  setSeasonLinks(season);
  $("changed-filter").hidden = !comparedWith;

  const columns = visibleColumns();
  $("columns").innerHTML = `<th></th>${columns.map(([key, css]) => {
    const sorted = state.sort === key ? ` aria-sort="${state.ascending ? "ascending" : "descending"}"` : "";
    return `<th scope="col" class="${css}"${sorted}><button type="button" data-sort="${key}" title="${t[key][1]}">${t[key][0]}</button></th>`;
  }).join("")}`;

  const players = visiblePlayers();
  const filtering = $("search").value.trim() || (comparedWith && $("changed").checked);
  const followed = filtering ? [] : players.filter((p) => preferences.followed.has(p.id));
  const heading = (text) => `<tr class="section"><td colspan="${columns.length + 1}">${text}</td></tr>`;
  $("followed").innerHTML = followed.length ? heading(t.followed) + rows(followed, t, "followed") : "";
  $("players").innerHTML = (followed.length ? heading(t.everyone) : "")
    + (rows(players, t, "all") || `<tr class="empty"><td colspan="${columns.length + 1}">${t.empty}</td></tr>`);
  $("count").textContent = t.count(players.length);
}

async function showSeason(season) {
  const data = await getJson(season);
  if ($("season").value !== season) return; // another season was chosen meanwhile
  state.data = { ...data, players: data.players.map(prepare) };
  state.open.clear();
  if (state.sort === "week" && !data.comparedWith) Object.assign(state, { sort: "position", ascending: true });
  render();
}

$("season").addEventListener("change", (event) => {
  history.replaceState(null, "", `?season=${event.target.value}`);
  showSeason(event.target.value).catch(showError);
});
$("search").addEventListener("input", render);
$("changed").addEventListener("change", render);

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { lang, sort, follow, open } = button.dataset;
  if (lang) {
    setLanguage(lang);
  } else if (sort) {
    state.ascending = state.sort === sort ? !state.ascending : ["position", "licence", ...TEXT_COLUMNS].includes(sort);
    state.sort = sort;
  } else if (follow) {
    toggleFollowed(follow);
  } else if (open) {
    state.open.delete(open) || state.open.add(open);
  } else return;

  // Rendering replaces the buttons, so give focus back to the same one.
  const [key, value] = Object.entries(button.dataset)[0];
  const body = button.closest("tbody")?.id;
  render();
  if (!button.isConnected) {
    const selector = `[data-${key}="${value}"]`;
    ((body && $(body).querySelector(selector)) || document.querySelector(selector))?.focus({ preventScroll: true });
  }
});

// Coming back from a player page, pick up any change made there.
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  loadPreferences();
  render();
});

renderTexts();
loadSeasons().then(showSeason).catch(showError);
