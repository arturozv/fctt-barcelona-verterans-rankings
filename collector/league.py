"""Turn an RTBTT group calendar PDF into validated standings and matches.

The last pages list each club's address next to its delegate's name, phone
and email. Only the address is read; the contact details must never be saved.
"""
import io
import re
import unicodedata
from collections import defaultdict
from datetime import datetime

import pdfplumber

from build import CLUB_SUFFIX

HEADER_BOTTOM = 80  # letterhead, above everything else on the first page
# Right edge of each column, matched against the centre of the cell.
STANDINGS_COLUMNS = [(118, "position"), (300, "name"), (317, "played"), (341, "won"), (362, "lost"),
                     (382, "games_won"), (402, "games_lost"), (426, "adjustment"), (450, "points")]
MATCH_COLUMNS = [(86, "date"), (112, "time"), (281, "home"), (301, "id"), (468, "away"),
                 (512, "note"), (532, "home_score"), (560, "away_score")]
# Teams whose name does not start like their club's name in the address pages.
TEAM_CLUBS = {
    "CN ST. ANDREU": "CN SANT ANDREU",
    "CTT BAUHAUS CASTELLDEFELS": "CTT CASTELLDEFELS",
    "CTT ELS AMICS TERRASSA": "CTT ELS AMICS DE TERRASSA",
    "CTT LA CASA AGENCY CASTELLDEFELS": "CTT CASTELLDEFELS",
    "CTT SANTA P": "CTT SANTA PERPETUA",
    "CTT VILASSAR": "CTT VILASSAR DE MAR",
    "EL CERCLE TT GRACIA": "CERCLE DE GRACIA",
    "EL CIERVO": "SCR EL CIERVO",
    "FALCONS SABADELL": "FALCONS DE SABADELL A.E.",
    "GIRBAU VIC TT": "VIC TT",
    "MATSURI CALELLA": "CTT CALELLA",
    "TARINAS CALELLA": "CTT CALELLA",
    "TERMOTUR CALELLA": "CTT CALELLA",
    "TITUS BADALONA": "CTT BADALONA",
}


class InvalidGroup(Exception):
    pass


def parse_group(pdf_bytes):
    """Return one group as a dictionary. Raise InvalidGroup if anything looks wrong."""
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        lines = [line for page in pdf.pages for line in _lines(page)]
    title = next((t for t in map(_text, lines) if t.startswith("Veterans ")), "")
    match = re.fullmatch(r"(Veterans .+?) Grup (.+?) Fase (\d)", title)
    if not match:
        raise InvalidGroup(f"Unexpected title: {title!r}")

    teams, matches, carried, rounds = [], [], [], {}
    number = None
    for line in lines:
        text = _text(line)
        if heading := re.fullmatch(r"Jornada (\d+) ?(.*?) ?Acta", text):
            number = int(heading[1])
            rounds[number] = heading[2]
        elif number is None and re.match(r"\d+ \D", text):
            teams.append(_team(_cells(line, STANDINGS_COLUMNS)))
        elif number is not None and re.match(r"\d\d/\d\d/\d\d ", text):
            # Phase 2 files repeat the phase 1 results that count towards the standings.
            target = carried if rounds[number] == "Resultats 1a Fase" else matches
            target.append(_match(number, _cells(line, MATCH_COLUMNS)))

    group = {
        "division": match[1],
        "group": match[2],
        "phase": int(match[3]),
        "teams": teams,
        "rounds": {n: name for n, name in rounds.items() if name and name != "Resultats 1a Fase"},
        "matches": matches,
    }
    _validate(group, carried)
    names = {m[side] for m in matches for side in ("home", "away")} - {"BYE"}
    group["venues"] = _venues(lines, names)
    return group


def _lines(page):
    """Return the page's words grouped into lines, left to right."""
    words = page.extract_words(keep_blank_chars=True, x_tolerance=2)
    lines = []
    for word in sorted(words, key=lambda w: w["top"]):
        if word["top"] < HEADER_BOTTOM and page.page_number == 1:
            continue
        # Cells of one line can be up to 2 points apart.
        if lines and word["top"] - lines[-1][0]["top"] < 4:
            lines[-1].append(word)
        else:
            lines.append([word])
    return [sorted(line, key=lambda w: w["x0"]) for line in lines]


def _text(line):
    return re.sub(r"\s+", " ", " ".join(word["text"] for word in line)).strip()


