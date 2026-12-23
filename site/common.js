const TEXTS = {
  ca: {
    lightTheme: ["☀", "Tema clar"], darkTheme: ["☾", "Tema fosc"],
    title: "Rànquing de veterans", season: "Temporada", onlyChanged: "Només amb canvis",
    search: "Cerca per nom, llicència o equip", updated: "Actualitzat el", comparedWith: "Canvis des del",
    noComparison: "Els canvis setmanals es mostren quan hi ha rànquings de dues setmanes diferents",
    count: (n) => `${n} ${n === 1 ? "jugador" : "jugadors"}`,
    followed: "Jugadors que segueixes", everyone: "Tots els jugadors",
    follow: "Segueix", unfollow: "Deixa de seguir", empty: "No s'ha trobat cap jugador.",
    moreTeams: (n) => `+${n} ${n === 1 ? "equip" : "equips"}`,
    error: "No s'han pogut carregar les dades. Torna-ho a provar més tard.",
    unofficial: "Web no oficial. Dades de la RTBTT.", source: "PDF original", contact: "Contacte",
    evolution: "Evolució dels punts de rànquing", start: "Inici",
    log: "Historial de canvis", teams: "Equips", date: "Data", change: "Canvi", thisWeek: "Aquesta setmana", thisSeason: "Aquesta temporada",
    notInSeason: "Aquest jugador no surt al rànquing d'aquesta temporada.",
    logNote: "Només es mostren les actualitzacions amb canvis en els punts o els partits d'aquest jugador.",
    chartHelp: "Fes servir les fletxes per recórrer les dates.",
    ranking: "Rànquing", league: "Lliga", group: "Grup", phase: (n) => `${n}a fase`, round: "Jornada", standings: "Classificació",
    next: "Propers partits", results: "Resultats", players: "Jugadors", resultsUntil: "Resultats fins al",
    matches: "Partits", opponent: "Rival", result: "Resultat", games: "Jocs", doublesWith: "Dobles amb",
    showMatches: "Mostra els partits individuals", noReports: "No hi ha partits individuals d'aquesta temporada.",
    matchesNote: "Segons les actes de la federació. Els dobles no compten per al rànquing. Al costat de cada rival, els seus punts de rànquing actuals.",
    trend: "Punts de lliga per jornada", trendNote: "Punts de lliga acumulats després de cada jornada. La línia gruixuda és la d'aquest equip. Les línies estan una mica separades perquè es vegin els empats.",
    trendAdjustment: "El gràfic no inclou l'ajust de punts de la classificació.",
    rivalPoints: "Resultats segons els punts del rival", rivalPointsNote: "Cada cercle és un partit individual, segons els punts de rànquing actuals del rival.",
    ownPoints: (n) => `Els seus punts: ${n}`, wins: "Guanyats", losses: "Perduts", browseMatches: "Fes servir les fletxes per recórrer els partits.",
    closeness: "Partits ajustats", closenessNote: "Partits individuals segons el resultat, de victòria clara a derrota clara.",
    nextRival: "Proper rival", compare: "Compara els equips", atHome: "A casa", away: "A fora", previous: "Enfrontaments anteriors",
    nextRivalNote: "Jugadors que han jugat amb cada equip, per punts de rànquing actuals. PJ: partits individuals jugats amb l'equip.",
    moreMatches: (n) => `Mostra ${n} ${n === 1 ? "partit" : "partits"} més`, byRound: "Jornada a jornada",
    byRoundNote: "Partits individuals de cada jugador, sense els dobles.",
    noNext: "No hi ha partits pendents al calendari.", noResults: "Encara no hi ha resultats.", noPlayers: "Encara no hi ha jugadors al rànquing amb aquest equip.",
    noResult: "Sense resultat", fieldChange: "Canvi de camp", win: ["G", "Guanyat"], loss: ["P", "Perdut"], leagueSource: "Calendaris originals",
    adjustment: (n) => `Inclou un ajust de ${n} punts`,
    notInLeague: "Aquest equip no surt a la lliga d'aquesta temporada.", groupNotFound: "Aquest grup no existeix en aquesta temporada.",
    sameName: "El play-off barreja equips de diverses divisions i aquest club en té més d'un amb el mateix nom. Alguns d'aquests partits poden ser d'un altre equip seu.",
    playersNote: "Partits individuals guanyats i perduts amb aquest equip, segons el rànquing.",
    position: ["Pos.", "Posició"], licence: ["Llic.", "Llicència"], name: ["Jugador", "Jugador"],
    club: ["Club", "Club"], division: ["Divisió", "Divisió"],
    played: ["PJ", "Partits jugats"], won: ["PG", "Partits guanyats"], lost: ["PP", "Partits perduts"],
    wonPct: ["%", "Percentatge de partits guanyats"], gamesWon: ["JG", "Jocs guanyats"],
    gamesLost: ["JP", "Jocs perduts"], gamesPct: ["%", "Percentatge de jocs guanyats"],
    points: ["Punts", "Punts de rànquing"], leaguePoints: ["Punts", "Punts de lliga, 2 per victòria"],
    pct: ["%", "Percentatge de partits o de jocs guanyats"], abbreviations: "Què volen dir les abreviatures?", week: ["Setm.", "Canvi de punts de la setmana"],
    initial: ["Ini", "Punts a l'inici de la temporada"], difference: ["Dif", "Canvi des de l'inici de la temporada"],
  },
  es: {
    lightTheme: ["☀", "Tema claro"], darkTheme: ["☾", "Tema oscuro"],
    title: "Ranking de veteranos", season: "Temporada", onlyChanged: "Solo con cambios",
    search: "Busca por nombre, licencia o equipo", updated: "Actualizado el", comparedWith: "Cambios desde el",
    noComparison: "Los cambios semanales se muestran cuando hay rankings de dos semanas distintas",
    count: (n) => `${n} ${n === 1 ? "jugador" : "jugadores"}`,
    followed: "Jugadores que sigues", everyone: "Todos los jugadores",
    follow: "Seguir", unfollow: "Dejar de seguir", empty: "No se ha encontrado ningún jugador.",
    moreTeams: (n) => `+${n} ${n === 1 ? "equipo" : "equipos"}`,
    error: "No se han podido cargar los datos. Vuelve a intentarlo más tarde.",
    unofficial: "Web no oficial. Datos de la RTBTT.", source: "PDF original", contact: "Contacto",
    evolution: "Evolución de los puntos de ranking", start: "Inicio",
    log: "Historial de cambios", teams: "Equipos", date: "Fecha", change: "Cambio", thisWeek: "Esta semana", thisSeason: "Esta temporada",
    notInSeason: "Este jugador no aparece en el ranking de esta temporada.",
    logNote: "Solo se muestran las actualizaciones con cambios en los puntos o los partidos de este jugador.",
    chartHelp: "Usa las flechas para recorrer las fechas.",
    ranking: "Ranking", league: "Liga", group: "Grupo", phase: (n) => `${n}ª fase`, round: "Jornada", standings: "Clasificación",
    next: "Próximos partidos", results: "Resultados", players: "Jugadores", resultsUntil: "Resultados hasta el",
    matches: "Partidos", opponent: "Rival", result: "Resultado", games: "Juegos", doublesWith: "Dobles con",
    showMatches: "Muestra los partidos individuales", noReports: "No hay partidos individuales de esta temporada.",
    matchesNote: "Según las actas de la federación. Los dobles no cuentan para el ranking. Junto a cada rival, sus puntos de ranking actuales.",
    trend: "Puntos de liga por jornada", trendNote: "Puntos de liga acumulados tras cada jornada. La línea gruesa es la de este equipo. Las líneas están un poco separadas para que se vean los empates.",
    trendAdjustment: "El gráfico no incluye el ajuste de puntos de la clasificación.",
    rivalPoints: "Resultados según los puntos del rival", rivalPointsNote: "Cada círculo es un partido individual, según los puntos de ranking actuales del rival.",
    ownPoints: (n) => `Sus puntos: ${n}`, wins: "Ganados", losses: "Perdidos", browseMatches: "Usa las flechas para recorrer los partidos.",
    closeness: "Partidos ajustados", closenessNote: "Partidos individuales según el resultado, de victoria clara a derrota clara.",
    nextRival: "Próximo rival", compare: "Compara los equipos", atHome: "En casa", away: "Fuera", previous: "Enfrentamientos anteriores",
    nextRivalNote: "Jugadores que han jugado con cada equipo, por puntos de ranking actuales. PJ: partidos individuales jugados con el equipo.",
    moreMatches: (n) => `Muestra ${n} ${n === 1 ? "partido" : "partidos"} más`, byRound: "Jornada a jornada",
    byRoundNote: "Partidos individuales de cada jugador, sin los dobles.",
    noNext: "No hay partidos pendientes en el calendario.", noResults: "Todavía no hay resultados.", noPlayers: "Todavía no hay jugadores en el ranking con este equipo.",
    noResult: "Sin resultado", fieldChange: "Cambio de campo", win: ["G", "Ganado"], loss: ["P", "Perdido"], leagueSource: "Calendarios originales",
    adjustment: (n) => `Incluye un ajuste de ${n} puntos`,
    notInLeague: "Este equipo no aparece en la liga de esta temporada.", groupNotFound: "Este grupo no existe en esta temporada.",
    sameName: "El play-off mezcla equipos de varias divisiones y este club tiene más de uno con el mismo nombre. Algunos de estos partidos pueden ser de otro equipo suyo.",
    playersNote: "Partidos individuales ganados y perdidos con este equipo, según el ranking.",
    position: ["Pos.", "Posición"], licence: ["Lic.", "Licencia"], name: ["Jugador", "Jugador"],
    club: ["Club", "Club"], division: ["División", "División"],
    played: ["PJ", "Partidos jugados"], won: ["PG", "Partidos ganados"], lost: ["PP", "Partidos perdidos"],
    wonPct: ["%", "Porcentaje de partidos ganados"], gamesWon: ["JG", "Juegos ganados"],
    gamesLost: ["JP", "Juegos perdidos"], gamesPct: ["%", "Porcentaje de juegos ganados"],
    points: ["Puntos", "Puntos de ranking"], leaguePoints: ["Puntos", "Puntos de liga, 2 por victoria"],
    pct: ["%", "Porcentaje de partidos o de juegos ganados"], abbreviations: "¿Qué significan las abreviaturas?", week: ["Sem.", "Cambio de puntos de la semana"],
    initial: ["Ini", "Puntos al inicio de la temporada"], difference: ["Dif", "Cambio desde el inicio de la temporada"],
  },
};

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const preferences = {};

