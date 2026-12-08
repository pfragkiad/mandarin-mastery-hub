"""Generate an offline, unapproved graphical relationship review queue.

Uses the application's existing exact-identity/direct-G exporter. Host descriptions,
text mentions and proposed historical identities remain separate evidence classes.
No runtime files, source trees, readings or geometry are written.
"""
import argparse
import hashlib
import json
import re
import subprocess
import tempfile
from collections import defaultdict
from pathlib import Path
from graphical_relationship_inventory import complete_review, complete_markdown, source_priority_rank, EVIDENCE, CONFLICT_REVIEWS

ROOT = Path(__file__).resolve().parents[1]
INPUT = "importer/data/components/"
REVIEW = INPUT + "graphical-relationships-review.json"
AUDIT = "reports/graphical-relationships-audit.json"
REPORT = "reports/graphical-relationships-audit.md"
REVIEWER_NOTES = INPUT + "graphical-relationships-reviewer-notes.json"
HAN = re.compile(r"[\u3400-\u9fff\U00020000-\U000323af]")
FORM = re.compile(r"[\u2e80-\u2fdf\u3400-\u9fff\U00020000-\U000323af]")


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def binding(path, raw=False):
    data = (ROOT / path).read_bytes() if raw else (ROOT / path).read_text(
        encoding="utf-8").replace("\r\n", "\n").encode("utf-8")
    return {"file": path, "sha256": sha(data),
            "checksumPolicy": "original-bytes" if raw else "LF-normalized-UTF8"}


def excluded(glyph):
    if len(glyph) != 1:
        return True
    cp = ord(glyph)
    return (0xE000 <= cp <= 0xF8FF or 0xF0000 <= cp <= 0xFFFFD
            or 0x100000 <= cp <= 0x10FFFD or 0x2FF0 <= cp <= 0x2FFF
            or cp in (0x31EF, 0x3F, 0xFF1F))


def proposals():
    """Read only the supplied tabular proposal; never execute or approve its claims."""
    text = (ROOT / (INPUT + "graphical-relationships-proposal.txt")).read_text(encoding="utf-8")
    category = None
    result = []
    for line in text.splitlines():
        if line.startswith("Category "):
            category = line
        cells = line.split("\t")
        if len(cells) == 6 and cells[1].startswith("U+"):
            glyph = cells[0]
            if len(glyph) != 1 or ord(glyph) != int(cells[1][2:], 16):
                raise ValueError(f"Proposal code point mismatch: {cells[:2]}")
            result.append({"id": f"Unicode:{ord(glyph):04X}", "token": glyph,
                           "category": category, "suppliedColumns": cells})
        elif len(cells) == 5 and re.fullmatch(r"#\d+", cells[0]):
            number = cells[0][1:]
            result.append({"id": f"BabelStone:{number}", "token": "{" + number + "}",
                           "category": category, "suppliedColumns": cells})
    if len(result) != 30 or len({r["id"] for r in result}) != 30:
        raise ValueError("Expected the supplied 23 Unicode and seven BabelStone proposals")
    return result


def target_references(text, roles):
    """Retain all exact form mentions, including parenthesized roots and symbols.

    These are proposal references, not an equivalence set. Reviewer role labels
    never grant identity, pronunciation or runtime approval.
    """
    references = {}
    for match in FORM.finditer(text):
        glyph = match[0]
        reference = references.setdefault(glyph, {
            "glyph": glyph, "codePoint": f"U+{ord(glyph):04X}",
            "role": roles.get(glyph, {}).get("role", "unclassified-supplied-reference"),
            "reviewerAssessment": roles.get(glyph, {}).get("assessment", "source-evidence-required"),
            "lexicalInheritanceAllowed": False, "sourceSpans": [],
        })
        reference["sourceSpans"].append({"start": match.start(), "end": match.end(), "text": glyph})
    return list(references.values())


def parent_review(glyph, note):
    """Attribute reviewer context groupings without verifying their historical roles."""
    assessment = "not-assessed-by-reviewer"
    if glyph in note.get("reviewerDisputedParents", []):
        assessment = "reviewer-disputes-shared-account"
    elif glyph in note.get("reviewerProposedParents", []):
        assessment = "reviewer-proposed-context-needs-source-review"
    return {"assessment": assessment, "historicalRoleVerified": False,
            "sourceEvidenceRequired": True, "attribution": REVIEWER_NOTES}


