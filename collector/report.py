"""Read the individual matches from a match report ("acta") PDF."""
import io
import re

import pdfplumber


class InvalidReport(Exception):
    pass


def _pair(text):
    """Return "8 - 11" as [8, 11], or None for an empty cell. One report has "11 - -4" by mistake."""
    numbers = re.fullmatch(r"-?(\d+) - -?(\d+)", text)
    if text and not numbers:
        raise InvalidReport(f"Unexpected score {text!r}")
    return [int(n) for n in numbers.groups()] if numbers else None


def _players(cell):
    """Return the names in a cell. Partners in doubles are on separate lines, but a long name can also wrap."""
    names = [""]
    for line in cell.split("\n"):
        if "," in names[-1] and "," in line:
            names.append("")
        names[-1] = f"{names[-1]} {line}".strip()
    return names


def parse_report(pdf_bytes):
    """Return {round, home, away, score, matches}, checking that the scores add up.

    "home" is the team printed first, which is sometimes the visiting one.
    """
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        tables = pdf.pages[0].extract_tables()
        text = pdf.pages[0].extract_text() or ""
    match_round = re.search(r"Grup .*? J\. ?(\d+)", text)
    rows = [[cell.strip() for cell in row if cell is not None] for table in tables for row in table]
    header = next((i for i, row in enumerate(rows) if row[1:2] == ["ABC"] and row[3:4] == ["XYZ"]), None)
    if header is None or not match_round:
        raise InvalidReport("Not a match report")

    matches, total = [], [0, 0]
    for _, side, home, _, away, *scores in rows[header + 1:]:
        if side not in ("A", "B", "C", "Db"):
            break
        *games, result, running = [_pair(score) for score in scores[:7]]
        if not result:
            continue  # not needed: the doubles are only played at 3-3
        games = [game for game in games if game]
        won = [sum(h > a for h, a in games), sum(a > h for h, a in games)]
        total[result[1] > result[0]] += 1
        if won != result or running != total:
            raise InvalidReport(f"Scores do not add up in {home} - {away}")
        matches.append({"home": _players(home), "away": _players(away), "games": games})
    return {"round": int(match_round[1]), "home": " ".join(rows[header][2].split()), "away": " ".join(rows[header][4].split()),
            "score": total, "matches": matches}