function loadPreferences() {
  preferences.lang = localStorage.getItem("lang") || "ca";
  preferences.followed = new Set(JSON.parse(localStorage.getItem("followed") || "[]"));
}
loadPreferences();

function setLanguage(lang) {
  preferences.lang = lang;
  localStorage.setItem("lang", lang);
}

function toggleFollowed(id) {
  preferences.followed.delete(id) || preferences.followed.add(id);
  localStorage.setItem("followed", JSON.stringify([...preferences.followed]));
}

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const percent = (won, lost) => (won + lost ? Math.round((100 * won) / (won + lost)) : 0);
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
const tone = (n) => (n > 0 ? "up" : n < 0 ? "down" : "muted");
const formatDate = (iso) => new Date(iso).toLocaleDateString(preferences.lang, { day: "numeric", month: "long", year: "numeric" });
const shortDate = (iso) => new Date(iso).toLocaleDateString(preferences.lang, { day: "numeric", month: "short" });

// Fill in the page's fixed texts and return the ones for the current language.
function renderTexts() {
  const t = TEXTS[preferences.lang];
  document.documentElement.lang = preferences.lang;
  for (const element of document.querySelectorAll("[data-t]")) element.textContent = t[element.dataset.t];
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.setAttribute("aria-pressed", button.dataset.lang === preferences.lang);
  }
  renderThemeSwitch();
  return t;
}

