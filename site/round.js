let data = null;

const roundKey = (phase, round) => `${phase}-${round}`;
const roundName = ({ phase, round }, t) => (phase === 1 ? `${t.round} ${round}` : phase === 2 ? `${t.round} ${round} (${t.phase(2)})` : `Play-off ${round}`);

// Every round of the season in order, with its matches.
function listRounds(groups) {
  const rounds = new Map();
  for (const group of groups) {
    for (const match of group.matches) {
      if (isWithdrawn(match)) continue;
      const key = roundKey(group.phase, match.round);
      if (!rounds.has(key)) rounds.set(key, { key, phase: group.phase, round: match.round, matches: [] });
      rounds.get(key).matches.push({ ...match, group });
    }
  }
  return [...rounds.values()].sort((a, b) => a.phase - b.phase || a.round - b.round);
}

// The last round with some results. A few matches played early don't count.
const latestRound = (rounds) => rounds.findLast((r) => r.matches.filter((m) => m.score).length >= r.matches.length / 4) || rounds[0];

function render() {
  const t = renderTexts();
  document.title = `${t.round} · ${t.title}`;
  if (!data) return;
  setSeasonLinks(data.season, `calendaris_${data.season}.html`);
  const current = data.rounds.find((r) => r.key === data.key);
  if (!current) {
    $("heading").textContent = t.round;
    $("status").textContent = t.noResults;
    return;
  }
  const name = roundName(current, t);
  document.title = `${name} · ${t.league}`;
  $("heading").textContent = name;
  const matches = [...current.matches].sort(byDate);
  const played = matches.filter((m) => m.score);
  $("status").textContent = t.roundStatus(played.length, matches.length, shortDate(`${matches[0].date}T12:00`), shortDate(`${matches.at(-1).date}T12:00`));

  const index = data.rounds.indexOf(current);
  const step = (round, icon, label) => (round ? `<a href="${roundAddress(round.key)}" aria-label="${label}" title="${label}">${icon}</a>` : "");
  const groups = data.groups.filter((g) => matches.some((m) => m.group === g));
  const favourites = favouriteTeams(data.season, data.ranking);
  const own = groups.filter((g) => g.teams.some((team) => favourites.has(teamKey(g.division, team.name))));
  const label = (g) => `Veterans ${g.division} · ${groupLabel(g, t)}`;
  const close = played.filter((m) => Math.abs(m.score[0] - m.score[1]) === 1);
  const options = { reports: data.reports, names: data.names };
  const list = (some, extra) => matchTable(some, data.season, t, { ...options, ...extra });
  $("content").innerHTML = `<p class="round-picker">${step(data.rounds[index - 1], "←", t.previousRound)}
      <select id="round" aria-label="${t.round}">${data.rounds.map((r) => `<option value="${r.key}"${r === current ? " selected" : ""}>${escapeHtml(roundName(r, t))}</option>`).join("")}</select>
      ${step(data.rounds[index + 1], "→", t.nextRound)}</p>
    ${own.length ? `<p class="siblings"><span>${t.yourGroups}:</span> ${own.map((g) => `<a href="#group-${g.id}">${escapeHtml(label(g))}</a>`).join(" ")}</p>` : ""}
    <div class="columns">${upsetsSection(played, t)}
      ${close.length ? `<section><h2 id="close">${t.closeMatches}</h2><p class="muted">${t.closeMatchesNote}</p>${list(close, { label: t.closeMatches })}</section>` : ""}</div>
    ${groups.map((g) => `<section><h2 id="group-${g.id}"><a href="${escapeHtml(groupUrl(data.season, g.id))}">${escapeHtml(label(g))}</a></h2>
      <div class="columns"><div>${list(matches.filter((m) => m.group === g), { label: label(g) })}</div>${chanceMoves(g, current.round, favourites, t)}</div></section>`).join("")}`;
  $("round").addEventListener("change", (event) => { location.href = roundAddress(event.target.value); });
  addSectionLinks(t);
}

const roundAddress = (key) => `round.html?season=${data.season}&round=${key}`;

