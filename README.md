# FCTT Barcelona veterans ranking tracker

Tracks how the [veterans table tennis ranking](https://www.rtbtt.com/lligues2627/ranquing/absolut_veterans.pdf)
changes over the season. Unofficial; data from RTBTT.

**Site:** https://arturozv.github.io/fctt-barcelona-verterans-rankings/

## How the data flows

Sources are only read by the scheduled job. The site is static: visitors' browsers only load files from the site
itself, never from RTBTT or the federation.

### What goes where

```mermaid
flowchart TD
    subgraph sources["Sources"]
        ranking["RTBTT<br>ranking PDF"]
        calendar["RTBTT<br>calendar index and group PDFs"]
        acta["Federation<br>match report PDFs"]
    end

    subgraph collectors["Collect ranking (GitHub Actions)"]
        collect["collect.py<br>read and validate"]
        league["collect_league.py<br>check standings against results"]
        reports["collect_reports.py<br>check scores against the calendar"]
    end

    subgraph stored["Stored in the repository when something changes"]
        snapshots[("data/SEASON/<br>TIMESTAMP.csv.gz")]
        groups[("data/SEASON/league/<br>GROUP.json")]
        matches[("data/SEASON/reports/<br>GROUP.json")]
        licences[("data/SEASON/<br>licences.json")]
        release[("pdfs-SEASON release<br>original ranking PDFs")]
    end

    subgraph publish["Publish site (GitHub Actions)"]
        build["build.py<br>link players, compare weeks"]
        dist["dist/<br>HTML, CSS, JS and JSON"]
    end

    ranking --> collect
    calendar --> league
    acta --> reports
    league -->|played matches| reports
    collect --> release
    collect --> snapshots
    league --> groups
    reports --> matches
    byhand["Added by hand"] --> licences
    snapshots --> build
    groups --> build
    matches --> build
    licences --> build
    build --> dist
    dist --> pages["GitHub Pages"]
    pages --> browser["Visitor's browser"]
```

### When it happens

```mermaid
sequenceDiagram
    participant Job as Collect ranking
    participant RTBTT
    participant Fed as Federation
    participant Repo as Repository
    participant Pub as Publish site
    participant Pages as GitHub Pages
    actor Visitor

    Note over Job: 07:23 UTC every day, and every 2 hours around<br/>rounds. Often later, or started by hand
    Job->>Repo: Check out code and saved data
    Job->>RTBTT: Get the ranking PDF
    RTBTT-->>Job: PDF
    Job->>Job: Validate, keep if it changed
    Job->>RTBTT: Get the calendar index and every group PDF
    RTBTT-->>Job: HTML and PDFs
    Job->>Job: Validate, keep the groups that changed
    loop Each played match without a report, 100 at most
        Job->>Fed: Get the match report, 5 seconds apart
        Fed-->>Job: PDF
        Job->>Job: Validate and keep, or retry next run
    end

    alt Something changed
        opt New ranking
            Job->>Repo: Archive the original PDF in the release
        end
        Job->>Repo: Commit and push data/
        Job->>Pub: Start
        Pub->>Repo: Check out code and data
        Pub->>Pub: Build dist/
        Pub->>Pages: Deploy
    else Nothing changed
        Note over Job: Ends without a commit
    end

    Note over Repo,Pub: A push to main by a person<br/>also starts Publish site

    Visitor->>Pages: Open a page
    Pages-->>Visitor: HTML, CSS, JS and JSON
    Note over Visitor: Tables and charts are drawn in the browser
```

A problem in one source makes the job fail, but data collected from the others is still saved and published.

## Collector

A GitHub Actions job checks the PDF every day, and every two hours (05:23 to 21:23 UTC) from each match day until
four days later, according to the saved calendars (`collector/in_round.py`). When the data has changed it:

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
`home.html` is the reader's own page: their next matches, ranking, group and latest results. It needs them to mark
themselves on their player page, and then the site's plain address opens it. That choice and the stars are kept
only in their browser.
`round.html` shows one round of every group: results, individual matches won by the player with fewer points, and each team's
chances before and after it, worked out in the page from the same totals (`outcomes` in the league data).
`league.html` shows the standings of every group, or one group with its matches and each team's chances. `team.html` shows one team's
matches, standings and ranked players, and how its next rival's players come into the match: who played the last five matches, their
form and earlier results against them. Reports only give names. `build.py` looks them up in
`data/SEASON/licences.json` (taken by hand from fctt.cat's ranking pages; add misspellings there), then among the
team's ranked players, and leaves the name without a link when in doubt. A team is a name within a division, as in the ranking: last season's
play-offs mix divisions, so there a name can stand for two teams of the same club, and the page says so.

Every section heading has an `id` that is the same in both languages, and `addSectionLinks` in `common.js` puts next to it
the link to copy. Keep the ids when changing a page, so that shared links still work.
The chances of finishing in the top 4, staying up or being promoted (`collector/chances.py`) are the percentage of teams
that did it with the same points after the same number of matches. `data/outcomes.json` has those totals for the 2022/23 to
2025/26 seasons, taken once from the calendars, without any team. It is the only data shared between seasons. "Guaranteed"
points are calculated from the group's pending matches. The lowest division and the 1a title group have none, because
their format is different. If the federation changes the
[competition system](https://www.rtbtt.com/Sistema_competicio_veterans_2627.pdf), review both files.

It is published to GitHub Pages on every push to `main` and whenever the job saves new data.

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
