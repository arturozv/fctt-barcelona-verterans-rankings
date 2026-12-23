"""Say whether a season's matches are being played, or were in the last few days.

Usage: python collector/in_round.py SEASON   (prints true or false)

The scheduled job runs more often on those days.
"""
import json
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DAYS_AFTER = 4


def in_round(season, today, root=ROOT):
    days = {str(today - timedelta(days=n)) for n in range(DAYS_AFTER + 1)}
    return any(match["date"] in days and "BYE" not in (match["home"], match["away"])
               for path in (root / "data" / season / "league").glob("*.json")
               for match in json.loads(path.read_text(encoding="utf-8"))["matches"])


if __name__ == "__main__":
    print(str(in_round(sys.argv[1], date.today())).lower())
