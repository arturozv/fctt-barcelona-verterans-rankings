"""Download the match reports of a season's played matches that are not saved yet.

Usage: python collector/collect_reports.py SEASON   (for example 2627)

Writes data/SEASON/reports/GROUP.json: the individual matches of each team match.
Run it after collect_league.py, which says which matches have been played.
"""
import json
import sys
import time
from pathlib import Path

from collect import ROOT, download
from report import InvalidReport, parse_report

URL = "https://control.fctt.cat/partido/{number}/imprimir/acta"
# Report number minus calendar number, with the groups that have their own. To find one, compare the
# address of any of the group's "Descarregar acta" links on fctt.cat with that match's id in data/SEASON/league.
OFFSETS = {"2627": {"default": 5505, "VET3A_G2": 6233, "VET4B_G2": 5953, "VET4C_G1": 5953}}
# Matches whose home and away legs have each other's report.
SWAPPED = {"2627": {2746: 2774, 2774: 2746}}
PAUSE = 5  # seconds between downloads: the federation's service allows 60 requests a minute in total
LIMIT = 100  # downloads per run
MAX_FAILURES = 3  # in a row, in one group


def tally(matches):
    """Return the team score that some individual matches add up to."""
    home = sum(sum(h > a for h, a in m["games"]) * 2 > len(m["games"]) for m in matches)
    return [home, len(matches) - home]


def for_match(report, match):
    """Return the report's individual matches with the match's home team first."""
    matches, score = report["matches"], report["score"]
    # One name may differ a little ("CTT COLLBATO"), so either team is enough.
    straight = report["home"] == match["home"] or report["away"] == match["away"]
    swapped = report["home"] == match["away"] or report["away"] == match["home"]
    if straight == swapped or report["round"] != match["round"]:
        raise InvalidReport(f"It is for {report['home']} - {report['away']}, round {report['round']}")
    if swapped:
        score = score[::-1]
        matches = [{"home": m["away"], "away": m["home"], "games": [g[::-1] for g in m["games"]]} for m in matches]
    if score != match["score"]:
        raise InvalidReport(f"It says {score}, but the calendar {match['score']}")
    return matches


def to_json(reports):
    """One report per line, so that changes are easy to read in git."""
    lines = (f'"{number}": {json.dumps(reports[number], ensure_ascii=False)}' for number in sorted(reports, key=int))
    return "{\n" + ",\n".join(lines) + "\n}\n"


def collect(season, root=ROOT, pause=PAUSE, limit=LIMIT):
    """Save the missing reports. Return the groups where they can't be downloaded."""
    downloads, failing = 0, []
    for path in sorted((root / "data" / season / "league").glob("*.json")):
        target = root / "data" / season / "reports" / path.name
        reports = json.loads(target.read_text(encoding="utf-8")) if target.exists() else {}
        offset = OFFSETS[season].get(path.stem, OFFSETS[season]["default"])
        failures = 0
        for match in json.loads(path.read_text(encoding="utf-8"))["matches"]:
            number = str(match["id"])
            if not match["score"] or "BYE" in (match["home"], match["away"]):
                continue
            if number in reports and tally(reports[number]) == match["score"]:
                continue
            if downloads == limit:
                return failing  # the next run continues
            if downloads:
                time.sleep(pause)
            downloads += 1
            report_id = SWAPPED.get(season, {}).get(match["id"], match["id"]) + offset
            try:
                reports[number] = for_match(parse_report(download(URL.format(number=report_id))), match)
            except Exception as error:  # it may not be ready yet: the next run tries again
                print(f"{path.stem} {number}: {error!r}")
                failures += 1
                if failures == MAX_FAILURES:
                    failing.append(path.stem)
                    break
                continue
            failures = 0
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(to_json(reports), encoding="utf-8")
    return failing


if __name__ == "__main__":
    if failing := collect(sys.argv[1]):
        sys.exit(f"Reports failing in {', '.join(failing)}")
