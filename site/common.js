const TEXTS = {
  ca: {
    lightTheme: ["☀", "Tema clar"], darkTheme: ["☾", "Tema fosc"],
    home: "Inici", me: "Sóc jo", markMe: "Marca aquest jugador com a tu. La web s'obrirà a la teva pàgina.", unmarkMe: "Deixa de marcar aquest jugador com a tu",
    hint: "Ets jugador? Toca «Sóc jo» al teu perfil.",
    yourTeam: "El teu equip", yourGroups: "Els teus grups", otherTeams: "Els teus altres equips", yourRanking: "El teu rànquing", profile: "Perfil complet",
    nextMatch: "Proper partit", latest: "Últims resultats", yourMatches: "Els teus partits", didNotPlay: "No hi vas jugar.",
    following: "Segueixes", followHint: "Toca ☆ en un jugador o un equip per veure'l aquí.",
    notInRanking: "No surts al rànquing d'aquesta temporada.", showSeason: (s) => `Mostra la temporada ${s}`,
    title: "Rànquing de veterans", season: "Temporada", onlyChanged: "Només amb canvis",
    clear: "Esborra la cerca", search: "Nom, llicència o equip", updated: "Actualitzat el", comparedWith: "Canvis des del",
    noComparison: "Els canvis setmanals es mostren quan hi ha rànquings de dues setmanes diferents.",
    count: (n) => `${n} ${n === 1 ? "jugador" : "jugadors"}`,
    followed: "Jugadors que segueixes", everyone: "Tots els jugadors",
    follow: "Segueix", unfollow: "Deixa de seguir", empty: "No s'ha trobat cap jugador.",
    moreTeams: (n) => `+${n} ${n === 1 ? "equip" : "equips"}`,
    error: "No s'han pogut carregar les dades. Torna-ho a provar més tard.",
    unofficial: "Web no oficial. Dades de la RTBTT.", source: "PDF original", contact: "Contacte",
    evolutionNote: "La línia de punts va de l'inici de la temporada al primer rànquing que tenim.",
    record: "Victòries i derrotes", recordNote: "Partits individuals acumulats, segons les actes de la federació. Sense els dobles.",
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
    trend: "Punts de lliga per jornada", trendNote: "Punts de lliga acumulats després de cada jornada.", trendOwn: "La línia gruixuda és la d'aquest equip.", trendYours: "La línia gruixuda és la del teu equip o la del que segueixes.", trendTies: "Les línies estan una mica separades perquè es vegin els empats.",
    copyLink: "Copia l'enllaç a aquesta secció", linkCopied: "Enllaç copiat", linkInAddress: "L'enllaç és a la barra d'adreces",
    trendAdjustment: "El gràfic no inclou l'ajust de punts de la classificació.",
    rivalPoints: "Resultats segons els punts del rival", rivalPointsNote: "Cada cercle és un partit individual, segons els punts de rànquing actuals del rival.",
    ownPoints: (n) => `Els seus punts: ${n}`, wins: "Guanyats", losses: "Perduts", browseMatches: "Fes servir les fletxes per recórrer els partits.",
    closeness: "Partits ajustats", closenessNote: "Partits individuals segons el resultat, de victòria clara a derrota clara.",
    nextRival: "Proper rival", compare: "Compara els equips", atHome: "A casa", away: "A fora", previous: "Enfrontaments anteriors",
    nextRivalNote: "Jugadors que han jugat amb cada equip, per punts de rànquing actuals. PJ: partits individuals jugats amb l'equip, i percentatge de guanyats.",
    scouting: "Com arriba el rival", scoutingNote: (n) => `${n === 1 ? "Qui va jugar l'últim partit de l'equip" : `Qui ha jugat els últims ${n} partits de l'equip`}, primer els més habituals. Juga: cada cercle és un partit de l'equip, ple si hi va jugar. Forma: els últims partits individuals, verd si va guanyar. Del més antic al més recent. Tu o Equip: partits individuals guanyats i perduts contra aquest jugador aquesta temporada. Toca un jugador per veure'n més.`,
    turnout: "Juga", outOf: (n, all) => `${n} de ${all}`, shortForm: "Forma", yourBalance: "Tu", teamBalance: "Equip", neverMet: "Encara no ha jugat contra aquest equip aquesta temporada.", bestWin: "Millor victòria",
    moreMatches: (n) => `Mostra ${n} ${n === 1 ? "partit" : "partits"} més`, byRound: "Jornada a jornada",
    byRoundNote: "Partits individuals de cada jugador, sense els dobles.",
    chances: "Opcions", allChances: "Totes les opcions del grup", guaranteed: "Assegurat amb", finalPoints: "Punts finals", cases: ["Casos", "Equips en què es basa el percentatge"],
    chanceOf: { phase1: ["Entre els 4 primers"], relegation: ["Se salva", "Play-off", "Baixa"], promotion: ["Puja directe"] },
    chanceRules: {
      phase1: "Els 4 primers passen al grup d'ascens (a 1a, al del títol) i els 4 últims al de descens.",
      relegation: "Els 2 últims baixen. El 5è i el 6è juguen el play-off de la divisió inferior per mantenir la categoria.",
      promotion: "Els 2 primers pugen, si hi tenen dret. La resta juguen el play-off d'ascens.",
    },
    chancesNote: "Percentatge d'equips que ho van aconseguir amb els mateixos punts i partits jugats, de la temporada 2022/23 a la 2025/26. No té en compte els rivals que queden, i un 100% vol dir que sempre ha passat, no que sigui segur. «Assegurat amb» són els punts que ho garanteixen passi el que passi.",
    noChances: "Sense percentatges: en aquest grup es juguen menys partits perquè s'ha retirat un equip.",
    finalChances: "Segons els punts finals", orMore: (n) => `${n} o més`, orFewer: (n) => `${n} o menys`,
    isGuaranteed: "Assegurat", isOut: "Ja no hi arriba", needsOthers: "Depèn d'altres",
    sameSituation: (points, played, n) => `Segons ${n} ${n === 1 ? "equip" : "equips"} amb ${points} punts després de ${played} partits.`,
    withPoints: (points, share) => `Amb ${points} punts finals: ${share}.`, guaranteedWith: (points) => `Assegurat amb ${points}.`,
    standing: "Dins la divisió", standingNote: (place, n, division) => `Lloc ${place} de ${n} jugadors de ${division}, per punts de rànquing. Cada cercle és un jugador.`,
    form: "Forma recent", formNote: (won, n) => `${won} ${won === 1 ? "guanyat" : "guanyats"} dels últims ${n} partits individuals, del més antic al més recent.`,
    streak: (n, won) => (n < 2 ? "" : won ? `Ratxa actual: ${n} victòries.` : `Ratxa actual: ${n} derrotes.`),
    splits: "Quan guanya més", splitsNote: "Percentatge de partits individuals guanyats. Amb pocs partits, orienta poc.", stronger: "Rivals amb més punts", weaker: "Rivals amb menys punts",
    bestWins: "Millors victòries", bestWinsNote: "Els rivals guanyats amb més punts de rànquing actuals.", noWins: "Encara no hi ha victòries.",
    grid: "Tots els enfrontaments", gridNote: "Cada fila és l'equip de casa i cada columna, el de fora, amb el número de la seva posició. Verd: guanya l'equip de casa.",
    strength: "Jugadors de cada equip", strengthNote: "Cada cercle és un jugador que ha jugat amb l'equip, segons els seus punts de rànquing actuals.",
    find: "Cerca jugadors i equips", close: "Tanca", nothingFound: "No s'ha trobat cap jugador ni equip.", moreFound: (n) => `I ${n} més. Escriu més lletres per trobar-los.`,
    previousRound: "Jornada anterior", nextRound: "Jornada següent",
    roundStatus: (played, n, from, to) => `${played} de ${n} partits jugats, ${from === to ? from : `${from} – ${to}`}`,
    upsets: "Sorpreses", upsetsNote: (n) => `${n} ${n === 1 ? "partit individual guanyat" : "partits individuals guanyats"} pel jugador amb menys punts de rànquing actuals. Com més a la dreta, més diferència de punts.`,
    closeMatches: "Partits més ajustats", closeMatchesNote: "Encontres decidits per un sol partit individual.",
    chanceMoves: (name) => `${name}: abans i després`, chanceMovesNote: "Percentatge d'equips d'altres temporades que ho van aconseguir amb els mateixos punts i partits jugats.",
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
    pct: ["%", "Percentatge de partits o de jocs guanyats"], abbreviations: "Abreviatures", week: ["Setm.", "Canvi de punts de la setmana"],
    initial: ["Ini", "Punts a l'inici de la temporada"], difference: ["Dif", "Canvi des de l'inici de la temporada"],
  },
  es: {
    lightTheme: ["☀", "Tema claro"], darkTheme: ["☾", "Tema oscuro"],
    home: "Inicio", me: "Soy yo", markMe: "Marca a este jugador como tú. La web se abrirá en tu página.", unmarkMe: "Deja de marcar a este jugador como tú",
    hint: "¿Eres jugador? Toca «Soy yo» en tu perfil.",
    yourTeam: "Tu equipo", yourGroups: "Tus grupos", otherTeams: "Tus otros equipos", yourRanking: "Tu ranking", profile: "Perfil completo",
    nextMatch: "Próximo partido", latest: "Últimos resultados", yourMatches: "Tus partidos", didNotPlay: "No jugaste.",
    following: "Sigues", followHint: "Toca ☆ en un jugador o un equipo para verlo aquí.",
    notInRanking: "No apareces en el ranking de esta temporada.", showSeason: (s) => `Muestra la temporada ${s}`,
    title: "Ranking de veteranos", season: "Temporada", onlyChanged: "Solo con cambios",
    clear: "Borra la búsqueda", search: "Nombre, licencia o equipo", updated: "Actualizado el", comparedWith: "Cambios desde el",
    noComparison: "Los cambios semanales se muestran cuando hay rankings de dos semanas distintas.",
    count: (n) => `${n} ${n === 1 ? "jugador" : "jugadores"}`,
    followed: "Jugadores que sigues", everyone: "Todos los jugadores",
    follow: "Seguir", unfollow: "Dejar de seguir", empty: "No se ha encontrado ningún jugador.",
    moreTeams: (n) => `+${n} ${n === 1 ? "equipo" : "equipos"}`,
    error: "No se han podido cargar los datos. Vuelve a intentarlo más tarde.",
    unofficial: "Web no oficial. Datos de la RTBTT.", source: "PDF original", contact: "Contacto",
    evolutionNote: "La línea de puntos va del inicio de la temporada al primer ranking que tenemos.",
    record: "Victorias y derrotas", recordNote: "Partidos individuales acumulados, según las actas de la federación. Sin los dobles.",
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
    trend: "Puntos de liga por jornada", trendNote: "Puntos de liga acumulados tras cada jornada.", trendOwn: "La línea gruesa es la de este equipo.", trendYours: "La línea gruesa es la de tu equipo o la del que sigues.", trendTies: "Las líneas están un poco separadas para que se vean los empates.",
    copyLink: "Copia el enlace a esta sección", linkCopied: "Enlace copiado", linkInAddress: "El enlace está en la barra de direcciones",
    trendAdjustment: "El gráfico no incluye el ajuste de puntos de la clasificación.",
    rivalPoints: "Resultados según los puntos del rival", rivalPointsNote: "Cada círculo es un partido individual, según los puntos de ranking actuales del rival.",
    ownPoints: (n) => `Sus puntos: ${n}`, wins: "Ganados", losses: "Perdidos", browseMatches: "Usa las flechas para recorrer los partidos.",
    closeness: "Partidos ajustados", closenessNote: "Partidos individuales según el resultado, de victoria clara a derrota clara.",
    nextRival: "Próximo rival", compare: "Compara los equipos", atHome: "En casa", away: "Fuera", previous: "Enfrentamientos anteriores",
    nextRivalNote: "Jugadores que han jugado con cada equipo, por puntos de ranking actuales. PJ: partidos individuales jugados con el equipo, y porcentaje de ganados.",
    scouting: "Cómo llega el rival", scoutingNote: (n) => `${n === 1 ? "Quién jugó el último partido del equipo" : `Quién ha jugado los últimos ${n} partidos del equipo`}, primero los más habituales. Juega: cada círculo es un partido del equipo, lleno si jugó. Forma: los últimos partidos individuales, verde si ganó. Del más antiguo al más reciente. Tú o Equipo: partidos individuales ganados y perdidos contra este jugador esta temporada. Toca un jugador para ver más.`,
    turnout: "Juega", outOf: (n, all) => `${n} de ${all}`, shortForm: "Forma", yourBalance: "Tú", teamBalance: "Equipo", neverMet: "Todavía no ha jugado contra este equipo esta temporada.", bestWin: "Mejor victoria",
    moreMatches: (n) => `Muestra ${n} ${n === 1 ? "partido" : "partidos"} más`, byRound: "Jornada a jornada",
    byRoundNote: "Partidos individuales de cada jugador, sin los dobles.",
    chances: "Opciones", allChances: "Todas las opciones del grupo", guaranteed: "Asegurado con", finalPoints: "Puntos finales", cases: ["Casos", "Equipos en los que se basa el porcentaje"],
    chanceOf: { phase1: ["Entre los 4 primeros"], relegation: ["Se salva", "Play-off", "Baja"], promotion: ["Sube directo"] },
    chanceRules: {
      phase1: "Los 4 primeros pasan al grupo de ascenso (en 1ª, al del título) y los 4 últimos al de descenso.",
      relegation: "Los 2 últimos bajan. El 5º y el 6º juegan el play-off de la división inferior para mantener la categoría.",
      promotion: "Los 2 primeros suben, si tienen derecho. El resto juega el play-off de ascenso.",
    },
    chancesNote: "Porcentaje de equipos que lo consiguieron con los mismos puntos y partidos jugados, de la temporada 2022/23 a la 2025/26. No tiene en cuenta los rivales que quedan, y un 100% significa que siempre ha pasado, no que sea seguro. «Asegurado con» son los puntos que lo garantizan pase lo que pase.",
    noChances: "Sin porcentajes: en este grupo se juegan menos partidos porque se ha retirado un equipo.",
    finalChances: "Según los puntos finales", orMore: (n) => `${n} o más`, orFewer: (n) => `${n} o menos`,
    isGuaranteed: "Asegurado", isOut: "Ya no llega", needsOthers: "Depende de otros",
    sameSituation: (points, played, n) => `Según ${n} ${n === 1 ? "equipo" : "equipos"} con ${points} puntos después de ${played} partidos.`,
    withPoints: (points, share) => `Con ${points} puntos finales: ${share}.`, guaranteedWith: (points) => `Asegurado con ${points}.`,
    standing: "Dentro de la división", standingNote: (place, n, division) => `Puesto ${place} de ${n} jugadores de ${division}, por puntos de ranking. Cada círculo es un jugador.`,
    form: "Forma reciente", formNote: (won, n) => `${won} ${won === 1 ? "ganado" : "ganados"} de los últimos ${n} partidos individuales, del más antiguo al más reciente.`,
    streak: (n, won) => (n < 2 ? "" : won ? `Racha actual: ${n} victorias.` : `Racha actual: ${n} derrotas.`),
    splits: "Cuándo gana más", splitsNote: "Porcentaje de partidos individuales ganados. Con pocos partidos, orienta poco.", stronger: "Rivales con más puntos", weaker: "Rivales con menos puntos",
    bestWins: "Mejores victorias", bestWinsNote: "Los rivales ganados con más puntos de ranking actuales.", noWins: "Todavía no hay victorias.",
    grid: "Todos los enfrentamientos", gridNote: "Cada fila es el equipo de casa y cada columna, el de fuera, con el número de su posición. Verde: gana el equipo de casa.",
    strength: "Jugadores de cada equipo", strengthNote: "Cada círculo es un jugador que ha jugado con el equipo, según sus puntos de ranking actuales.",
    find: "Busca jugadores y equipos", close: "Cerrar", nothingFound: "No se ha encontrado ningún jugador ni equipo.", moreFound: (n) => `Y ${n} más. Escribe más letras para encontrarlos.`,
    previousRound: "Jornada anterior", nextRound: "Jornada siguiente",
    roundStatus: (played, n, from, to) => `${played} de ${n} partidos jugados, ${from === to ? from : `${from} – ${to}`}`,
    upsets: "Sorpresas", upsetsNote: (n) => `${n} ${n === 1 ? "partido individual ganado" : "partidos individuales ganados"} por el jugador con menos puntos de ranking actuales. Cuanto más a la derecha, más diferencia de puntos.`,
    closeMatches: "Partidos más ajustados", closeMatchesNote: "Encuentros decididos por un solo partido individual.",
    chanceMoves: (name) => `${name}: antes y después`, chanceMovesNote: "Porcentaje de equipos de otras temporadas que lo consiguieron con los mismos puntos y partidos jugados.",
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
    pct: ["%", "Porcentaje de partidos o de juegos ganados"], abbreviations: "Abreviaturas", week: ["Sem.", "Cambio de puntos de la semana"],
    initial: ["Ini", "Puntos al inicio de la temporada"], difference: ["Dif", "Cambio desde el inicio de la temporada"],
  },
};

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const preferences = {};

