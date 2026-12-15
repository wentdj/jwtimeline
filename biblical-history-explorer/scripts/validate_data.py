#!/usr/bin/env python3
"""Validate v1 records and audit the unmodified starter dataset."""
from __future__ import annotations
import argparse
import calendar
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "data/schema/v1.0.0/record.schema.json"
ENTITY_DIRS = {"people": "person", "relationships": "relationship", "events": "event", "books": "book", "places": "place", "periods": "period", "polities": "polity", "prophecies": "prophecy", "sources": "source", "sequences": "sequence", "artwork": "artwork"}

def load_json(path: Path, issues: list[tuple[str, str]]) -> object | None:
    try:
        return json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        issues.append(("ERROR", f"{path.relative_to(ROOT)}: invalid/unreadable JSON: {exc}"))
        return None

def year_index(year: int) -> int:
    return year if year > 0 else year + 1

def iter_id_refs(value: object, path: str = ""):
    """Yield JSON fields using the documented *Id / *Ids reference convention."""
    if isinstance(value, dict):
        for key, child in value.items():
            child_path = f"{path}/{key}"
            if key.lower() != "id" and (key.lower().endswith("id") or key.lower().endswith("ids")):
                values = child if isinstance(child, list) else [child]
                for item in values:
                    if isinstance(item, str):
                        yield key, item, child_path
            yield from iter_id_refs(child, child_path)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from iter_id_refs(child, f"{path}/{index}")

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=ROOT / "data", help="data directory (default: repository data/)")
    args = parser.parse_args()
    data_root = args.data.resolve()
    issues: list[tuple[str, str]] = []
    files = sorted(p for p in data_root.rglob("*.json") if "schema" not in p.relative_to(data_root).parts)
    if not files:
        issues.append(("ERROR", f"No JSON files found under {data_root}"))
    try:
        import jsonschema
        schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        jsonschema.Draft202012Validator.check_schema(schema)
        validator = jsonschema.Draft202012Validator(schema, format_checker=jsonschema.FormatChecker())
    except ImportError:
        print("ERROR: Python package 'jsonschema' is required (install jsonschema>=4.18).", file=sys.stderr)
        return 2

    records: list[tuple[Path, dict]] = []
    legacy_counts: Counter[str] = Counter()
    v1_counts: Counter[str] = Counter()
    for path in files:
        value = load_json(path, issues)
        if value is None:
            continue
        expected_kind = next((kind for directory, kind in ENTITY_DIRS.items() if directory in path.relative_to(data_root).parts), None)
        if isinstance(value, list):
            for index, item in enumerate(value):
                loc = f"{path.relative_to(ROOT)}[{index}]"
                if not isinstance(item, dict):
                    issues.append(("ERROR", f"{loc}: record must be an object")); continue
                if item.get("schemaVersion") == "1.0.0":
                    errors = sorted(validator.iter_errors(item), key=lambda e: list(map(str, e.absolute_path)))
                    if errors:
                        for error in errors:
                            pointer = "/" + "/".join(str(p) for p in error.absolute_path)
                            issues.append(("ERROR", f"{loc}{pointer}: {error.message}"))
                    else:
                        records.append((path, item))
                        v1_counts[item.get("kind", "unclassified")] += 1
                    continue
                legacy_counts[expected_kind or "unclassified"] += 1
                if not item.get("schemaVersion"):
                    issues.append(("MIGRATION", f"{loc}: legacy record lacks schemaVersion, kind envelope and claim-level evidence"))
                    if item.get("researchStatus") not in {"draft", "reviewed", "approved"}:
                        issues.append(("MIGRATION", f"{loc}: missing/invalid researchStatus"))
                    if expected_kind == "relationship" and "evidenceType" not in item:
                        issues.append(("MIGRATION", f"{loc}: relationship has no evidenceType; evidence must be assigned to each claim"))
                    if expected_kind == "relationship" and "researchStatus" not in item:
                        issues.append(("MIGRATION", f"{loc}: relationship has no researchStatus"))
                    if expected_kind == "source" and "publicationDate" not in item:
                        issues.append(("MIGRATION", f"{loc}: source lacks publicationDate field (add null if unavailable)"))
                    for date_field in ("birth", "death", "date"):
                        old_date = item.get(date_field)
                        if isinstance(old_date, dict):
                            precision = old_date.get("precision")
                            if precision not in {"year", "approximate", "range", "unknown", "relative"}:
                                issues.append(("MIGRATION", f"{loc}: {date_field} has unsupported/missing precision {precision!r}"))
                            if precision in {"unknown", "relative"} and "year" in old_date and old_date["year"] is not None:
                                issues.append(("MIGRATION", f"{loc}: {date_field} mixes a {precision} precision with a calendar year"))
                    if expected_kind == "person" and "lifeStart" not in item:
                        issues.append(("MIGRATION", f"{loc}: person has no explicit life-start kind (birth, creation or other)"))
                    if expected_kind == "event" and "relativeOrder" in item:
                        issues.append(("MIGRATION", f"{loc}: relativeOrder has no sequence ID or sourced ordering edge"))
                records.append((path, item))
        elif isinstance(value, dict):
            errors = sorted(validator.iter_errors(value), key=lambda e: list(map(str, e.absolute_path)))
            if errors:
                for error in errors:
                    pointer = "/" + "/".join(str(p) for p in error.absolute_path)
                    issues.append(("ERROR", f"{path.relative_to(ROOT)}{pointer}: {error.message}"))
            else:
                records.append((path, value))
        else:
            issues.append(("ERROR", f"{path.relative_to(ROOT)}: top-level JSON must be a record object or legacy record array"))

    id_locations: dict[str, list[str]] = {}
    kind_by_id: dict[str, str] = {}
    records_by_id: dict[str, dict] = {}
    claim_ids: dict[str, str] = {}
    for path, record in records:
        rid = record.get("id")
        if isinstance(rid, str):
            id_locations.setdefault(rid, []).append(str(path.relative_to(ROOT)))
            if record.get("schemaVersion"):
                kind_by_id[rid] = record.get("kind", "")
                records_by_id[rid] = record
        for claim in record.get("claims", []) if isinstance(record.get("claims", []), list) else []:
            cid = claim.get("id") if isinstance(claim, dict) else None
            if isinstance(cid, str):
                if cid in claim_ids or cid in id_locations:
                    issues.append(("ERROR", f"duplicate claim ID {cid!r}"))
                claim_ids[cid] = str(path.relative_to(ROOT))
    for rid, paths in id_locations.items():
        if len(paths) > 1:
            issues.append(("ERROR", f"duplicate global ID {rid!r}: {', '.join(paths)}"))
    for cid, loc in claim_ids.items():
        if cid in id_locations:
            issues.append(("ERROR", f"claim ID {cid!r} in {loc} duplicates a record ID"))

    all_ids = set(id_locations)
    all_claim_ids = set(claim_ids)
    for path, record in records:
        loc = str(path.relative_to(ROOT))
        if not record.get("schemaVersion"):
            # Audit all currently-understood legacy cross references without changing records.
            status = record.get("researchStatus")
            for sid in record.get("sourceIds", []):
                if sid not in all_ids:
                    issues.append(("ERROR", f"{loc}: unresolved source ID {sid!r}"))
            for pid in record.get("people", []):
                if pid not in all_ids:
                    issues.append(("ERROR", f"{loc}: unresolved person ID {pid!r}"))
            for field in ("birth", "death", "date"):
                date = record.get(field)
                if isinstance(date, dict):
                    year = date.get("year")
                    if year == 0:
                        issues.append(("ERROR", f"{loc}: {field} uses forbidden year zero"))
            for endpoint in (record.get("person1"), record.get("person2")):
                if endpoint is not None and endpoint not in all_ids:
                    issues.append(("ERROR", f"{loc}: unresolved relationship endpoint {endpoint!r}"))
            continue
        for claim in record.get("claims", []):
            if claim.get("subject") not in all_ids:
                issues.append(("ERROR", f"{loc}: claim {claim.get('id')!r} has unresolved subject {claim.get('subject')!r}"))
            for citation in claim.get("sources", []):
                sid = citation.get("sourceId")
                if sid not in all_ids:
                    issues.append(("ERROR", f"{loc}: claim {claim.get('id')!r} has unresolved source {sid!r}"))
                elif kind_by_id.get(sid) != "source":
                    issues.append(("ERROR", f"{loc}: cited ID {sid!r} is not kind=source"))
                locator = citation.get("locator", {})
                if locator.get("type") == "scripture" and locator.get("verseEnd", locator.get("verseStart", 0)) < locator.get("verseStart", 0):
                    issues.append(("ERROR", f"{loc}: citation verseEnd precedes verseStart"))
            if claim.get("researchStatus") == "approved" and "approval" not in claim:
                issues.append(("ERROR", f"{loc}: approved claim {claim.get('id')!r} lacks approval reviewer/date metadata"))
            if claim.get("valueType") == "date":
                date = claim.get("value", {})
                if date.get("kind") == "relative" and kind_by_id.get(date.get("sequenceId")) != "sequence":
                    issues.append(("ERROR", f"{loc}: claim {claim.get('id')!r} relative date must reference a sequence record"))
                def points_for(value: dict) -> list[dict]:
                    if value.get("kind") in {"exact", "approximate"}:
                        return [value]
                    if value.get("kind") == "range":
                        start, end = value.get("start", {}), value.get("end", {})
                        if year_index(start.get("year", 1)) > year_index(end.get("year", -1)):
                            issues.append(("ERROR", f"{loc}: claim {claim.get('id')!r} date range starts after it ends"))
                        return [start, end]
                    if value.get("kind") == "regnal":
                        result = points_for(value.get("calculatedCalendarDate", {}))
                        uncertainty_range = value.get("uncertainty", {}).get("range")
                        if uncertainty_range:
                            result.extend(points_for(uncertainty_range))
                        return result
                    return []
                points = points_for(date)
                for point in points:
                    year = point.get("year")
                    month = point.get("month")
                    day = point.get("day")
                    if year == 0:
                        issues.append(("ERROR", f"{loc}: claim {claim.get('id')!r} uses forbidden year zero"))
                    if month and day and month <= 12 and day <= 31 and day > calendar.monthrange(year if year != 0 else 1, month)[1]:
                        issues.append(("ERROR", f"{loc}: claim {claim.get('id')!r} has invalid day/month"))
        if record.get("researchStatus") == "approved" and "approval" not in record:
            issues.append(("ERROR", f"{loc}: approved record lacks approval reviewer/date metadata"))
        d = record.get("data", {})
        for ref_key, ref_id, ref_path in iter_id_refs(record):
            if ref_key.lower() in {"claimid", "claimids"}:
                if ref_id not in all_claim_ids:
                    issues.append(("ERROR", f"{loc}{ref_path}: unresolved claim ID {ref_id!r}"))
            elif ref_id not in all_ids:
                issues.append(("ERROR", f"{loc}{ref_path}: unresolved record ID {ref_id!r}"))
            elif ref_key.lower() == "sourceid" and kind_by_id.get(ref_id) != "source":
                issues.append(("ERROR", f"{loc}{ref_path}: referenced ID {ref_id!r} is not a source"))
        for claim in record.get("claims", []):
            if claim.get("valueType") == "date" and claim.get("value", {}).get("kind") == "regnal":
                regnal = claim["value"]
                for monarch_id in [regnal.get("kingId"), *[s.get("otherKingId") for s in regnal.get("synchronisms", [])]]:
                    target = records_by_id.get(monarch_id, {})
                    if target.get("kind") not in {"person", "ruler"}:
                        issues.append(("ERROR", f"{loc}: regnal chronology reference {monarch_id!r} must identify a person or ruler"))
        if record.get("kind") == "person":
            start = d.get("lifeStart", {})
            if start.get("eventId") and start["eventId"] not in all_ids:
                issues.append(("ERROR", f"{loc}: unresolved life-start event {start['eventId']!r}"))
        if record.get("kind") == "relationship":
            for endpoint in d.get("endpoints", []):
                if "entityId" in endpoint and endpoint["entityId"] not in all_ids:
                    issues.append(("ERROR", f"{loc}: unresolved relationship endpoint {endpoint['entityId']!r}"))
                elif "entityId" in endpoint and kind_by_id.get(endpoint["entityId"]) != "person":
                    issues.append(("ERROR", f"{loc}: relationship endpoint {endpoint['entityId']!r} must reference a person"))
        for key, val in d.items():
            if isinstance(val, dict) and val.get("kind") == "range":
                if year_index(val["startYear"]) > year_index(val["endYear"]):
                    issues.append(("ERROR", f"{loc}: {key} date range starts after it ends"))
            if isinstance(val, dict) and val.get("kind") == "relative" and val.get("sequenceId") not in all_ids:
                issues.append(("ERROR", f"{loc}: {key} references unresolved sequence {val.get('sequenceId')!r}"))
            if isinstance(val, dict) and val.get("kind") == "relative" and kind_by_id.get(val.get("sequenceId")) != "sequence":
                issues.append(("ERROR", f"{loc}: {key} relative chronology reference must identify a sequence record"))
        if record.get("kind") == "sequence":
            graph: dict[str, list[str]] = {}
            for edge in d.get("edges", []):
                before, after = edge.get("beforeId"), edge.get("afterId")
                if before == after:
                    issues.append(("ERROR", f"{loc}: sequence edge orders an item before itself ({before!r})"))
                graph.setdefault(before, []).append(after)
                for endpoint_key in ("beforeId", "afterId"):
                    if edge.get(endpoint_key) not in all_ids:
                        issues.append(("ERROR", f"{loc}: sequence edge has unresolved {endpoint_key} {edge.get(endpoint_key)!r}"))
                if edge.get("claimId") not in {claim.get("id") for claim in record.get("claims", [])}:
                    issues.append(("ERROR", f"{loc}: sequence edge lacks an in-record supporting claim {edge.get('claimId')!r}"))
            if d.get("supersedesSequenceId") and d["supersedesSequenceId"] not in all_ids:
                issues.append(("ERROR", f"{loc}: superseded sequence ID {d['supersedesSequenceId']!r} does not resolve"))
            visiting: set[str] = set()
            visited: set[str] = set()
            def has_cycle(node: str) -> bool:
                if node in visiting:
                    return True
                if node in visited:
                    return False
                visiting.add(node)
                if any(has_cycle(next_node) for next_node in graph.get(node, [])):
                    return True
                visiting.remove(node)
                visited.add(node)
                return False
            if any(has_cycle(node) for node in graph if node not in visited):
                issues.append(("ERROR", f"{loc}: sequence order contains a cycle"))
        if record.get("kind") == "prophecy":
            for cid in d.get("explanationClaimIds", []):
                if cid not in claim_ids:
                    issues.append(("ERROR", f"{loc}: unresolved prophecy explanation claim {cid!r}"))

    # Kinship consistency findings are deliberately advisory. Only unresolved IDs above are fatal.
    parent_graph: dict[str, set[str]] = {}
    sibling_assertions: dict[frozenset[str], set[str]] = {}
    role_assertions: dict[tuple[str, str], set[str]] = {}
    for path, record in records:
        if record.get("schemaVersion") != "1.0.0" or record.get("kind") != "relationship":
            continue
        data = record.get("data", {})
        ends = [e.get("entityId") for e in data.get("endpoints", []) if isinstance(e, dict) and e.get("entityId") in all_ids]
        if len(ends) != 2:
            continue
        a, b = ends
        rel_type = data.get("type")
        loc = str(path.relative_to(ROOT))
        if a == b:
            issues.append(("WARNING", f"{loc}: relationship {record.get('id')!r} has the same identified person at both endpoints"))
        if rel_type in {"full-brother", "full-sister", "half-brother", "half-sister"}:
            sibling_assertions.setdefault(frozenset(ends), set()).add(rel_type)
        if rel_type in {"biological-father", "biological-mother", "biological-son", "biological-daughter"}:
            role_assertions.setdefault((a, b), set()).add(rel_type)
        if rel_type in {"biological-father", "biological-mother", "adoptive-parent", "grandfather", "grandmother"}:
            parent_graph.setdefault(a, set()).add(b)
        elif rel_type in {"biological-son", "biological-daughter", "adopted-child", "grandson", "granddaughter"}:
            parent_graph.setdefault(b, set()).add(a)
    for pair, types in sibling_assertions.items():
        if any(t.startswith("full-") for t in types) and any(t.startswith("half-") for t in types):
            issues.append(("WARNING", f"family relationship pair {sorted(pair)} is labeled both full and half siblings; review evidence"))
    for pair, types in role_assertions.items():
        if {"biological-father", "biological-mother"}.issubset(types) or {"biological-son", "biological-daughter"}.issubset(types):
            issues.append(("WARNING", f"family relationship endpoints {pair} have conflicting biological sex-role labels; review evidence"))
    family_visiting: set[str] = set()
    family_visited: set[str] = set()
    def family_cycle(person_id: str) -> bool:
        if person_id in family_visiting:
            return True
        if person_id in family_visited:
            return False
        family_visiting.add(person_id)
        if any(family_cycle(child_id) for child_id in parent_graph.get(person_id, set())):
            return True
        family_visiting.remove(person_id)
        family_visited.add(person_id)
        return False
    if any(family_cycle(person_id) for person_id in parent_graph if person_id not in family_visited):
        issues.append(("WARNING", "parent/ancestor relationships contain a cycle; review source claims and endpoint directions"))

    errors = sum(level == "ERROR" for level, _ in issues)
    migrations = sum(level == "MIGRATION" for level, _ in issues)
    warnings = sum(level == "WARNING" for level, _ in issues)
    print(f"Scanned {len(files)} JSON files; {sum(v1_counts.values())} v1 records by kind: {dict(v1_counts)}; {sum(legacy_counts.values())} legacy records by kind: {dict(legacy_counts)}")
    print(f"Found {errors} error(s), {warnings} family/review warning(s), {migrations} migration finding(s).")
    for level, message in issues:
        print(f"{level}: {message}")
    return 1 if errors else 0

if __name__ == "__main__":
    raise SystemExit(main())
