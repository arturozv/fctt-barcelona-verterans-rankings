// Columns in display order: [key, CSS class]. "medium" and "wide" hide on small screens.
const COLUMNS = [
  ["position", ""], ["licence", "medium"], ["name", "text"], ["club", "text medium"], ["division", "text wide"],
  ["played", "medium"], ["won", "medium"], ["lost", "medium"], ["wonPct", "medium"],
  ["gamesWon", "wide"], ["gamesLost", "wide"], ["gamesPct", "wide"],
  ["points", ""], ["week", ""], ["initial", "medium"], ["difference", ""],
];
const TEXT_COLUMNS = ["name", "club", "division"];

const state = {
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

function cell(p, key, t) {
  const more = p.teams.length > 1 ? ` <span class="more">${t.moreTeams(p.teams.length - 1)}</span>` : "";
  switch (key) {
    case "position": {
      const move = p.move ? `${p.move > 0 ? "▲" : "▼"}${Math.abs(p.move)}` : "";
      return `${p.position}${state.data.comparedWith ? ` <span class="move ${tone(p.move)}">${move}</span>` : ""}`;
    }
    case "name":
      return `${playerLink(state.data.season, p)}
        <span class="small-club">${escapeHtml(p.club)}${more}</span>`;
    case "club": return teamLink(state.data.season, p.division, p.club) + more;
    case "wonPct": case "gamesPct": return `${p[key]}%`;
    case "week": return p.week === undefined ? "" : `<span class="${tone(p.week)}">${signed(p.week)}</span>`;
    case "difference": return `<span class="${tone(p.difference)}">${signed(p.difference)}</span>`;
    default: return escapeHtml(p[key]);
  }
}

function rows(players, t) {
  const columns = visibleColumns();
  return players.map((p) => {
    const followed = preferences.followed.has(p.id);
    const label = escapeHtml(`${followed ? t.unfollow : t.follow}: ${p.name}`);
    const cells = columns.map(([key, css]) => `<td class="${css} ${key}">${cell(p, key, t)}</td>`).join("");
    return `<tr class="player${p.id === preferences.me ? " mine" : ""}"><td><button type="button" class="star" data-follow="${p.id}" aria-pressed="${followed}"
      aria-label="${label}" title="${label}">${followed ? "★" : "☆"}</button></td>${cells}</tr>`;
  }).join("");
}

function render() {
  const t = renderTexts();
  document.title = t.title;
  $("search").placeholder = t.search;
  $("search").setAttribute("aria-label", t.search);
  $("clear").title = t.clear;
  $("clear").setAttribute("aria-label", t.clear);
  $("clear").hidden = !$("search").value;
  if (!state.data) return;

  const { updated, comparedWith, season } = state.data;
  $("status").textContent = `${t.updated} ${formatDate(updated)}.${comparedWith ? ` ${t.comparedWith} ${formatDate(comparedWith)}.` : ""}`;
  setSeasonLinks(season);
  $("changed-filter").hidden = !comparedWith;
  $("hint").hidden = Boolean(preferences.me);

  const columns = visibleColumns();
  const open = $("help").firstElementChild?.open;
  $("help").innerHTML = abbreviations(t, ["position", "licence", "played", "won", "lost", "gamesWon", "gamesLost", "pct", "points",
    ...(comparedWith ? ["week"] : []), "initial", "difference"], comparedWith ? "" : t.noComparison);
  $("help").firstElementChild.open = open;
  document.querySelector("main table").setAttribute("aria-label", t.title);
  $("columns").innerHTML = `<th><span class="visually-hidden">${t.follow}</span></th>${columns.map(([key, css]) => {
    const sorted = state.sort === key ? ` aria-sort="${state.ascending ? "ascending" : "descending"}"` : "";
    return `<th scope="col" class="${css}"${sorted}><button type="button" data-sort="${key}" title="${t[key][1]}">${t[key][0]}</button></th>`;
  }).join("")}`;

  const players = visiblePlayers();
  const filtering = $("search").value.trim() || (comparedWith && $("changed").checked);
  const followed = filtering ? [] : players.filter((p) => preferences.followed.has(p.id));
  const heading = (id, text) => `<tr class="section"><td colspan="${columns.length + 1}" id="${id}">${text}</td></tr>`;
  $("followed").innerHTML = followed.length ? heading("followed-players", t.followed) + rows(followed, t) : "";
  $("players").innerHTML = (followed.length ? heading("all-players", t.everyone) : "")
    + (rows(players, t) || `<tr class="empty"><td colspan="${columns.length + 1}">${t.empty}</td></tr>`);
  $("count").textContent = t.count(players.length);
  addSectionLinks(t);
}

async function showSeason(season) {
  const data = await getJson(season);
  if ($("season").value !== season) return; // another season was chosen meanwhile
  state.data = { ...data, players: data.players.map(prepare) };
  if (state.sort === "week" && !data.comparedWith) Object.assign(state, { sort: "position", ascending: true });
  render();
}

$("season").addEventListener("change", (event) => {
  history.replaceState(null, "", `?season=${event.target.value}`);
  showSeason(event.target.value).catch(showError);
});
$("search").addEventListener("input", render);
$("clear").addEventListener("click", () => {
  $("search").value = "";
  $("search").focus();
  render();
});
$("changed").addEventListener("change", render);

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { lang, sort, follow } = button.dataset;
  if (lang) {
    setLanguage(lang);
  } else if (sort) {
    state.ascending = state.sort === sort ? !state.ascending : ["position", "licence", ...TEXT_COLUMNS].includes(sort);
    state.sort = sort;
  } else if (follow) {
    toggleFollowed(follow);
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
