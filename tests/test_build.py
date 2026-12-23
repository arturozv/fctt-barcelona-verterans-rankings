import gzip
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "collector"))

from build import CLUB_SUFFIX, build, find_player
from chances import OUTCOMES
from collect import to_csv
from parse import FIELDS


def row(position, licence, points, played=2, won=1, division="Veterans 1a", club="CLUB"):
    return dict(zip(FIELDS, [position, licence, f"P{licence}", club, division,
                             played, won, played - won, 5, 4, points, 100]))


class Build(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        (self.root / "site").mkdir()

    def snapshot(self, season, timestamp, *rows):
        path = self.root / "data" / season / f"{timestamp}.csv.gz"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(gzip.compress(to_csv(rows)))

    def season(self, name):
        build(self.root / "dist", self.root)
        data = json.loads((self.root / "dist" / "data" / f"{name}.json").read_text())
        return data, {p["id"]: p for p in data["players"]}

    def test_compares_with_last_snapshot_of_an_earlier_week(self):
        self.snapshot("2627", "2026-11-30T100000", row(1, "10", 100), row(2, "20", 90))
        self.snapshot("2627", "2026-12-09T100000", row(1, "20", 120), row(2, "10", 110))
        # Same week (Monday and Wednesday): Monday is not the baseline.
        self.snapshot("2627", "2026-12-14T100000", row(1, "20", 125), row(2, "10", 110))
        self.snapshot("2627", "2026-12-16T100000",
                      row(1, "10", 150, 3, 2), row(1, "10", 150, 1, 1, "Veterans 2a"),
                      row(2, "20", 130), row(3, "30", 80))
        data, players = self.season("2627")
        self.assertEqual(data["comparedWith"], "2026-12-09T10:00:00")
        self.assertEqual(players["10"]["week"], {"points": 40, "position": 1, "played": 2, "won": 2})
        self.assertEqual(players["20"]["week"]["position"], -1)
        self.assertEqual(len(players["10"]["teams"]), 2)
        self.assertNotIn("week", players["30"])  # new player

    def test_compares_across_new_year(self):
        self.snapshot("2627", "2026-12-28T100000", row(1, "10", 100))
        self.snapshot("2627", "2027-01-04T100000", row(1, "10", 105))
        self.assertEqual(self.season("2627")[1]["10"]["week"]["points"], 5)

    def test_seasons_are_not_connected(self):
        self.snapshot("2526", "2026-06-08T100000", row(1, "10", 100))
        self.snapshot("2627", "2026-12-14T100000", row(1, "10", 300))
        data, players = self.season("2627")
        self.assertIsNone(data["comparedWith"])
        self.assertNotIn("week", players["10"])
        seasons = json.loads((self.root / "dist" / "data" / "seasons.json").read_text())
        self.assertEqual(seasons, ["2627", "2526"])

    def test_pages_ask_for_the_current_version_of_each_file(self):
        self.snapshot("2627", "2026-12-14T100000", row(1, "10", 200))
        (self.root / "site" / "index.html").write_text('<script src="app.js"></script><a href="league.html">')
        pages = []
        for script in ("one", "two"):
            (self.root / "site" / "app.js").write_text(script)
            build(self.root / "dist", self.root)
            pages.append((self.root / "dist" / "index.html").read_text())
        self.assertRegex(pages[0], r'^<script src="app\.js\?v=[0-9a-f]{8}"></script><a href="league\.html">$')
        self.assertNotEqual(pages[0], pages[1])

    def test_history_is_per_season(self):
        self.snapshot("2526", "2026-06-08T100000", row(1, "10", 500))
        self.snapshot("2627", "2026-12-07T100000", row(1, "10", 100))
        self.snapshot("2627", "2026-12-14T100000",
                      row(1, "20", 130), row(2, "10", 120, 3, 2), row(2, "10", 120, 1, 1, "Veterans 2a"))
        build(self.root / "dist", self.root)
        history = json.loads((self.root / "dist" / "data" / "2627-history.json").read_text())
        self.assertEqual(history, {
            "dates": ["2026-12-07T10:00:00", "2026-12-14T10:00:00"],
            "players": {"10": [[100, 1, 2, 1], [120, 2, 4, 3]], "20": [None, [130, 1, 2, 1]]},
        })

    def test_league_is_per_season(self):
        for season, division in (("2526", "Veterans 1a"), ("2627", 'Veterans 4a "A"')):
            self.snapshot(season, f"20{season[:2]}-12-14T100000", row(1, "10", 100))
            folder = self.root / "data" / season / "league"
            folder.mkdir()
            for name, venues in (("A", {"X": f"Hall {season}"}), ("B", {})):
                (folder / f"{name}.json").write_text(json.dumps({"division": division, "matches": [], "venues": venues}))
        build(self.root / "dist", self.root)
        league = json.loads((self.root / "dist" / "data" / "2627-league.json").read_text())
        self.assertEqual(league, {
            "season": "2627",
            "groups": [{"id": "A", "division": '4a "A"', "matches": []}, {"id": "B", "division": '4a "A"', "matches": []}],
            "venues": {"X": "Hall 2627"},
            "outcomes": OUTCOMES,
        })

    def test_matches_link_players_by_licence(self):
        self.snapshot("2627", "2026-12-14T100000", row(1, "10", 100, club="X"), row(2, "20", 90, club="Y"))
        for folder, content in {
            "league": {"division": "Veterans 1a", "venues": {}, "matches": [
                {"id": 1, "home": "X", "away": "Y"}, {"id": 2, "home": "Y", "away": "X"}]},
            "reports": {"1": [{"home": ["P SURNAME, TEN"], "away": ["OTHER, ANN"], "games": [[11, 5]]},
                              {"home": ["NICK, NAME"], "away": ["GONE, BOB"], "games": [[11, 9]]}]},
        }.items():
            (self.root / "data" / "2627" / folder).mkdir()
            (self.root / "data" / "2627" / folder / "G.json").write_text(json.dumps(content))
        # Official licences go first, but only for ranked players.
        (self.root / "data" / "2627" / "licences.json").write_text(json.dumps({"NICK, NAME": "10", "GONE, BOB": "99"}))
        with patch("build.find_player", lambda name, team: team[0]["id"] if "TEN" in name else None):
            build(self.root / "dist", self.root)
        matches = json.loads((self.root / "dist" / "data" / "2627-matches.json").read_text())
        self.assertEqual(matches, {"1": [[["10"], ["OTHER, ANN"], [[11, 5]]], [["10"], ["GONE, BOB"], [[11, 9]]]]})

    def test_finds_players_by_name(self):
        team = [{"id": str(i), "name": name} for i, name in enumerate([
            "GARCIA Luis", "GARCIA Jose Manuel", "VINUESA G. Victor", "OSUNA Fco. Jose", "EBRI Marc",
            "DE AMORES Rafael", "JI Michael Xiao", "MARTI Joan", "MARTI Jordi", "VERA Edgardo Oliver"])]
        for name, found in {
            "GARCÍA LOPEZ, LUIS": "0", "GARCIA SOLER, JOSE MANUEL": "1", "VINUESA GOMEZ, VICTOR": "2",
            "OSUNA CRUZ, FRANCISCO JOSE": "3", "EBRI VIDAL, MANEL": None, "DE AMORES FIGUERES, RAFAEL": "5",
            "JI, MICHAEL XIAO ZHUANG": "6", "MARTÍ PUIG, JORDI": "8", "VERA RODRÍGUEZ, EDGARDO": None,
            "MARTI PUIG, JAUME": None,  # two candidates
            "LOPEZ GARCIA, LUIS": None,  # the first surname is another
        }.items():
            self.assertEqual(find_player(name, team), found, name)

    def test_club_suffix(self):
        for printed, club in {
            "TITUS BADALONA1r2aA": "TITUS BADALONA",
            "CTT ATENEU 188213è4aA": "CTT ATENEU 1882",
            "EL CENTRE13è1a": "EL CENTRE",
            "CTT ATENEU 1882": "CTT ATENEU 1882",
            "CTT DELS HORTS 2000 'A'": "CTT DELS HORTS 2000 'A'",
            "MOLLET 2002 TT": "MOLLET 2002 TT",
        }.items():
            self.assertEqual(CLUB_SUFFIX.sub("", printed), club)


if __name__ == "__main__":
    unittest.main()