// Dark unless the reader chose light. Each page's <head> applies the choice before it is shown.
const isLight = () => document.documentElement.dataset.theme === "light";
function renderThemeSwitch() {
  const [icon, label] = TEXTS[preferences.lang][isLight() ? "darkTheme" : "lightTheme"];
  $("theme").textContent = icon;
  $("theme").title = label;
  $("theme").setAttribute("aria-label", label);
}
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("theme", theme);
  renderThemeSwitch();
}
$("theme").addEventListener("click", () => setTheme(isLight() ? "dark" : "light"));
window.addEventListener("pageshow", (event) => event.persisted && setTheme(localStorage.getItem("theme") || "dark"));

const abbreviations = (t, keys) => `<details class="help"><summary>${t.abbreviations}</summary>
  <ul>${keys.map((key) => `<li><strong>${t[key][0]}</strong> ${t[key][1]}</li>`).join("")}</ul></details>`;

const teamUrl = (season, division, name) => `team.html?${new URLSearchParams({ season, division, name })}`;
const teamLink = (season, division, name) => `<a href="${escapeHtml(teamUrl(season, division, name))}">${escapeHtml(name)}</a>`;

// Players in reports are licences, or names when they are not in the ranking.
const playerLinks = (players, season, names, points) => players.map((p) => (names.has(p)
  ? `<a href="player.html?season=${season}&id=${p}">${escapeHtml(names.get(p))}</a>${points ? ` <span class="rating">${points.get(p)}</span>` : ""}`
  : escapeHtml(p))).join(" / ");
const gamesWon = (games) => [games.filter(([h, a]) => h > a).length, games.filter(([h, a]) => a > h).length];
const gameScores = (games) => games.map((game) => `<span class="nowrap">${game.join("–")}</span>`).join(", ");

// Point the menu to the season being shown, and the footer to its original data.
function setSeasonLinks(season, source = `lligues${season}/ranquing/absolut_veterans.pdf`) {
  for (const link of document.querySelectorAll("nav a")) link.search = `?season=${season}`;
  $("source").href = `https://www.rtbtt.com/${source}`;
}

async function getJson(name) {
  const response = await fetch(`data/${name}.json`, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
}

// Fill the season selector and return the season to show first.
async function loadSeasons() {
  const seasons = await getJson("seasons");
  $("season").innerHTML = seasons.map((s) => `<option value="${s}">20${s.slice(0, 2)}/${s.slice(2)}</option>`).join("");
  $("season").value = seasons.includes(params.get("season")) ? params.get("season") : seasons[0];
  return $("season").value;
}

function showError(error) {
  console.error(error);
  $("status").textContent = TEXTS[preferences.lang].error;
}
