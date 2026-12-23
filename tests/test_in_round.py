import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collector"))

from in_round import in_round


class InRound(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        folder = self.root / "data" / "2627" / "league"
        folder.mkdir(parents=True)
        (folder / "G1.json").write_text(json.dumps({"matches": [
            {"date": "2027-01-12", "home": "A", "away": "B"}, {"date": "2027-01-20", "home": "A", "away": "BYE"}]}))

    def test_from_the_match_day_until_four_days_later(self):
        days = [day for day in range(1, 32) if in_round("2627", date(2027, 1, day), self.root)]
        self.assertEqual(days, [12, 13, 14, 15, 16])

    def test_a_season_without_calendars_yet(self):
        self.assertFalse(in_round("2728", date(2027, 9, 1), self.root))


if __name__ == "__main__":
    unittest.main()
