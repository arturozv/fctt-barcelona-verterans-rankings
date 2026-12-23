import sys
import time
import unittest
from itertools import combinations, permutations, product
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collector"))

from chances import OUTCOMES, chances, guaranteed, is_possible


def group(points, played, matches, **fields):
    return {"phase": 1, "group": "1", **fields,
            "teams": [{"name": name, "points": p, "played": played} for name, p in points.items()],
            "matches": [{"home": h, "away": a, "score": None} for h, a in matches]}


class Chances(unittest.TestCase):
    def test_certainties_agree_with_every_possible_result(self):
        for matches in ([*combinations("ABCDE", 2)], [("A", "B"), ("A", "C"), ("D", "E"), ("D", "E"), ("B", "E")]):
            points = dict(zip("ABCDE", (10, 8, 6, 6, 2)))
            finals = []
            for winners in product(*matches):
                finals.append({team: p + 2 * winners.count(team) for team, p in points.items()})
            for places, team in product((2, 3), points):
                def above(final, tied):
                    return sum(p > final[team] or (tied and p == final[team]) for o, p in final.items() if o != team)
                reached = {final[team] for final in finals}
                missed = {final[team] for final in finals if above(final, True) >= places}
                sure = [p for p in reached if p > max(missed, default=-1)]
                self.assertEqual(guaranteed(team, points, matches, places), min(sure, default=None), (team, places))
                self.assertEqual(is_possible(team, points, matches, places), any(above(f, False) < places for f in finals))

    def test_a_whole_season_ahead_is_quick(self):
        names = "ABCDEFGH"
        start = time.monotonic()
        result = chances(group(dict.fromkeys(names, 0), 0, permutations(names, 2)))
        self.assertLess(time.monotonic() - start, 5)
        self.assertEqual(result["teams"]["A"]["left"], 14)
        self.assertNotIn("now", result["teams"]["A"])  # nobody has played yet

    def test_percentages_need_the_usual_number_of_matches(self):
        points = dict(zip("ABCDEFGH", (18, 16, 14, 12, 8, 4, 0, 0)))
        last = [(h, a) for h, a in ("AB", "CD", "EF", "GH")]
        self.assertEqual(chances(group(points, 13, last))["teams"]["E"]["now"], OUTCOMES["phase1"]["13"]["8"])
        self.assertNotIn("final", chances(group(points, 11, last)))
        self.assertIsNone(chances(group(points, 14, [])))  # finished
        self.assertIsNone(chances(group(points, 21, last, phase=2, group="Títol")))
        for name, kind in (("Descens", "relegation"), ("Ascens", "promotion")):
            self.assertEqual(chances(group(points, 21, last, phase=2, group=name))["kind"], kind)

    def test_totals_count_the_same_teams_after_every_match(self):
        for kind, played in OUTCOMES.items():
            self.assertEqual(len({sum(map(sum, points.values())) for points in played.values()}), 1, kind)


if __name__ == "__main__":
    unittest.main()