function loadPreferences() {
  preferences.lang = localStorage.getItem("lang") || "ca";
  preferences.followed = new Set(JSON.parse(localStorage.getItem("followed") || "[]"));
  preferences.me = localStorage.getItem("me"); // a licence
  preferences.teams = JSON.parse(localStorage.getItem("teams") || "{}"); // { season: [team key, ...] }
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

function toggleMe(id) {
  preferences.me = preferences.me === id ? null : id;
  if (preferences.me) localStorage.setItem("me", id);
  else localStorage.removeItem("me");
}

// A team is a name within a division, and its star only counts for one season.
const teamKey = (division, name) => `${division}|${name}`;
const followedTeams = (season) => preferences.teams[season] || [];
function toggleTeam(season, key) {
  const teams = followedTeams(season);
  preferences.teams[season] = teams.includes(key) ? teams.filter((k) => k !== key) : [...teams, key];
  localStorage.setItem("teams", JSON.stringify(preferences.teams));
}

// The teams the reader has played for in a season, most matches first.
function myTeams(ranking) {
  const teams = new Map();
  for (const { division, club, played } of ranking?.players.find((p) => p.id === preferences.me)?.teams || []) {
    const key = teamKey(division, club);
    teams.set(key, { key, division, name: club, played: played + (teams.get(key)?.played || 0) });
  }
  return [...teams.values()].sort((a, b) => b.played - a.played);
}
const favouriteTeams = (season, ranking) => new Set([...myTeams(ranking).map((team) => team.key), ...followedTeams(season)]);

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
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
  document.querySelector('nav [data-t="home"]').hidden = !preferences.me;
  renderThemeSwitch();
  renderFinder(t);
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

const abbreviations = (t, keys, note) => `<details class="help"><summary>${t.abbreviations}</summary>
  <ul>${keys.map((key) => `<li><strong>${t[key][0]}</strong> ${t[key][1]}</li>`).join("")}</ul>${note ? `<p>${note}</p>` : ""}</details>`;

const teamUrl = (season, division, name) => `team.html?${new URLSearchParams({ season, division, name })}`;
const teamLink = (season, division, name) => `<a href="${escapeHtml(teamUrl(season, division, name))}">${escapeHtml(name)}</a>`;

const change = (n) => `<span class="${tone(n)}">${signed(n)}</span>`;
const move = (n) => (n ? ` <span class="${tone(n)}">${n > 0 ? "▲" : "▼"}${Math.abs(n)}</span>` : "");
function playerStats(player, compared, t) {
  const [played, won] = ["played", "won"].map((field) => player.teams.reduce((total, team) => total + team[field], 0));
  const stats = [
    [t.position[1], player.position + move(player.week?.position)],
    [t.points[1], player.points],
    ...(compared && player.week ? [[t.thisWeek, change(player.week.points)]] : []),
    [t.thisSeason, change(player.points - player.initial)],
    [t.won[1], `${won} / ${played} <small class="muted">${percent(won, played - won)}%</small>`],
  ];
  return stats.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
}

function renderStar(button, followed, name, t) {
  button.textContent = followed ? "★" : "☆";
  button.setAttribute("aria-pressed", followed);
  button.title = followed ? t.unfollow : t.follow;
  button.setAttribute("aria-label", `${button.title}: ${name}`);
}

const playerLink = (season, player) => `<a${player.id === preferences.me ? ' class="me"' : ""} href="player.html?season=${season}&id=${player.id}">${escapeHtml(player.name)}</a>`;
// Players in reports are licences, or names when they are not in the ranking.
const playerLinks = (players, season, names, points) => players.map((p) => (names.has(p)
  ? `${playerLink(season, { id: p, name: names.get(p) })}${points ? ` <span class="rating">${points.get(p)}</span>` : ""}`
  : escapeHtml(p))).join(" / ");
const gamesWon = (games) => [games.filter(([h, a]) => h > a).length, games.filter(([h, a]) => a > h).length];
const gameScores = (games) => games.map((game) => `<span class="nowrap">${game.join("–")}</span>`).join(", ");

// Add a link to every section with an id. Pages call this after rendering, and the first time go to the address's section.
const LINK_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/></svg>';
let arrived = false;
function addSectionLinks(t) {
  for (const heading of document.querySelectorAll("h2[id], h3[id], .section td[id]")) {
    const label = escapeHtml(`${t.copyLink}: ${heading.textContent.trim()}`);
    heading.insertAdjacentHTML("beforeend", ` <a class="anchor" href="#${heading.id}" title="${t.copyLink}" aria-label="${label}">${LINK_ICON}</a>`);
  }
  if (!arrived) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  arrived = true;
}

const notice = document.createElement("div");
notice.id = "notice";
notice.setAttribute("role", "status");
document.body.append(notice);
let noticeTimer;
document.addEventListener("click", async (event) => {
  const link = event.target.closest(".anchor");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set("season", $("season").value); // still the same section when a new season starts
  url.hash = link.hash;
  history.replaceState(null, "", url);
  const t = TEXTS[preferences.lang];
  notice.textContent = await navigator.clipboard.writeText(url.href).then(() => t.linkCopied, () => t.linkInAddress);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ""; }, 2500);
});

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