// Individual matches won by the player with fewer points.
function upsetsSection(played, t) {
  const upsets = played.flatMap((m) => (data.reports[m.id] || []).flatMap(([home, away, games]) => {
    const [h, a] = gamesWon(games);
    const [winner, loser] = h > a ? [home, away] : [away, home];
    const [won, lost] = [winner[0], loser[0]].map((id) => data.players.get(id));
    if (home.length > 1 || !won || !lost || lost.points <= won.points) return [];
    return [{ won, lost, value: lost.points - won.points, score: `${Math.max(h, a)}–${Math.min(h, a)}` }];
  })).sort((a, b) => b.value - a.value);
  if (!upsets.length) return "";
  const text = (u) => `${u.won.name} (${u.won.points}) ${u.score} ${u.lost.name} (${u.lost.points})`;
  const player = (p) => `${playerLink(data.season, p)} <span class="rating">${p.points}</span>`;
  return `<section><h2 id="upsets">${t.upsets}</h2><p class="muted">${t.upsetsNote(upsets.length)}</p>
    <div class="small-dots">${dotStacks(upsets.map((u) => ({ value: u.value, tip: `+${u.value} · ${text(u)}` })), `${t.upsets}: ${upsets.length}`)}</div>
    <ol class="own-matches">${upsets.slice(0, 5).map((u) => `<li>${player(u.won)} <strong>${u.score}</strong> ${player(u.lost)}</li>`).join("")}</ol></section>`;
}

// How a team stood before some round, taking away what came after.
function standingBefore(group, team, round) {
  const later = group.matches.filter((m) => m.score && m.round >= round && !isWithdrawn(m) && [m.home, m.away].includes(team.name));
  const won = later.filter((m) => (m.home === team.name) === (m.score[0] > m.score[1])).length;
  return { played: team.played - later.length, points: team.points - 2 * won };
}

// Each team's chances before and after a round.
function chanceMoves(group, round, favourites, t) {
  if (!group.chances?.final) return "";
  const { kind } = group.chances;
  const chance = ({ played, points }) => data.outcomes[kind][played]?.[points];
  const rate = (counts) => (100 * counts[0]) / total(counts);
  const rows = group.teams.map((team) => ({ name: team.name, before: chance(standingBefore(group, team, round)), after: chance(standingBefore(group, team, round + 1)) }))
    .filter((row) => row.before && row.after).sort((a, b) => rate(b.after) - rate(a.after));
  if (!rows.length) return "";
  const scale = { at: (value) => value, marks: [0, 25, 50, 75, 100] };
  return `<div><h3 id="chances-${group.id}">${t.chanceMoves(t.chanceOf[kind][0])}</h3><div class="moves">${rows.map(({ name, before, after }) => {
    const [from, to] = [rate(before), rate(after)];
    const css = to > from ? "rise" : to < from ? "fall" : "same";
    const text = `${share(before, 0)} → ${share(after, 0)}`;
    const line = `<span class="move-line ${css}" style="left:${Math.min(from, to)}%;width:${Math.abs(to - from)}%"></span>`;
    return `<div class="${favourites.has(teamKey(group.division, name)) ? "own" : ""}">${teamLink(data.season, group.division, name)}</div>
      <div class="move-text">${text}</div>
      ${dotTrack(scale, `${name}: ${Math.round(from)}% → ${Math.round(to)}%`, `${line}<span class="dot from ${css}" style="left:${from}%"></span><span class="dot ${css}" style="left:${to}%"></span>`)}`;
  }).join("")}<div class="move-axis">${dotAxis(scale, "%")}</div></div><p class="muted">${t.chanceMovesNote}</p></div>`;
}

renderTexts();
loadSeasons().then(async (season) => {
  shownSeason = season;
  const [league, reports, ranking] = await Promise.all([getJson(`${season}-league`), getJson(`${season}-matches`), getJson(season)]);
  sortGroups(league.groups);
  const rounds = listRounds(league.groups);
  const asked = params.get("round");
  const key = rounds.some((r) => r.key === asked) ? asked : latestRound(rounds)?.key;
  data = { ...league, reports, ranking, rounds, key, names: new Map(ranking.players.map((p) => [p.id, p.name])), players: new Map(ranking.players.map((p) => [p.id, p])) };
  // A shared link keeps showing this round when there is a newer one.
  if (key) history.replaceState(null, "", `${roundAddress(key)}${location.hash}`);
  render();
}).catch(showError);