def _cells(line, columns):
    cells = {}
    for word in line:
        centre = (word["x0"] + word["x1"]) / 2
        column = next((name for right, name in columns if centre < right), None)
        if column is None or column in cells:
            raise InvalidGroup(f"Unexpected {word['text']!r} in line: {_text(line)}")
        cells[column] = word["text"].strip()
    return cells


def _name(text):
    return CLUB_SUFFIX.sub("", text).strip()


def _team(cells):
    try:
        return {column: _name(cells[column]) if column == "name" else int(cells[column])
                for _, column in STANDINGS_COLUMNS}
    except (KeyError, ValueError) as error:
        raise InvalidGroup(f"Bad standings row {cells}: {error!r}") from error


def _match(number, cells):
    try:
        match = {
            "id": int(cells["id"]),
            "round": number,
            "date": datetime.strptime(cells["date"], "%d/%m/%y").date().isoformat(),
            # Matches of a withdrawn team are listed at midnight.
            "time": None if cells.get("time") in (None, "00:00") else cells["time"],
            "home": _name(cells["home"]),
            "away": _name(cells["away"]),
            "score": None,
        }
        if "home_score" in cells or "away_score" in cells:
            match["score"] = [int(cells["home_score"]), int(cells["away_score"])]
    except (KeyError, ValueError) as error:
        raise InvalidGroup(f"Bad match {cells}: {error!r}") from error
    if "note" in cells:
        match["note"] = cells["note"]
    return match


def _validate(group, carried):
    teams, matches = group["teams"], group["matches"]
    if not matches:
        raise InvalidGroup("No matches found")
    if len({m["id"] for m in matches + carried}) != len(matches + carried):
        raise InvalidGroup("Repeated match")
    if group["group"].startswith("Play-Off"):  # knockout: no standings to check
        return

    names = {team["name"] for team in teams}
    if not teams or len(names) != len(teams) or [t["position"] for t in teams] != list(range(1, len(teams) + 1)):
        raise InvalidGroup("Standings are incomplete")

    # Everyone plays once per round; anything else means matches were lost.
    playing = defaultdict(list)
    for match in matches:
        playing[match["round"]] += [match["home"], match["away"]]
    if sorted(playing) != list(range(1, len(playing) + 1)):
        raise InvalidGroup("A round is missing")
    for number, listed in playing.items():
        if sorted(listed) != sorted(names):
            raise InvalidGroup(f"Round {number} does not list every team once")

    # The published standings must follow from the results.
    totals = defaultdict(lambda: [0, 0, 0, 0, 0])
    for match in matches + carried:
        if match["score"]:
            home, away = match["score"]
            for name, won, lost in ((match["home"], home, away), (match["away"], away, home)):
                result = (1, won > lost, won < lost, won, lost)
                totals[name] = [a + b for a, b in zip(totals[name], result)]
    for team in teams:
        published = [team[c] for c in ("played", "won", "lost", "games_won", "games_lost")]
        if published != totals[team["name"]]:
            raise InvalidGroup(f"Results give {totals[team['name']]}, not {team}")
        if team["points"] != 2 * team["won"] + team["adjustment"]:
            raise InvalidGroup(f"Points do not add up: {team}")


def _plain(text):
    """Upper case without accents: the PDFs write both PALES and PALÉS."""
    decomposed = unicodedata.normalize("NFD", text.upper())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def _venues(lines, names):
    """Return the address of each team whose club is listed."""
    clubs = {}
    for index, line in enumerate(lines[:-2]):
        if line[-1]["text"].strip() != "Delegat":
            continue
        contact = line[-1]["x0"] - 2  # contact details start here
        club, street, town = (_text([w for w in row if w["x1"] < contact]) for row in lines[index:index + 3])
        # Some clubs also typed an email into their address.
        address = re.sub(r"\(?[\w.+-]+@[\w.-]+\)?", "", f"{street}, {town}").strip()
        if club and re.match(r"\d{5} ", town) and not re.search(r"@|\d([ .-]?\d){8}", address):
            clubs[_plain(club)] = address
    # "CTT CARDEDEU" is the club of "CTT CARDEDEU EIG 'A'".
    prefixes = {club: club for club in clubs} | {t: c for t, c in TEAM_CLUBS.items() if c in clubs}
    venues = {}
    for name in sorted(names):
        matching = [prefix for prefix in prefixes if _plain(name).startswith(prefix)]
        if matching:
            venues[name] = clubs[prefixes[max(matching, key=len)]]
    return venues
