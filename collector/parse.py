"""Turn the RTBTT veterans ranking PDF into validated rows.

The PDF has one row per player and team, so a player can span several rows.
Text columns can overlap on the page, so cells are read in drawing order
(one cell after another) instead of left to right.
"""
import io
import re
from collections import defaultdict
from datetime import datetime

import pdfplumber

FIELDS = ["position", "licence", "name", "club", "division", "played", "won", "lost",
          "games_won", "games_lost", "points", "initial_points"]

HEADER_BOTTOM = 112
# Right edge of each numeric column, matched against the centre of the cell.
NUMBER_COLUMNS = [(379, "played"), (396, "won"), (412.5, "lost"), (436, "won_pct"),
                  (456, "games_won"), (472, "games_lost"), (496, "games_won_pct"),
                  (524, "points"), (552, "initial_points"), (580, "difference")]
INTEGERS = ["position", "played", "won", "lost", "games_won", "games_lost",
            "points", "initial_points", "difference"]


class InvalidRanking(Exception):
    pass


def parse(pdf_bytes):
    """Return (updated_at, rows). Raise InvalidRanking if anything looks wrong."""
    updated_at = None
    rows = []
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            if updated_at is None:
                updated_at = _updated_at(page.extract_text())
            for line in _lines(page.chars):
                row = _row(line)
                if row.get("points") != "Punts":  # column titles
                    rows.append(row)
    return updated_at, _validate(rows)


def _updated_at(text):
    match = re.search(r"Actualitzat: (\d+/\d+/\d+ \d+:\d+:\d+)", text)
    if not match:
        raise InvalidRanking("No 'Actualitzat' date found")
    return datetime.strptime(match[1], "%d/%m/%Y %H:%M:%S")


def _lines(chars):
    by_top = defaultdict(list)
    for char in chars:
        if char["top"] >= HEADER_BOTTOM:
            by_top[round(char["top"])].append(char)
    lines = []
    last_top = None
    for top in sorted(by_top):
        if last_top is not None and top - last_top <= 3:
            lines[-1].extend(by_top[top])
        else:
            lines.append(by_top[top])
            last_top = top
    return lines


def _row(chars):
    cells = []  # [x0, text, x1]
    for char in chars:
        if cells and abs(char["x0"] - cells[-1][2]) < 1.5:
            cells[-1][1] += char["text"]
            cells[-1][2] = char["x1"]
        else:
            cells.append([char["x0"], char["text"], char["x1"]])

    row = {}
    for x0, text, x1 in cells:
        text = text.strip()
        if not text:
            continue
        column = _column(x0, x1)
        if column == "club":
            # A long club name can run straight into the division.
            match = re.fullmatch(r"(.+?)(Veterans \d+a.*)", text)
            if match:
                text = match[1].strip()
                _set(row, "division", match[2])
        _set(row, column, text)
    return row


def _column(x0, x1):
    if x1 < 48:
        return "position"
    if x1 < 76.5:
        return "licence"
    if x0 < 80:
        return "name"
    if x0 < 185:
        return "club"
    if x0 < 362:
        return "division"
    centre = (x0 + x1) / 2
    for right, column in NUMBER_COLUMNS:
        if centre < right:
            return column
    raise InvalidRanking(f"Text outside the table at x={x0:.0f}")


def _set(row, column, text):
    if column in row:
        raise InvalidRanking(f"Two values for {column}: {row[column]!r} and {text!r}")
    row[column] = text


def _validate(rows):
    if not rows:
        raise InvalidRanking("No rows found")
    players = {}
    for row in rows:
        try:
            for field in INTEGERS:
                row[field] = int(row[field])
            if not row["licence"].isdigit() or not row["club"]:
                raise ValueError("bad licence or club")
            if not row["division"].startswith("Veterans"):
                raise ValueError("bad division")
        except (KeyError, ValueError) as error:
            raise InvalidRanking(f"Bad row {row}: {error!r}") from error

        if row["won"] + row["lost"] != row["played"]:
            raise InvalidRanking(f"Matches do not add up: {row}")
        if row["points"] - row["initial_points"] != row["difference"]:
            raise InvalidRanking(f"Points do not add up: {row}")

        # Only a player's first row carries the name.
        first = players.setdefault(row["licence"], row)
        if "name" not in first:
            raise InvalidRanking(f"Player without a name: {row}")
        row.setdefault("name", first["name"])
        for field in ("name", "position", "points", "initial_points"):
            if row[field] != first[field]:
                raise InvalidRanking(f"Rows of one player disagree on {field}: {row}")

    # A gap in the positions means rows were lost.
    positions = sorted(player["position"] for player in players.values())
    if positions != list(range(1, len(players) + 1)):
        raise InvalidRanking("Positions are not 1..N")
    return [{field: row[field] for field in FIELDS} for row in rows]
