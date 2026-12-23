import gzip
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "collector"))

import collect_reports
from collect_reports import for_match, tally
from report import InvalidReport, _pair, _players, parse_report

PDF = gzip.decompress((HERE / "fixtures" / "report.pdf.gz").read_bytes())
MATCH = {"id": 2136, "round": 3, "home": "CTT ATENEU 1882", "away": "TITUS BADALONA", "score": [4, 3]}


class Report(unittest.TestCase):
    def test_reads_singles_and_doubles(self):
        report = parse_report(PDF)
        self.assertEqual((report["round"], report["home"], report["away"], report["score"]),
                         (3, "TITUS BADALONA", "CTT ATENEU 1882", [3, 4]))
        self.assertEqual(len(report["matches"]), 7)
        self.assertEqual(report["matches"][6], {
            "home": ["MIRANDA ANTOLÍN, JORDI", "NOLIS FAÑANÁS, PAU"],
            "away": ["SAIZ HERNANDEZ, DAVID", "DIAZ CARRILLO, JUAN"],
            "games": [[5, 11], [6, 11], [11, 7], [9, 11]]})

    def test_long_names_wrap(self):
        self.assertEqual(_players("LONG SURNAME\nSECOND, ANN\nOTHER, BOB"), ["LONG SURNAME SECOND, ANN", "OTHER, BOB"])

    def test_scores(self):
        self.assertEqual([_pair("8 - 11"), _pair("11 - -4"), _pair("")], [[8, 11], [11, 4], None])
        with self.assertRaises(InvalidReport):
            _pair("11")

    def test_home_team_goes_first(self):
        matches = for_match(parse_report(PDF), MATCH)
        self.assertEqual(tally(matches), [4, 3])
        self.assertEqual(matches[6]["home"], ["SAIZ HERNANDEZ, DAVID", "DIAZ CARRILLO, JUAN"])
        self.assertEqual(matches[6]["games"][0], [11, 5])

    def test_rejects_another_match(self):
        report = parse_report(PDF)
        for change in ({"round": 4}, {"score": [5, 1]}, {"home": "A", "away": "B"}):
            with self.assertRaises(InvalidReport):
                for_match(report, MATCH | change)


class Collect(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.requested = []

    def collect(self, groups, answer, **options):
        for name, matches in groups.items():
            path = self.root / "data" / "2627" / "league" / f"{name}.json"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps({"matches": matches}))

        def download(url):
            self.requested.append(url)
            return answer(url)
        with patch.object(collect_reports, "download", download), redirect_stdout(StringIO()):
            return collect_reports.collect("2627", self.root, pause=0, **options)

    def test_saves_each_report_once(self):
        groups = {"G": [MATCH, MATCH | {"id": 1, "score": None}, MATCH | {"id": 2, "away": "BYE"}]}
        for _ in range(2):
            self.assertEqual(self.collect(groups, lambda url: PDF), [])
        self.assertEqual(self.requested, ["https://control.fctt.cat/partido/7641/imprimir/acta"])
        saved = json.loads((self.root / "data" / "2627" / "reports" / "G.json").read_text())
        self.assertEqual(list(saved), ["2136"])

    def test_a_failing_group_does_not_block_the_others(self):
        broken = [MATCH | {"id": number} for number in range(10)]
        failing = self.collect({"A": broken, "B": [MATCH]}, lambda url: PDF if "/7641/" in url else b"")
        self.assertEqual(failing, ["A"])
        self.assertEqual(len(self.requested), 4)
        self.assertTrue((self.root / "data" / "2627" / "reports" / "B.json").exists())

    def test_stops_at_the_limit(self):
        self.collect({"G": [MATCH | {"id": number} for number in range(9)]}, lambda url: PDF, limit=2)
        self.assertEqual(len(self.requested), 2)


if __name__ == "__main__":
    unittest.main()
