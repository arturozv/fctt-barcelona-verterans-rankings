import gzip
import io
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from datetime import datetime
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError, URLError

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "collector"))

import collect
from parse import InvalidRanking, _validate, parse


def fixture(name):
    return gzip.decompress((HERE / "fixtures" / name).read_bytes())


class ParseRealPdfs(unittest.TestCase):
    def test_current_season(self):
        updated_at, rows = parse(fixture("2627.pdf.gz"))
        self.assertEqual(updated_at, datetime(2026, 12, 21, 12, 19, 42))
        self.assertEqual(len(rows), 878)
        self.assertEqual(len({r["licence"] for r in rows}), 783)

        # One player, two teams: the name is only printed on the first row.
        two_teams = [r for r in rows if r["licence"] == "2290"]
        self.assertEqual([r["division"] for r in two_teams], ["Veterans 1a", 'Veterans 2a "A"'])
        self.assertEqual({r["name"] for r in two_teams}, {"MOSCOSO Renato Victor"})

        # The club name overlaps the division on the page.
        overlap = next(r for r in rows if r["licence"] == "5638")
        self.assertEqual(overlap["club"], "CTT LA CASA agency Castelldefels")
        self.assertEqual(overlap["division"], 'Veterans 2a "A"')

    def test_previous_season(self):
        _, rows = parse(fixture("2526.pdf.gz"))
        self.assertEqual(len(rows), 1109)
        # The club name runs straight into the division.
        self.assertTrue(any(r["club"] == "AGRUPACIÓ CONGRÉS13è2aA"
                            and r["division"] == 'Veterans 2a "B"' for r in rows))


def raw_row(**changes):
    row = dict(position="1", licence="10", name="A", club="C", division="Veterans 1a",
               played="3", won="2", lost="1", games_won="7", games_lost="4",
               points="110", initial_points="100", difference="10")
    return {k: v for k, v in {**row, **changes}.items() if v is not None}


class Validation(unittest.TestCase):
    def test_accepts_a_good_row(self):
        self.assertEqual(_validate([raw_row()])[0]["points"], 110)

    def test_rejects_bad_data(self):
        cases = {
            "empty": [],
            "matches": [raw_row(won="3")],
            "points": [raw_row(difference="11")],
            "missing value": [raw_row(points=None)],
            "missing name": [raw_row(name=None)],
            "lost row": [raw_row(), raw_row(licence="11", position="3")],
            "conflicting rows": [raw_row(), raw_row(points="120", difference="20")],
        }
        for label, rows in cases.items():
            with self.subTest(label), self.assertRaises(InvalidRanking):
                _validate(rows)


class Download(unittest.TestCase):
    def attempts(self, *answers, retry=True):
        """Return what a download gives, or its error's type, and how many attempts it took."""
        with patch("urllib.request.urlopen", side_effect=answers) as urlopen, patch("time.sleep"), \
                redirect_stdout(io.StringIO()):
            try:
                result = collect.download("https://example.com", retry=retry)
            except OSError as error:
                result = type(error)
            return result, urlopen.call_count

    def test_tries_again_once_if_the_site_does_not_answer(self):
        silence = URLError("timed out")
        not_found = HTTPError("", 404, "Not Found", {}, None)
        self.assertEqual(self.attempts(silence, io.BytesIO(b"pdf")), (b"pdf", 2))
        self.assertEqual(self.attempts(TimeoutError(), io.BytesIO(b"pdf")), (b"pdf", 2))
        self.assertEqual(self.attempts(silence, silence), (URLError, 2))
        self.assertEqual(self.attempts(not_found), (HTTPError, 1))
        self.assertEqual(self.attempts(silence, retry=False), (URLError, 1))


class Save(unittest.TestCase):
    def save(self, day, points):
        rows = [dict(zip(collect.FIELDS, [1, "10", "A", "C", "Veterans 1a", 3, 2, 1, 7, 4, points, 100]))]
        with patch.object(collect, "parse", return_value=(datetime(2026, 12, day), rows)):
            return collect.save(b"pdf", "2627", self.root)

    def test_only_saves_changed_data(self):
        with tempfile.TemporaryDirectory() as folder:
            self.root = Path(folder)
            self.assertEqual(self.save(1, 110).name, "2026-12-01T000000.csv.gz")
            self.assertIsNone(self.save(2, 110))  # new date, same data
            self.assertIsNotNone(self.save(3, 120))
            with self.assertRaises(SystemExit):  # older PDF with different data
                self.save(2, 130)
            self.assertEqual(len(list(self.root.glob("data/2627/*"))), 2)
            self.assertEqual(len(list(self.root.glob("out/*"))), 2)


if __name__ == "__main__":
    unittest.main()