def build(snapshot, reference_snapshot=None):
    # A cached snapshot is accepted only while every recorded dependency is current.
    for path, digest in snapshot["inputs"].items():
        canonical = (ROOT / path).read_text(encoding="utf-8").replace("\r\n", "\n")
        if sha(canonical.encode("utf-8")) != digest:
            raise ValueError(f"Stale context snapshot: {path}")
    for parent in snapshot["babelstone"]:
        envelope = read(parent["sidecar"])
        canonical = json.dumps(envelope, ensure_ascii=False, separators=(",", ":"))
        if sha(canonical.encode("utf-8")) != parent["sidecarCanonicalSha256"]:
            raise ValueError(f"Stale sidecar snapshot: {parent['sidecar']}")
    definitions = read("src/data/babelstone-components.json")
    if definitions["sha256"] != snapshot["structuralSource"]["sha256"]:
        raise ValueError("BabelStone source checksum mismatch")
    reviewer_notes = read(REVIEWER_NOTES)
    if reviewer_notes["schemaVersion"] != 1 or reviewer_notes["approvalEffect"] != "none":
        raise ValueError("Reviewer notes must be an unapproved, schema-version-1 input")
    candidate_notes = reviewer_notes["contentPost"].get("candidates", {})
    rows = {}
    for section in ("characters", "components", "radicals", "strokes"):
        for row in read(f"public/data/{section}.json")[section]:
            rows[f"{section.title()}:{row[0]}"] = row
    records = {r["id"]: r for r in snapshot["records"]}
    known = {r["glyph"] for r in records.values()}
    known.update(form["glyph"] for form in snapshot["forms"])
    known.update(row[0] for key, row in rows.items() if key.startswith("Strokes:"))
    character_glyphs = {r["glyph"] for r in records.values() if r["kind"] == "Characters"}
    occurrences = defaultdict(list)
    structural_issues = []
    for parent in snapshot["babelstone"]:
        if parent["glyph"] not in character_glyphs:
            continue
        if parent["status"] != "current":
            structural_issues.append({"glyph": parent["glyph"], "status": parent["status"]})
            continue
        for alternative in parent["alternatives"]:
            if alternative["parseStatus"] != "parsed":
                structural_issues.append({"glyph": parent["glyph"], "status": "unsupported-direct-G",
                                          "expression": alternative["expression"]})
                continue
            for occurrence in alternative["occurrences"]:
                token = occurrence["token"]
                numbered = re.fullmatch(r"\{(\d+)\}", token)
                if numbered:
                    key = f"BabelStone:{numbered[1]}"
                    if numbered[1] not in definitions["components"]:
                        raise ValueError(f"Missing numbered definition: {token}")
                elif token not in known and not excluded(token):
                    key = f"Unicode:{ord(token):04X}"
                else:
                    continue
                occurrences[key].append({
                    "parentId": "Characters:" + parent["glyph"], "parentGlyph": parent["glyph"],
                    "sidecar": parent["sidecar"],
                    "sidecarCanonicalSha256": parent["sidecarCanonicalSha256"],
                    "treeChecksum": parent["currentTreeChecksum"],
                    "expression": alternative["expression"], "qualifiers": alternative["qualifiers"],
                    "token": token, "path": occurrence["path"],
                })
    # Compare independently with the indexes consumed by the graphical browser.
    indexes = {
        **{f"Unicode:{ord(g):04X}": set(p) for g, p in read(
            "public/data/character-enrichment/g-source-parents.json").items()
           if g not in known and not excluded(g) and p},
        **{f"BabelStone:{n}": set(p) for n, p in read(
            "public/data/character-enrichment/babelstone-parents.json").items()
           if p and n in definitions["components"]},
    }
    inventory = []
    for key in sorted(occurrences):
        parents = sorted({o["parentGlyph"] for o in occurrences[key]}, key=ord)
        inventory.append({"id": key, "token": occurrences[key][0]["token"],
                          "parentCount": len(parents), "parents": parents,
                          "occurrences": occurrences[key]})
    by_id = {i["id"]: i for i in inventory}
    index_differences = []
    for key in sorted(set(indexes) | set(by_id)):
        validated = set(by_id.get(key, {}).get("parents", []))
        indexed = indexes.get(key, set())
        if validated != indexed:
            index_differences.append({"id": key, "indexOnly": sorted(indexed - validated),
                                      "validatedOnly": sorted(validated - indexed)})

    etymology_index = read("public/data/etymology/index.json")
    shards = {}

    def excerpt(text, targets):
        start = min(text.index(g) for g in targets if g in text)
        return text[max(0, start - 45):start + 115]

    def evidence(parent, targets):
        target = etymology_index["records"].get("Characters:" + parent)
        if not target or target["status"] != "exact-headword":
            return []
        file = "public/data/etymology/" + target["file"]
        if file not in shards:
            raw = (ROOT / file).read_bytes()
            if sha(raw) != etymology_index["shards"][target["file"]]["sha256"]:
                raise ValueError(f"Stale etymology shard: {file}")
            shards[file] = json.loads(raw)
        entries = sorted(shards[file]["characters"][parent]["entries"],
                         key=lambda entry: source_priority_rank(entry.get("sourceId")))
        # A text mention is a screening lead, never an occurrence/role alignment.
        return [{"entryId": e["id"], "sourceId": e["sourceId"],
                 "sourcePriorityRank": source_priority_rank(e.get("sourceId")),
                 "file": file,
                 "shardSha256": etymology_index["shards"][target["file"]]["sha256"],
                 "headword": e["headword"], "sourceRecord": e["sourceRecord"],
                 "sourceUrl": e["sourceUrl"], "sourceTextSha256": sha(e["text"].encode("utf-8")),
                 "mentionedTargets": [g for g in targets if g in e["text"]],
                 "originalTextExcerpt": excerpt(e["text"], targets),
                 "evidenceClass": "original-source-text-mention-only",
                 "historicalRoleVerified": False}
                for e in entries if any(g in e["text"] for g in targets)]

    queue = []
    for proposal in proposals():
        key, token, columns = proposal["id"], proposal["token"], proposal["suppliedColumns"]
        numbered = key.startswith("BabelStone:")
        related = columns[3] if numbered else columns[4]
        reviewer_note = candidate_notes.get(key, {})
        references = target_references(related, reviewer_note.get("targetRoles", {}))
        targets = [reference["glyph"] for reference in references]
        item = by_id.get(key, {"parents": [], "parentCount": 0, "occurrences": []})
        issues = []
        if numbered:
            definition = definitions["components"][key.split(":")[1]]
            supplied = columns[1].strip("“”")
            if supplied != definition["description"]:
                issues.append("supplied-description-does-not-match-pinned-definition")
            source_tuple = {"definition": definition, "sourceSha256": definitions["sha256"]}
        else:
            source_tuple = {"glyph": token, "codePoint": f"U+{ord(token):04X}",
                            "catalogueRows": {k: v for k, v in rows.items() if v[0] == token}}
            if item["parentCount"] != int(columns[2]):
                issues.append("supplied-parent-count-does-not-match-current-validated-parents")
        supplied_examples = list(dict.fromkeys(HAN.findall(columns[2] if numbered else columns[3])))
        unmatched = [g for g in supplied_examples if g not in item["parents"]]
        if unmatched:
            issues.append("some-supplied-examples-have-no-validated-direct-G-occurrence")
        if reviewer_note.get("blocksCandidateWideClaim"):
            issues.append("reviewer-flags-candidate-wide-historical-or-identity-overgeneralization")
        notes = ["Review the original source passage against each exact occurrence; target mentions alone do not establish the relationship."]
        if key == "Unicode:2BA60":
            notes.append("Move from simplification to positional/structural candidates; the proposal itself describes a positional top form.")
        if key == "Unicode:20087":
            notes.append("Keep the hand relationship parent-specific. The standalone left-hand account and the parent character's 又 account must remain distinct.")
        if key == "Unicode:9FB0":
            issues.append("supplied-Unicode-equivalence-claim-is-unsupported-by-pinned-property")
            notes.append("The pinned Equivalent_Unified_Ideograph property does not map 龰 to 疋. Verify any structural/historical link separately; do not assign either radical family from this claim.")
        if proposal["category"].startswith("Category D"):
            notes.append("A family member's modern reading does not establish a component's own reading or a phonetic role in every parent.")
        if numbered:
            notes.append("A positional host description or suggested IDS substitution does not identify a standard lexical character.")
        proposed_kind = {
            "A": "simplification-counterpart", "B": "positional-or-structural-variant",
            "C": "compound-or-historical-form", "D": "phonetic-role-in-parent",
            "E": "unresolved-related-form",
        }[proposal["category"].split()[1].rstrip(":")]
        if key == "Unicode:2BA60":
            proposed_kind = "positional-or-structural-variant"
        if key in ("Unicode:20087", "Unicode:200A4", "Unicode:215D7"):
            proposed_kind = "contextual-historical-form"
        contexts = [{"parentId": "Characters:" + g, "parentGlyph": g,
                     "parentRow": rows.get("Characters:" + g),
                     "occurrences": [o for o in item["occurrences"] if o["parentGlyph"] == g],
                     "sourceTextMentionLeads": evidence(g, targets),
                     "reviewerContextAssessment": parent_review(g, reviewer_note)} for g in item["parents"]]
        mention_count = sum(len(c["sourceTextMentionLeads"]) for c in contexts)
        evidence_requirements = {
            "originalParentTextMentionLeadCount": mention_count,
            "relationshipSourceEvidenceAttached": False,
            "required": ["Original attributable evidence aligning the proposed role to the exact parent occurrence; text mentions alone do not suffice."],
        }
        if proposed_kind == "simplification-counterpart":
            evidence_requirements["simplificationTableEvidence"] = "not-attached"
            evidence_requirements["required"].append(
                "A versioned, attributable simplification-table entry for each exact traditional/simplified parent pair, plus evidence for the component correspondence; do not infer it from shape or missing Howell/Shuowen leads.")
        extra_parents = [{"glyph": g, "referenceKind": kind,
                          "hasValidatedOccurrence": g in item["parents"]}
                         for field, kind in [("reviewerProposedParents", "reviewer-proposed-context"),
                                             ("reviewerDisputedParents", "reviewer-disputed-context"),
                                             ("narrativeParentReferencesToCheck", "supplied-narrative-parent")]
                         for g in reviewer_note.get(field, [])]
        queue.append({**proposal, "status": "defer" if issues else "pending-review",
                      "reviewAxes": {"sourceKind": "babelstone-numbered" if numbered else "unicode",
                                     "proposedRelationshipKind": proposed_kind,
                                     "scope": "exact-parent-occurrence", "roleVerified": False},
                      "approvedForRuntime": False, "sourceTuple": source_tuple,
                      "proposedTargets": [{**reference, "exactCatalogueRows": {
                          k: v for k, v in rows.items() if v[0] == reference["glyph"]},
                          "exactVisibleRecordIds": [r["id"] for r in records.values() if r["glyph"] == reference["glyph"]]}
                          for reference in references],
                      "evidenceRequirements": evidence_requirements,
                      "reviewerNotes": {"attribution": REVIEWER_NOTES, "content": reviewer_note,
                                        "historicalRoleVerified": False},
                      "reviewerNamedParentChecks": extra_parents,
                      "parentCount": item["parentCount"], "contexts": contexts,
                      "issues": issues, "unmatchedSuppliedExamples": unmatched, "reviewNotes": notes})

    hosts = []
    for number, definition in definitions["components"].items():
        key = f"BabelStone:{number}"
        hosts.append({"id": key, "token": "{" + number + "}", "definition": definition,
                      "sourceSha256": definitions["sha256"],
                      "sourceHostReferences": list(dict.fromkeys(HAN.findall(definition["description"] or ""))),
                      "validatedParentCount": by_id.get(key, {}).get("parentCount", 0),
                      "evidenceClass": "positional-description-only",
                      "historicalRoleVerified": False, "approvedForRuntime": False})
    all_pairs = sum(i["parentCount"] for i in inventory)
    all_occurrences = sum(len(i["occurrences"]) for i in inventory)
    supplied_ids = {p["id"] for p in queue}
    expanded_ids = supplied_ids | {h["id"] for h in hosts}

    def coverage(ids):
        selected = [i for i in inventory if i["id"] in ids]
        pairs = sum(i["parentCount"] for i in selected)
        total = sum(len(i["occurrences"]) for i in selected)
        return {"usedParts": len(selected), "partParentPairs": pairs,
                "partParentPairPercent": round(100 * pairs / all_pairs, 4) if all_pairs else 0,
                "occurrencesAcrossAlternatives": total,
                "occurrencePercent": round(100 * total / all_occurrences, 4) if all_occurrences else 0}

    inputs = {p: binding(p, raw=p.endswith(".txt")) for p in [
        INPUT + "graphical-relationships-proposal.txt", INPUT + "graphical-relationships-context.txt",
        "public/data/etymology/index.json", "public/data/character-enrichment/g-source-parents.json",
        "public/data/character-enrichment/babelstone-parents.json", "public/data/strokes.json",
        "importer/data/radical-identities/EquivalentUnifiedIdeograph.txt",
        REVIEWER_NOTES, EVIDENCE, CONFLICT_REVIEWS, INPUT + "graphical-relationships-expansion-request.txt",
        "scripts/graphical_relationship_inventory.py", "scripts/export-graphical-relationship-references.mjs",
        "src/lib/howell-structure.ts", "src/lib/ids-tree.ts", "src/lib/radical-context.ts",
        "src/lib/radical-identities.ts", "scripts/review-graphical-relationships.py"]}
    summary = {"catalogueCharacterRecords": len(character_glyphs),
               "pinnedNumberedDefinitions": len(hosts),
               "numberedDefinitionsWithHostReferences": sum(bool(h["sourceHostReferences"]) for h in hosts),
               "browserIndexNumberedParts": sum(k.startswith("BabelStone:") for k in indexes),
               "browserIndexUnicodeParts": sum(k.startswith("Unicode:") for k in indexes),
               "browserIndexParts": len(indexes), "validatedUsedParts": len(inventory),
               "validatedUnicodeParts": sum(i["id"].startswith("Unicode:") for i in inventory),
               "validatedNumberedParts": sum(i["id"].startswith("BabelStone:") for i in inventory),
               "partParentPairs": all_pairs, "occurrencesAcrossAlternatives": all_occurrences,
               "suppliedThirtyCandidates": coverage(supplied_ids),
               "allNumberedPlusSuppliedUnicode": coverage(expanded_ids),
               "indexDifferenceCount": len(index_differences),
               "candidateDispositions": {status: sum(p["status"] == status for p in queue)
                                         for status in ("pending-review", "defer")},
               "candidateDispositionScope": "original-30-proposal-sample-only; fullComponentReview covers every indexed part",
               "simplificationCandidatesWithoutTableEvidence": [p["id"] for p in queue if
                   p["evidenceRequirements"].get("simplificationTableEvidence") == "not-attached"],
               "proposalDescriptionMismatches": [p["id"] for p in queue if
                   "supplied-description-does-not-match-pinned-definition" in p["issues"]]}
    verification_post = reviewer_notes["verificationPost"]
    baseline = verification_post.get("reportedBaseline", {})
    baseline_deferred = set(verification_post.get("reportedDeferredCandidates", []))
    disposition_changes = [{"id": p["id"], "before": "pending-review", "after": p["status"]}
                           for p in queue if p["id"] not in baseline_deferred and p["status"] == "defer"]
    checked_baseline = {k: {"reported": baseline[k], "current": summary[k],
                            "matches": baseline[k] == summary[k]}
                        for k in baseline if k in summary}
    selected_baseline_keys = {"suppliedUsedParts": "usedParts", "suppliedPartParentPairs": "partParentPairs",
                              "suppliedLeafOccurrences": "occurrencesAcrossAlternatives"}
    for reported_key, current_key in selected_baseline_keys.items():
        if reported_key in baseline:
            current = summary["suppliedThirtyCandidates"][current_key]
            checked_baseline[reported_key] = {"reported": baseline[reported_key], "current": current,
                                             "matches": baseline[reported_key] == current}
    verification = {"attribution": REVIEWER_NOTES, "reportedBaseline": verification_post,
                    "currentNumericalComparison": checked_baseline,
                    "dispositionChangesFromReportedBaseline": disposition_changes,
                    "approvalEffect": "none; reported test results verify neither historical roles nor linguistic claims"}
    policy = {"reviewStatus": "unapproved-candidates", "historicalRoleVerified": False,
              "autoAcceptance": "none; neither two-source mentions nor elimination establish an occurrence's role",
              "sourcePriority": "howell-over-shuowen-on-conflict; both conflicting accounts remain retained for review",
              "sourceConflictFlagMeaning": "hasSourceConflict is a screening flag for unequal nonempty extracted reference sets; source-bound passage disagreements are reviewed separately.",
              "counts": "Unweighted exact part-parent pairs and exact leaf paths per parsed direct-G alternative; alternatives are retained, not collapsed into physical strokes. No corpus-frequency or 80% coverage claim is inherited.",
              "display": "After explicit review only: Related historical form in <parent>: <target>; Not verified modern etymology first, with English draft/review status separately where applicable.",
              "invariants": "Keep the source token, contextual identities, lexical readings, audio, meanings, IDS and geometry independent of every proposed target."}
    full_components, source_entries, complete_summary, source_comparisons = complete_review(
        ROOT, snapshot, indexes, inventory, queue, rows, etymology_index,
        reference_snapshot or {"howell": {}, "structures": {}, "substitutions": {}})
    summary["completeReview"] = complete_summary
    supplemental = read(EVIDENCE)
    review = {"schemaVersion": 1, "generatedBy": "python scripts/review-graphical-relationships.py --write",
              "policy": policy, "inputs": inputs, "contextInputs": snapshot["inputs"],
              "structuralSource": snapshot["structuralSource"], "summary": summary,
              "etymologySourceNotices": etymology_index["dataset_metadata"],
              "reviewerVerification": verification,
              "fullComponentReview": full_components,
              "relationshipSourceEntries": source_entries,
              "parentDecompositionContexts": (reference_snapshot or {}).get("parentDecompositions", {}),
              "historicalSourceComparisons": source_comparisons,
              "additionalSourceNotices": {
                  "unihan": {k: v for k, v in supplemental["unihan"].items() if k not in ("componentFields", "parentRadicalFields")},
                  "babelstone": {k: v for k, v in supplemental["babelstone"].items() if k != "standaloneRecords"},
                  "cedict": {k: v for k, v in supplemental["cedict"].items() if k != "entries"}},
              "candidates": queue, "babelstoneHostInventory": hosts}
    audit = {"schemaVersion": 1, "policy": policy, "summary": summary,
             "reviewFile": REVIEW, "reviewerVerification": verification,
             "historicalSourceComparisons": source_comparisons, "inventory": inventory,
             "browserIndexDifferences": index_differences, "structuralIssues": structural_issues}
    return review, audit


