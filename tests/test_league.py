import copy
import gzip
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "collector"))

import collect_league
from league import InvalidGroup, _validate, _venues, parse_group


def fixture(name):
    return gzip.decompress((HERE / "fixtures" / name).read_bytes())


class ParseRealPdfs(unittest.TestCase):
    def test_phase_1(self):
        group = parse_group(fixture("group-phase1.pdf.gz"))
        self.assertEqual((group["division"], group["group"], group["phase"]), ('Veterans 4a "A"', "2", 1))
        self.assertEqual(len(group["teams"]), 8)
        self.assertEqual(group["teams"][5], {
            "position": 6, "name": "CTT SANT QUIRZE DEL VALLÈS - Vet C", "played": 9, "won": 4, "lost": 5,
            "games_won": 22, "games_lost": 34, "adjustment": 0, "points": 8})
        self.assertEqual(len(group["matches"]), 56)
        self.assertEqual(group["matches"][2], {
            "id": 2689, "round": 1, "date": "2026-09-29", "time": "20:00",
            "home": "CTT ATENEU 1882", "away": "CTT OLESA", "score": [0, 6]})
        self.assertIsNone(group["matches"][-1]["score"])  # not played yet

    def test_phase_2_counts_phase_1_results(self):
        group = parse_group(fixture("group-phase2.pdf.gz"))
        self.assertEqual((group["group"], group["phase"]), ("A", 2))
        self.assertEqual(len(group["matches"]), 48)  # only its own matches
        self.assertEqual(group["teams"][0]["played"], 26)

    def test_play_off(self):
        group = parse_group(fixture("group-playoff.pdf.gz"))
        self.assertEqual((group["group"], group["phase"], group["teams"]), ("Play-Off Títol", 3, []))
        self.assertEqual(group["rounds"][1], "Semifinals anada")
        self.assertEqual(len(group["matches"]), 5)


class Validation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.good = parse_group(fixture("group-phase1.pdf.gz"))

    def test_accepts_a_points_adjustment(self):
        group = copy.deepcopy(self.good)
        group["teams"][0]["adjustment"] = -2
        group["teams"][0]["points"] -= 2
        _validate(group, [])

    def test_rejects_bad_data(self):
        def wrong_score(g): g["matches"][0]["score"] = [4, 2]
        def lost_future_match(g): g["matches"].pop()
        def lost_round(g): g["matches"] = [m for m in g["matches"] if m["round"] != 12]
        def lost_team(g): g["teams"].pop(3)
        def repeated_match(g): g["matches"].append(g["matches"][0])
        def wrong_points(g): g["teams"][0]["points"] += 1
        def unknown_team(g): g["matches"][-1]["home"] = "CTT RUB"
        def no_matches(g): g["matches"] = []
        for change in (wrong_score, lost_future_match, lost_round, lost_team, repeated_match,
                       wrong_points, unknown_team, no_matches):
            group = copy.deepcopy(self.good)
            _validate(group, [])
            change(group)
            with self.subTest(change.__name__), self.assertRaises(InvalidGroup):
                _validate(group, [])


def line(*cells):
    return [{"text": text, "x0": x, "x1": x + 5 * len(text), "top": 0} for x, text in cells]


class Venues(unittest.TestCase):
    def test_never_keeps_contact_details(self):
        lines = [
            line((63, "CTT CARDEDEU"), (378, "Delegat")),
            line((63, "C/ MAJOR, 1"), (378, "Sr. NOM INVENTAT")),
            line((63, "08440"), (97, "CARDEDEU(club@example.com)"), (378, "600000000")),
            line((63, "930000000"), (378, "delegat@example.com")),
            line((63, "SCR EL CIERVO"), (378, "Delegat")),
            line((63, "C/ NOVA, 2 Tel. 600 000 000"), (378, "Sr. NOM INVENTAT")),
            line((63, "08205"), (97, "SABADELL"), (378, "600000000")),
            line((63, "CTT CALELLA"), (378, "Delegat")),
            line((63, "C/ VELLA, 3"), (378, "Sra. NOM INVENTAT")),
            line((63, "08370"), (97, "CALELLA"), (378, "600000000")),
        ]
        names = {"CTT CARDEDEU EIG 'A'", "EL CIERVO", "MATSURI CALELLA", "CTT RUBI"}
        self.assertEqual(_venues(lines, names), {
            "CTT CARDEDEU EIG 'A'": "C/ MAJOR, 1, 08440 CARDEDEU",
            "MATSURI CALELLA": "C/ VELLA, 3, 08370 CALELLA",
        })

    def test_saved_data_has_no_contact_details(self):
        for path in (HERE.parent / "data").glob("*/league/*.json"):
            with self.subTest(path.name):
                self.assertNotRegex(path.read_text(encoding="utf-8"), r"@|\d{9}|Delegat")


class Collect(unittest.TestCase):
    def test_one_bad_group_does_not_block_the_others(self):
        good = fixture("group-phase1.pdf.gz")
        files = {
            "calendaris_2627.html": b'<a href="lligues2627/VET1.pdf"><a href="lligues2627/VET2.pdf">'
                                    b'<a href="lligues2627/VET3.pdf"><a href="lligues2627/PRIM_G1.pdf">',
            "VET1.pdf": b"not a pdf", "VET3.pdf": good}

        def download(url, retry=False):
            name = url.rsplit("/", 1)[1]
            if name not in files:
                raise HTTPError(url, 404, "Not Found", None, None)
            return files[name]

        with tempfile.TemporaryDirectory() as root, patch.object(collect_league, "download", download):
            saved = Path(root, "data/2627/league")
            with redirect_stdout(StringIO()) as output:
                problems = collect_league.collect("2627", Path(root))
            self.assertEqual([p.name for p in saved.iterdir()], ["VET3.json"])
            self.assertEqual([p[:5] for p in problems], ["VET1:"])
            self.assertIn("VET2: listed but not published", output.getvalue())
            self.assertEqual(json.loads((saved / "VET3.json").read_text(encoding="utf-8"))["group"], "2")

            files["VET3.pdf"] = b"broken"  # keeps the last good data
            before = (saved / "VET3.json").read_bytes()
            self.assertEqual(len(collect_league.collect("2627", Path(root))), 2)
            self.assertEqual((saved / "VET3.json").read_bytes(), before)

            files["VET1.pdf"] = files["VET3.pdf"] = good
            with redirect_stdout(StringIO()) as output:
                self.assertEqual(collect_league.collect("2627", Path(root)), [])
            self.assertEqual(output.getvalue().count("saved"), 1)  # VET3 did not change


if __name__ == "__main__":
    unittest.main()
