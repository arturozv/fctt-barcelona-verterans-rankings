"""Download a season's ranking and save a snapshot if the data changed.

Usage: python collector/collect.py SEASON   (for example 2627)

Writes data/SEASON/TIMESTAMP.csv.gz, and the original PDF to
out/SEASON-TIMESTAMP.pdf.gz so the workflow can archive it.
"""
import csv
import gzip
import io
import sys
import time
import urllib.request
from pathlib import Path
from urllib.error import HTTPError

from parse import FIELDS, parse

ROOT = Path(__file__).resolve().parent.parent
URL = "https://www.rtbtt.com/lligues{season}/ranquing/absolut_veterans.pdf"
RETRY_AFTER = 30  # seconds


def download(url, retry=False):
    """Return the file at an address. With `retry`, try once more if the site does not answer."""
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (ranking-collector)"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.read()
    except HTTPError:  # it did answer
        raise
    except OSError as error:
        if not retry:
            raise
        print(f"{url}: {error}. Trying again in {RETRY_AFTER} seconds")
    time.sleep(RETRY_AFTER)
    return download(url)


def to_csv(rows):
    text = io.StringIO()
    writer = csv.DictWriter(text, FIELDS, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return text.getvalue().encode()


def save(pdf, season, root=ROOT):
    """Return the new snapshot's path, or None if the data has not changed."""
    updated_at, rows = parse(pdf)
    content = to_csv(rows)
    folder = root / "data" / season
    snapshots = sorted(folder.glob("*.csv.gz"))
    if snapshots and gzip.decompress(snapshots[-1].read_bytes()) == content:
        return None

    timestamp = updated_at.strftime("%Y-%m-%dT%H%M%S")
    snapshot = folder / f"{timestamp}.csv.gz"
    if snapshots and snapshot <= snapshots[-1]:
        raise SystemExit(f"{timestamp} has new data but is not newer than {snapshots[-1].name}")

    archive = root / "out" / f"{season}-{timestamp}.pdf.gz"
    for path, data in ((archive, pdf), (snapshot, content)):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(gzip.compress(data, mtime=0))
    return snapshot


if __name__ == "__main__":
    season = sys.argv[1]
    snapshot = save(download(URL.format(season=season), retry=True), season)
    print(f"New snapshot: {snapshot.name}" if snapshot else "No changes")
