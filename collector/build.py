"""Build the static site into dist/ from the saved snapshots and league groups.

Usage: python collector/build.py [OUTPUT_FOLDER]

Each season is built only from its own data; nothing links two seasons.
The only exception is chances.py, with overall totals of earlier seasons.
"""
import csv
import gzip
import hashlib
import json
import re
import shutil
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

from chances import OUTCOMES, chances

ROOT = Path(__file__).resolve().parent.parent
# The PDF glues play-off information to some clubs: "TITUS BADALONA1r2aA".
CLUB_SUFFIX = re.compile(r"(1r|2n|3r|4t|\d?\dè)\da[A-Z]?$")
TEAM_NUMBERS = ["played", "won", "lost", "games_won", "games_lost"]


def load(snapshot):
    """Return the players of a snapshot by licence, in ranking order."""
    players = {}
    for row in csv.DictReader(gzip.decompress(snapshot.read_bytes()).decode().splitlines()):
        player = players.setdefault(row["licence"], {
            "id": row["licence"],
            "name": row["name"],
            "position": int(row["position"]),
            "points": int(row["points"]),
            "initial": int(row["initial_points"]),
            "teams": [],
        })
        player["teams"].append({
            "club": CLUB_SUFFIX.sub("", row["club"]).strip(),
            "division": row["division"].removeprefix("Veterans "),
            **{field: int(row[field]) for field in TEAM_NUMBERS},
        })
    return players


def taken_at(snapshot):
    return datetime.strptime(snapshot.name.removesuffix(".csv.gz"), "%Y-%m-%dT%H%M%S")


def baseline(snapshots):
    """Return the last snapshot from a calendar week before the latest one's."""
    week = taken_at(snapshots[-1]).isocalendar()[:2]
    earlier = [s for s in snapshots if taken_at(s).isocalendar()[:2] < week]
    return earlier[-1] if earlier else None


def build_season(folder):
    snapshots = sorted(folder.glob("*.csv.gz"))
    players = load(snapshots[-1])
    previous = baseline(snapshots)
    if previous:
        before = load(previous)
        for licence, player in players.items():
            if old := before.get(licence):
                player["week"] = {
                    "points": player["points"] - old["points"],
                    "position": old["position"] - player["position"],  # positive = moved up
                    **{field: sum(t[field] for t in player["teams"]) - sum(t[field] for t in old["teams"])
                       for field in ("played", "won")},
                }
    return {
        "season": folder.name,
        "updated": taken_at(snapshots[-1]).isoformat(),
        "comparedWith": taken_at(previous).isoformat() if previous else None,
        "players": list(players.values()),
    }


def build_history(folder):
    """Return every snapshot of a season as compact rows, for the player pages."""
    snapshots = sorted(folder.glob("*.csv.gz"))
    history = {}
    for index, snapshot in enumerate(snapshots):
        for licence, player in load(snapshot).items():
            # [points, position, played, won] per snapshot, or None if not listed.
            rows = history.setdefault(licence, [None] * len(snapshots))
            rows[index] = [player["points"], player["position"],
                           *(sum(team[field] for team in player["teams"]) for field in ("played", "won"))]
    return {"dates": [taken_at(s).isoformat() for s in snapshots], "players": history}


def build_league(folder):
    """Return every group of a season, plus the venue of each team name."""
    groups, venues = [], {}
    for path in sorted((folder / "league").glob("*.json")):
        group = json.loads(path.read_text(encoding="utf-8"))
        venues |= group.pop("venues")  # play-off files lack some that other groups have
        group["division"] = group["division"].removeprefix("Veterans ")
        groups.append({"id": path.stem, **group})
    lowest = max((group["division"] for group in groups), default=None)
    for group in groups:
        if group.get("teams") and group["division"] != lowest and (found := chances(group)):
            group["chances"] = found
    return {"season": folder.name, "groups": groups, "venues": venues, "outcomes": OUTCOMES}


def _words(text):
    plain = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c)).lower()
    return re.sub("[^a-z]+", " ", plain).replace("fco ", "francisco ").split()


def find_player(name, team):
    """Return who a report's "SURNAMES, NAMES" is among a team's ranked players, or None if in doubt.

    The ranking shortens names: "GARCIA LOPEZ, JOSE MANUEL" may be "GARCIA Jose Manuel" or "GARCIA Jose M.".
    """
    surnames, _, given = (_words(part) for part in name.partition(","))

    def fits(player):
        words = player["name"].split()
        upper = [word for word in words if word == word.upper() and "." not in word]
        surname, rest = _words(" ".join(upper)), _words(" ".join(w for w in words if w not in upper))
        # What is left are the given names and perhaps initials: "VINUESA G. Victor".
        short, long = sorted([rest, given + surnames[len(surname):]], key=len)
        return surnames[:len(surname)] == surname and rest and all(
            any(a.startswith(b) or b.startswith(a) for b in long) for a in short)

    found = [player["id"] for player in team if fits(player)]
    return found[0] if len(found) == 1 else None


def build_matches(folder):
    """Return the individual matches of each team match: [home players, away players, games].

    Players are given by licence, or by name if they can't be identified in the ranking.
    """
    players, teams = load(sorted(folder.glob("*.csv.gz"))[-1]), {}
    official = folder / "licences.json"
    licences = json.loads(official.read_text(encoding="utf-8")) if official.exists() else {}
    for player in players.values():
        for team in player["teams"]:
            teams.setdefault((team["division"], team["club"]), []).append(player)

    def identify(name, team):
        licence = licences.get(name) or find_player(name, team)
        return licence if licence in players else name

    result = {}
    for path in sorted((folder / "reports").glob("*.json")):
        group = json.loads((folder / "league" / path.name).read_text(encoding="utf-8"))
        division = group["division"].removeprefix("Veterans ")
        reports = json.loads(path.read_text(encoding="utf-8"))
        for match in group["matches"]:
            sides = [(side, teams.get((division, match[side]), [])) for side in ("home", "away")]
            if report := reports.get(str(match["id"])):
                result[match["id"]] = [
                    [*([identify(name, team) for name in single[side]] for side, team in sides), single["games"]]
                    for single in report]
    return result


def add_versions(folder):
    """Add each file's version to its address in the pages.

    Browsers keep files for a few minutes, and an old page with a new script would not work.
    """
    def versioned(match):
        content = (folder / match[1]).read_bytes()
        return f'"{match[1]}?v={hashlib.sha256(content).hexdigest()[:8]}"'
    for page in folder.glob("*.html"):
        page.write_text(re.sub(r'"([\w-]+\.(?:js|css|svg))"', versioned, page.read_text(encoding="utf-8")), encoding="utf-8")


def build(output, root=ROOT):
    shutil.copytree(root / "site", output, dirs_exist_ok=True)
    add_versions(output)
    (output / "data").mkdir(exist_ok=True)
    seasons = sorted((f for f in (root / "data").iterdir() if f.is_dir()), reverse=True)
    files = {folder.name: build_season(folder) for folder in seasons}
    files["seasons"] = list(files)
    files |= {f"{folder.name}-history": build_history(folder) for folder in seasons}
    files |= {f"{folder.name}-league": build_league(folder) for folder in seasons}
    files |= {f"{folder.name}-matches": build_matches(folder) for folder in seasons}
    for name, content in files.items():
        (output / "data" / f"{name}.json").write_text(
            json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist")