// Search players and teams from any page. The ranking has its own search, which filters its table.
const finder = document.createElement("dialog");
if (!$("search")) {
  $("theme").insertAdjacentHTML("beforebegin", '<button type="button" id="find"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/></svg></button>');
  finder.id = "finder";
  finder.innerHTML = '<form><input id="find-text" type="search" autocomplete="off" spellcheck="false"><button type="button" id="find-close">✕</button></form><div id="found" role="status"></div>';
  document.body.append(finder);
  let found = null; // the season's players and teams
  $("find").addEventListener("click", async () => {
    finder.showModal();
    $("find-text").select();
    const season = $("season").value;
    if (found?.season === season) return;
    try {
      const { players } = await getJson(season);
      const teams = new Map(players.flatMap((p) => p.teams.map(({ division, club }) => [teamKey(division, club), { division, club, text: plain(`${club} ${division}`) }])));
      found = { season, players: players.map((p) => ({ ...p, text: plain(p.name) })), teams: [...teams.values()].sort((a, b) => a.text.localeCompare(b.text)) };
      showFound();
    } catch (error) {
      console.error(error);
      $("found").textContent = TEXTS[preferences.lang].error;
    }
  });
  const showFound = () => {
    const t = TEXTS[preferences.lang];
    const words = plain($("find-text").value).split(/\s+/).filter(Boolean);
    if (!words.length || !found) {
      $("found").innerHTML = "";
      return;
    }
    const matching = (list) => list.filter((item) => words.every((word) => item.text.includes(word) || item.id?.startsWith(word)));
    const part = (title, list, link) => (list.length ? `<h3>${title}</h3><ul>${list.slice(0, 8).map((item) => `<li>${link(item)}</li>`).join("")}</ul>
      ${list.length > 8 ? `<p class="muted">${t.moreFound(list.length - 8)}</p>` : ""}` : "");
    $("found").innerHTML = part(t.players, matching(found.players), (p) => `${playerLink(found.season, p)} <span class="muted">${p.points} · ${escapeHtml(p.teams[0].club)}</span>`)
      + part(t.teams, matching(found.teams), (team) => `${teamLink(found.season, team.division, team.club)} <span class="muted">${escapeHtml(team.division)}</span>`)
      || `<p class="muted">${t.nothingFound}</p>`;
  };
  $("find-text").addEventListener("input", showFound);
  $("find-close").addEventListener("click", () => finder.close());
  finder.addEventListener("click", (event) => (event.target === finder || event.target.closest("a")) && finder.close());
  finder.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    $("found").querySelector("a")?.click();
  });
}
function renderFinder(t) {
  if (!$("find")) return;
  for (const [element, label] of [[$("find"), t.find], [$("find-close"), t.close]]) {
    element.title = label;
    element.setAttribute("aria-label", label);
  }
  $("find-text").placeholder = t.search;
  $("find-text").setAttribute("aria-label", t.search);
}

function showError(error) {
  console.error(error);
  $("status").textContent = TEXTS[preferences.lang].error;
}
