# FCTT Barcelona veterans ranking tracker

Tracks how the [veterans table tennis ranking](https://www.rtbtt.com/lligues2627/ranquing/absolut_veterans.pdf)
changes over the season. Unofficial; data from RTBTT.

**Site:** https://arturozv.github.io/fctt-barcelona-verterans-rankings/

## Collector

A GitHub Actions job checks the PDF four times a day. When the data has changed it:

- saves a snapshot in `data/SEASON/TIMESTAMP.csv.gz` (one row per player and team)
- archives the original PDF in the `pdfs-SEASON` release

The same job reads every veterans group listed in the
[calendar index](https://www.rtbtt.com/calendaris_2627.html) and keeps its standings, matches and venues in
`data/SEASON/league/GROUP.json`, replaced when they change (git keeps the history). A group is only saved if its
standings match its results. These PDFs also contain delegates' phone numbers and emails, so they are not archived
and must never be added to the repository; the test fixtures only include the match pages.

Then it downloads the federation's match report ("acta") of each played match, once, and keeps who played whom
and every game score in `data/SEASON/reports/GROUP.json`. A report is only saved if its scores add up and it
matches the calendar. Downloads are five seconds apart and at most 100 per run, because the federation's service
is limited: don't speed this up. Report numbers are the calendar's plus an offset, set in `collector/collect_reports.py`.

If a PDF fails validation, the job fails and keeps the data it already had for it.
`TIMESTAMP` is the "Actualitzat" time printed in the PDF (Barcelona time).

Every new season, update `SEASON` in `.github/workflows/collect.yml` and add its offset to `OFFSETS`. GitHub pauses scheduled
jobs after 60 days without repository activity, so check in the Actions tab that "Collect ranking" is still enabled.

## Site

`collector/build.py` turns the snapshots and `site/` (plain HTML, CSS and JavaScript) into a static site in `dist/`.
Each season is built only from its own data. The weekly change compares the latest snapshot
with the last one from an earlier calendar week of the same season.
`player.html` shows one player's points chart and log of changes for the chosen season.
`league.html` shows the standings of every group, or one group with its matches. `team.html` shows one team's
matches, standings and ranked players. Reports only give names. `build.py` looks them up in
`data/SEASON/licences.json` (taken by hand from fctt.cat's ranking pages; add misspellings there), then among the
team's ranked players, and leaves the name without a link when in doubt. A team is a name within a division, as in the ranking: last season's
play-offs mix divisions, so there a name can stand for two teams of the same club, and the page says so.

It is published to GitHub Pages on every push to `main` and after every new snapshot.

## Development

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m unittest discover -s tests
.venv/bin/python collector/collect.py 2627
.venv/bin/python collector/collect_league.py 2627
.venv/bin/python collector/collect_reports.py 2627
.venv/bin/python collector/build.py
python3 -m http.server -d dist
```
