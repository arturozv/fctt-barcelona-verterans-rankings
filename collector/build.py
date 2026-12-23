"""Build the static site into dist/ from the saved snapshots and league groups.

Usage: python collector/build.py [OUTPUT_FOLDER]

Each season is built only from its own data; nothing links two seasons.
"""
import csv
import gzip
import json
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path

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
    return {"season": folder.name, "groups": groups, "venues": venues}


def build(output, root=ROOT):
    shutil.copytree(root / "site", output, dirs_exist_ok=True)
    (output / "data").mkdir(exist_ok=True)
    seasons = sorted((f for f in (root / "data").iterdir() if f.is_dir()), reverse=True)
    files = {folder.name: build_season(folder) for folder in seasons}
    files["seasons"] = list(files)
    files |= {f"{folder.name}-history": build_history(folder) for folder in seasons}
    files |= {f"{folder.name}-league": build_league(folder) for folder in seasons}
    for name, content in files.items():
        (output / "data" / f"{name}.json").write_text(
            json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist")
