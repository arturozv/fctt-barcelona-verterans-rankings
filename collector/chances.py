"""Work out what each team of a group can still reach: the top of the table, or avoiding relegation.

Chances are how teams with the same points after the same number of matches finished in earlier seasons.
data/outcomes.json has those totals, without any team: {phase: {matches played: {points: [teams per outcome]}}}.
They come from the 2022/23 to 2025/26 seasons of every division but the lowest, whose format is different.
"""
import json
from itertools import combinations
from pathlib import Path

OUTCOMES = json.loads((Path(__file__).resolve().parent.parent / "data" / "outcomes.json").read_text(encoding="utf-8"))
MATCHES = {"phase1": 14, "relegation": 22, "promotion": 22}  # the second phase carries on from the first
# How many teams reach the first outcome: the top 4, staying up, or direct promotion.
PLACES = {"phase1": 4, "relegation": 4, "promotion": 2}


def kind_of(group):
    if group["phase"] == 1:
        return "phase1"
    return {"Descens": "relegation", "Ascens": "promotion"}.get(group["group"])


def _all_won(needs, matches):
    """Say whether every team can win the matches it needs. `needs` is {team: matches}."""
    winners = {}  # match index: team

    def assign(team, seen):
        for index, match in enumerate(matches):
            if team in match and index not in seen:
                seen.add(index)
                if index not in winners or assign(winners[index], seen):
                    winners[index] = team
                    return True
        return False

    return all(assign(team, set()) for team, need in needs.items() for _ in range(need))


def guaranteed(team, points, matches, places):
    """Return the lowest final points that ensure a place whatever the other results, or None if none do.

    Ties count as lost, because they depend on the results between the tied teams.
    """
    left = sum(team in match for match in matches)
    others = [other for other in points if other != team]
    for wins in range(left + 1):
        final = points[team] + 2 * wins
        if not any(_all_won({team: wins, **{o: max(0, (final - points[o] + 1) // 2) for o in rivals}}, matches)
                   for rivals in combinations(others, places)):
            return final
    return None


def is_possible(team, points, matches, places):
    """Say whether a team can still get a place, winning everything and any tie."""
    final = points[team] + 2 * sum(team in match for match in matches)
    others = [other for other in points if other != team]
    rest = [match for match in matches if team not in match]
    for ahead in combinations(others, places - 1):
        room = {o: (final - points[o]) // 2 for o in others if o not in ahead}
        # Someone must win each match: one of the teams ahead, or another with room for it.
        tight = [match for match in rest if not set(match) & set(ahead)]
        if min(room.values()) >= 0 and _fits(tight, room):
            return True
    return False


def _fits(matches, room):
    """Say whether every match can have a winner without any team winning more than its room."""
    won = {team: [] for team in room}

    def assign(index, seen):
        for team in matches[index]:
            if team not in seen:
                seen.add(team)
                if len(won[team]) < room[team]:
                    won[team].append(index)
                    return True
                for other in won[team]:
                    if assign(other, seen):
                        won[team][won[team].index(other)] = index
                        return True
        return False

    return all(assign(index, set()) for index in range(len(matches)))


def chances(group):
    """Return the chances of every team of an unfinished group, or None if they don't apply to it."""
    kind = kind_of(group)
    teams = [team for team in group["teams"] if not team["name"].endswith("(retirat)")]
    names = {team["name"] for team in teams}
    matches = [(m["home"], m["away"]) for m in group["matches"] if not m["score"] and {m["home"], m["away"]} <= names]
    if not kind or not matches:
        return None
    points = {team["name"]: team["points"] for team in teams}
    places = PLACES[kind]
    # Earlier seasons only compare when every team plays the usual number of matches.
    usual = all(t["played"] + sum(t["name"] in m for m in matches) == MATCHES[kind] for t in teams)
    result = {"kind": kind, "teams": {}}
    if usual:
        result["final"] = [[int(p), counts] for p, counts in OUTCOMES[kind][str(MATCHES[kind])].items()]
    for team in teams:
        name = team["name"]
        entry = result["teams"][name] = {"left": sum(name in match for match in matches)}
        if is_possible(name, points, matches, places):
            entry["guaranteed"] = guaranteed(name, points, matches, places)
        else:
            entry["out"] = True
        if usual and (now := OUTCOMES[kind].get(str(team["played"]), {}).get(str(team["points"]))):
            entry["now"] = now
    return result