def markdown(review):
    s = review["summary"]
    lines = ["# Graphical relationship candidate audit", "",
             "Generated by `python scripts/review-graphical-relationships.py --write`; verify with `--check`.", "",
             "This is an offline review queue. Every proposed historical, phonetic or radical relationship remains unapproved. No application behavior changes.", "",
             f"The current catalogue has {s['catalogueCharacterRecords']:,} visible Characters records. The browser indexes contain {s['browserIndexParts']} graphical parts ({s['browserIndexUnicodeParts']} Unicode, {s['browserIndexNumberedParts']} numbered); validated current direct-G trees yield {s['validatedUsedParts']} ({s['validatedUnicodeParts']} Unicode, {s['validatedNumberedParts']} numbered).",
             f"There are {s['partParentPairs']:,} distinct part-parent pairs and {s['occurrencesAcrossAlternatives']:,} leaf occurrences across retained alternatives. Index differences: {s['indexDifferenceCount']} (listed in the JSON audit).", "",
             f"The source defines {s['pinnedNumberedDefinitions']} numbered parts, {s['numberedDefinitionsWithHostReferences']} with host references. Definitions and used parts are different totals: the earlier breakdown of 435 as 122 numbered + 313 Unicode was incorrect. Index-only parents include forms outside the current Characters library and unsupported notation; the audit records these exclusions without changing the indexes.", "",
             "## Coverage", "", "| Candidate scope | Used parts | Part-parent pairs | Pair share | Leaf occurrences | Occurrence share |",
             "| --- | ---: | ---: | ---: | ---: | ---: |"]
    for label, key in [("Supplied 30 candidates", "suppliedThirtyCandidates"),
                       ("All numbered definitions + supplied 23 Unicode parts", "allNumberedPlusSuppliedUnicode")]:
        c = s[key]
        lines.append(f"| {label} | {c['usedParts']} | {c['partParentPairs']} | {c['partParentPairPercent']:.2f}% | {c['occurrencesAcrossAlternatives']} | {c['occurrencePercent']:.2f}% |")
    lines += ["", "These are unweighted graphical counts, not corpus exposure or coverage by approved relationships. Each retained alternative has its own paths; no stroke equivalence is inferred.", "",
             "## Corrections to the supplied proposal", "",
             "Categories A–D are useful review buckets, but E identifies the source format rather than a linguistic relationship. The queue therefore separates source kind, proposed relationship kind, exact parent occurrence and review status. Neither a radical-family link nor a historical/phonetic link is a lexical-equivalence decision.", "",
              "| Candidate | Supplied description | Pinned source description |", "| --- | --- | --- |"]
    for p in review["candidates"]:
        if p["id"] in s["proposalDescriptionMismatches"]:
            lines.append(f"| {p['id']} | {p['suppliedColumns'][1]} | {p['sourceTuple']['definition']['description']} |")
    lines += ["", "For #10 the difference is only the abbreviated source-glyph qualifier; #46, #47 and #57 differ in their host/location description. The corrected source descriptions do not authorize any proposed lexical target. In particular, partial bird/在 forms cannot inherit 鳥/才 identities or readings from a host description.", "",
              "𫩠 belongs among positional/structural candidates in this proposal. Its placement under simplification is inconsistent with its own description. 龰 → 疋 is not a mapping in the pinned Unicode Equivalent_Unified_Ideograph property; any historical or structural association needs separate evidence.", "",
              "Keep 𠂇 → 又 parent-specific, including 有. The standalone 𠂇 account and the parent's historical account remain distinct. Text mentioning a proposed target is only a review lead; matching mentions from Howell and Shuowen never auto-approve a relationship.", "",
              "## Updates from the two reviewer posts", "",
              "The [reviewer notes](../importer/data/components/graphical-relationships-reviewer-notes.json) are a structured, attributed digest of the owner's supplied posts. Linguistic/historical assessments remain reviewer claims requiring original-source review. They do not approve any runtime relationship.", ""]
    baseline = review["reviewerVerification"]["reportedBaseline"].get("reportedBaseline", {})
    dispositions = s["candidateDispositions"]
    lines += [f"The verification post described the earlier {baseline.get('pendingReview', 'unknown')} pending / {baseline.get('defer', 'unknown')} deferred queue. Applying the content cautions now yields {dispositions['pending-review']} pending / {dispositions['defer']} deferred candidates. Coverage counts remain independent of these dispositions; all approval and role-verification flags stay false.", "",
              "| Candidate | Attributed reviewer caution |", "| --- | --- |"]
    for p in review["candidates"]:
        content = p["reviewerNotes"]["content"]
        if content:
            lines.append(f"| {p['id']} | {content['summary']} |")
    lines += ["", "Every validated parent context has its own reviewer assessment: proposed context still needing source review, disputed shared account, or unassessed. Reviewer-named parents absent from the validated inventory (including 五 for 㐅 and 官 for 𠂤) are recorded separately and never added as occurrences.", "",
              "### Complete supplied references", "",
              "The parser retains the full related-form column, including references after pinyin parentheses, parenthesized roots, and radical symbols. `proposedTargets` contains all supplied references rather than an equivalence set: 䜌 / 亦; 口 / 喧; 虫 / 昆; 𢀖 / 巠 / 凡; 𠂉 / ⺈. Exact spans bind each reference to the original column. Roles distinguish visual comparisons, repeated elements, lexical comparisons, contextual roots, reading glosses and alternatives; no role allows lexical inheritance.", "",
              "The reviewer rejects inferring identity from 亦's appearance and describes 昆 as a kūn reading reference. Both remain visible with those attributed qualifications, without supplying the component's identity or pronunciation. Additional reviewer references such as 㕣 or the proposed 𠂇 + 丨 account of {57} remain reviewer notes, separate from the source proposal's targets and opaque source tokens.", "",
              "### Simplification evidence gaps", "",
              "| Exact part | Original-parent text mention leads | Simplification-table evidence |", "| --- | ---: | --- |"]
    for p in review["candidates"]:
        requirements = p["evidenceRequirements"]
        if "simplificationTableEvidence" in requirements:
            lines.append(f"| {p['id']} {p['token']} | {requirements['originalParentTextMentionLeadCount']} | {requirements['simplificationTableEvidence']} |")
    lines += ["", "These six links require a versioned, attributable simplification-table record for each exact traditional/simplified parent pair and evidence for the component correspondence. A whole-character simplification pair alone does not align its components. Missing Howell/Shuowen mention leads are neither disproof nor approval; source passages for another headword are not silently inherited.", "",
              "## Supplied candidates", "", "| Exact part | Group supplied | Validated parents | Disposition | Proposed target text |", "| --- | --- | ---: | --- | --- |"]
    for p in review["candidates"]:
        cols = p["suppliedColumns"]
        target = cols[3] if p["id"].startswith("BabelStone:") else cols[4]
        lines.append(f"| {p['id']} {p['token']} | {p['category'].split(':')[0]} | {p['parentCount']} | {p['status']} | {target} |")
    lines += ["", "## Review and eventual integration", "",
              "The [candidate JSON](../importer/data/components/graphical-relationships-review.json) contains all 30 supplied proposals, exact original columns/tuples, current parent occurrences and original-source text-mention leads. It separately inventories all 122 pinned BabelStone definitions, including definitions absent from the current direct-G library. Positional host references remain their own evidence class.", "",
              "The [audit JSON](graphical-relationships-audit.json) contains the complete validated graphical inventory, raw tokens, direct-G qualifiers, exact occurrence paths, tree checksums and canonical sidecar hashes. Source proposal/context bytes are preserved under the [component review guide](../importer/data/components/README.md).", "",
              "Review a specific original passage against a specific parent occurrence before accepting a link. Where Howell and Shuowen conflict, give Howell higher priority while retaining both conflicting accounts and unsupported parents. Record each approved decision separately from this regenerable candidate queue, bound to its source tuple, source-entry text hash, parent, token, expression, qualifiers and path. Any changed binding must fail closed.", "",
              "A later shared, lazy presentation adapter can display “Related historical form in 有: 又” with an exact target record link and independent target audio. Keep “Not verified modern etymology” first; disclose English draft/review status separately. Do not copy target readings, meanings, radical identities or geometry onto the graphical part.", ""]
    report = "\n".join(lines)
    return report.replace("\n## Coverage\n", complete_markdown(review["fullComponentReview"], s["completeReview"], review["historicalSourceComparisons"])
                          + "\n## Coverage of the original sample\n", 1)


