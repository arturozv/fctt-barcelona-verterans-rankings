"""Download a season's group calendars and save the ones that changed.

Usage: python collector/collect_league.py SEASON   (for example 2627)

Writes data/SEASON/league/GROUP.json. The original PDFs are not archived
because they contain the club delegates' phone numbers and emails.
"""
import json
import re
import sys
from pathlib import Path
from urllib.error import HTTPError

from collect import ROOT, download
from league import parse_group

SITE = "https://www.rtbtt.com/"


def find_groups(index_html, season):
    """Return {group: PDF address}. New phases appear in the index as they start."""
    paths = re.findall(rf'href="(lligues{season}/VET[^"]*\.pdf)"', index_html)
    return {Path(path).stem: SITE + path for path in sorted(set(paths))}


def to_json(group):
    """One team or match per line, so that changes are easy to read in git."""
    def lines(items):
        return "[\n" + ",\n".join("  " + json.dumps(item, ensure_ascii=False) for item in items) + "\n ]"
    parts = [f' {json.dumps(key)}: ' + (lines(value) if key in ("teams", "matches") and value
                                        else json.dumps(value, ensure_ascii=False))
             for key, value in group.items()]
    return "{\n" + ",\n".join(parts) + "\n}\n"


def collect(season, root=ROOT):
    """Save every changed group. Return the problems found, without stopping at the first."""
    groups = find_groups(download(f"{SITE}calendaris_{season}.html", retry=True).decode("latin-1"), season)
    if not groups:
        return ["No veterans groups found in the calendar index"]
    problems = []
    folder = root / "data" / season / "league"
    folder.mkdir(parents=True, exist_ok=True)
    for name, url in groups.items():
        path = folder / f"{name}.json"
        try:
            content = to_json(parse_group(download(url)))
        except HTTPError as error:
            if error.code == 404 and not path.exists():
                print(f"{name}: listed but not published")
            else:
                problems.append(f"{name}: {error}")
            continue
        except Exception as error:  # a broken file must not block the other groups
            problems.append(f"{name}: {error!r}")
            continue
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            path.write_text(content, encoding="utf-8")
            print(f"{name}: saved")
    return problems


if __name__ == "__main__":
    if problems := collect(sys.argv[1]):
        sys.exit("\n".join(problems))
