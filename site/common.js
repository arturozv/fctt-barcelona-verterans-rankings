const TEXTS = {
  ca: {
    title: "Rànquing de veterans", season: "Temporada", onlyChanged: "Només amb canvis",
    search: "Cerca per nom, llicència o equip", updated: "Actualitzat el", comparedWith: "Canvis des del",
    noComparison: "No hi ha dades d'una setmana anterior d'aquesta temporada",
    count: (n) => `${n} ${n === 1 ? "jugador" : "jugadors"}`,
    followed: "Jugadors que segueixes", everyone: "Tots els jugadors",
    follow: "Segueix", unfollow: "Deixa de seguir", empty: "No s'ha trobat cap jugador.",
    weekMatches: (p, w) => `Aquesta setmana: ${p} ${p === 1 ? "partit jugat" : "partits jugats"}, ${w} ${w === 1 ? "guanyat" : "guanyats"}`,
    moreTeams: (n) => `+${n} ${n === 1 ? "equip" : "equips"}`,
    error: "No s'han pogut carregar les dades. Torna-ho a provar més tard.",
    unofficial: "Web no oficial. Dades de la RTBTT.", source: "PDF original", contact: "Contacte",
    details: "Veure l'evolució", back: "Tornar al rànquing", evolution: "Evolució dels punts", start: "Inici",
    log: "Historial de canvis", teams: "Equips", date: "Data", change: "Canvi", thisWeek: "Aquesta setmana", thisSeason: "Aquesta temporada",
    notInSeason: "Aquest jugador no surt al rànquing d'aquesta temporada.",
    logNote: "Només es mostren les actualitzacions amb canvis en els punts o els partits d'aquest jugador.",
    chartHelp: "Fes servir les fletxes per recórrer les dates.",
    position: ["Pos.", "Posició"], licence: ["Llic.", "Llicència"], name: ["Jugador", "Jugador"],
    club: ["Club", "Club"], division: ["Divisió", "Divisió"],
    played: ["PJ", "Partits jugats"], won: ["PG", "Partits guanyats"], lost: ["PP", "Partits perduts"],
    wonPct: ["%", "Percentatge de partits guanyats"], gamesWon: ["JG", "Jocs guanyats"],
    gamesLost: ["JP", "Jocs perduts"], gamesPct: ["%", "Percentatge de jocs guanyats"],
    points: ["Punts", "Punts"], week: ["Setm.", "Canvi de punts de la setmana"],
    initial: ["Ini", "Punts a l'inici de la temporada"], difference: ["Dif", "Canvi des de l'inici de la temporada"],
  },
  es: {
    title: "Ranking de veteranos", season: "Temporada", onlyChanged: "Solo con cambios",
    search: "Busca por nombre, licencia o equipo", updated: "Actualizado el", comparedWith: "Cambios desde el",
    noComparison: "No hay datos de una semana anterior de esta temporada",
    count: (n) => `${n} ${n === 1 ? "jugador" : "jugadores"}`,
    followed: "Jugadores que sigues", everyone: "Todos los jugadores",
    follow: "Seguir", unfollow: "Dejar de seguir", empty: "No se ha encontrado ningún jugador.",
    weekMatches: (p, w) => `Esta semana: ${p} ${p === 1 ? "partido jugado" : "partidos jugados"}, ${w} ${w === 1 ? "ganado" : "ganados"}`,
    moreTeams: (n) => `+${n} ${n === 1 ? "equipo" : "equipos"}`,
    error: "No se han podido cargar los datos. Vuelve a intentarlo más tarde.",
    unofficial: "Web no oficial. Datos de la RTBTT.", source: "PDF original", contact: "Contacto",
    details: "Ver la evolución", back: "Volver al ranking", evolution: "Evolución de los puntos", start: "Inicio",
    log: "Historial de cambios", teams: "Equipos", date: "Fecha", change: "Cambio", thisWeek: "Esta semana", thisSeason: "Esta temporada",
    notInSeason: "Este jugador no aparece en el ranking de esta temporada.",
    logNote: "Solo se muestran las actualizaciones con cambios en los puntos o los partidos de este jugador.",
    chartHelp: "Usa las flechas para recorrer las fechas.",
    position: ["Pos.", "Posición"], licence: ["Lic.", "Licencia"], name: ["Jugador", "Jugador"],
    club: ["Club", "Club"], division: ["División", "División"],
    played: ["PJ", "Partidos jugados"], won: ["PG", "Partidos ganados"], lost: ["PP", "Partidos perdidos"],
    wonPct: ["%", "Porcentaje de partidos ganados"], gamesWon: ["JG", "Juegos ganados"],
    gamesLost: ["JP", "Juegos perdidos"], gamesPct: ["%", "Porcentaje de juegos ganados"],
    points: ["Puntos", "Puntos"], week: ["Sem.", "Cambio de puntos de la semana"],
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
  return t;
}

function setSource(season) {
  $("source").href = `https://www.rtbtt.com/lligues${season}/ranquing/absolut_veterans.pdf`;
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