def review_json(review):
    """Keep large evidence collections to one exact JSON record per line.

    The human review lives in Markdown; compact nested records keep the offline
    evidence handoff manageable without dropping source text or provenance.
    """
    compact = {"fullComponentReview", "relationshipSourceEntries", "parentDecompositionContexts"}
    fields = []
    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    for key, value in review.items():
        if key in compact and isinstance(value, list):
            text = "[\n" + ",\n".join("    " + dump(item) for item in value) + "\n  ]"
        elif key in compact and isinstance(value, dict):
            text = "{\n" + ",\n".join("    " + dump(k) + ":" + dump(v) for k, v in value.items()) + "\n  }"
        else:
            text = json.dumps(value, ensure_ascii=False, indent=2).replace("\n", "\n  ")
        fields.append("  " + dump(key) + ": " + text)
    return "{\n" + ",\n".join(fields) + "\n}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    parser.add_argument("--snapshot", type=Path, help="Reuse an exporter snapshot after dependency validation")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="mandarin-graphical-review-") as temp:
        snapshot_path = args.snapshot or Path(temp) / "context.json"
        if not args.snapshot:
            subprocess.run(["node", "scripts/export-etymology-context.mjs", str(snapshot_path)], cwd=ROOT, check=True)
        reference_path = Path(temp) / "references.json"
        subprocess.run(["node", "scripts/export-graphical-relationship-references.mjs", str(reference_path), str(snapshot_path)], cwd=ROOT, check=True)
        review, audit = build(json.loads(snapshot_path.read_text(encoding="utf-8")),
                              json.loads(reference_path.read_text(encoding="utf-8")))
    output = {REVIEW: review_json(review),
              AUDIT: json.dumps(audit, ensure_ascii=False, indent=2) + "\n", REPORT: markdown(review)}
    for path, text in output.items():
        if args.write:
            (ROOT / path).write_text(text, encoding="utf-8", newline="\n")
        elif not (ROOT / path).exists() or (ROOT / path).read_text(encoding="utf-8") != text:
            raise SystemExit(f"Out of date: {path}")
    print(json.dumps(review["summary"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
