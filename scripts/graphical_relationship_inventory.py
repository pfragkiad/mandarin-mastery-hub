"""Complete offline source review for every browser-index graphical component.

Recorded lexical variants, approximate graphical substitutions, historical source
references, parent dictionary radicals and source host descriptions are distinct.
None supplies a replacement identity, pronunciation or stroke binding.
"""
import hashlib
import json
import re
from collections import Counter, defaultdict

EVIDENCE = "importer/data/components/graphical-reference-evidence.json"
CONFLICT_REVIEWS = "importer/data/components/graphical-relationships-source-conflicts.json"
UNIHAN_SHA = "f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e"
FORM = re.compile(r"[\u2e80-\u2fdf\u3400-\u9fff\U00020000-\U000323af]")
VARIANT_FIELDS = {"kSemanticVariant", "kSpecializedSemanticVariant", "kTraditionalVariant", "kSimplifiedVariant", "kZVariant"}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def source_priority_rank(source_id):
    """Give Howell higher priority than Shuowen when historical sources conflict."""
    return 0 if source_id == "howell" else 1 if source_id == "shuowen" else 2


def validate_conflict_reviews(review, current_entries, indexes):
    """Bind passage comparisons to exact unchanged entries and component parents."""
    if review["schemaVersion"] != 1 or review["sourcePriority"] != "howell-over-shuowen-on-conflict":
        raise ValueError("Unsupported historical conflict review policy")
    by_parent = {}
    for case in review["cases"]:
        parent = case["parentGlyph"]
        if parent in by_parent:
            raise ValueError("Duplicate reviewed source disagreement")
        sources = set()
        for binding in case["sourceBindings"]:
            entry = current_entries.get(binding["entryId"])
            if not entry or entry["headword"] != parent or sha(entry["text"].encode("utf-8")) != binding["sourceTextSha256"]:
                raise ValueError(f"Stale source disagreement review: {parent}/{binding['entryId']}")
            sources.add(entry["sourceId"])
        if sources != {"howell", "shuowen"}:
            raise ValueError("A source disagreement requires both original accounts")
        if not case["componentIds"] or any(parent not in indexes.get(key, set()) for key in case["componentIds"]):
            raise ValueError("Reviewed source disagreement has no matching component-parent context")
        by_parent[parent] = case
    return by_parent


def compare_source_references(entries, references):
    """Unequal screening sets are review flags, not established contradictions."""
    entry_sources = {entry["sourceId"] for entry in entries}
    targets = {source: sorted({r["glyph"] for r in references if r.get("sourceId") == source})
               for source in ("howell", "shuowen")}
    howell, shuowen = targets["howell"], targets["shuowen"]
    potential = bool(howell and shuowen and howell != shuowen)
    if not {"howell", "shuowen"} <= entry_sources:
        status = "both-source-accounts-not-available"
    elif potential:
        status = "different-nonempty-screening-reference-sets"
    elif howell and shuowen:
        status = "same-screening-reference-set-not-verification"
    elif howell or shuowen:
        status = "only-one-source-has-unassigned-references-not-a-conflict-test"
    else:
        status = "no-unassigned-references-not-a-conflict-test"
    preferred = min(entry_sources, key=source_priority_rank) if entry_sources else None
    return {"hasSourceReferenceDifference": potential, "screeningStatus": status,
            "referencesBySource": targets, "preferredHistoricalSourceId": preferred,
            "preferredEntryIds": [entry["id"] for entry in entries if entry["sourceId"] == preferred],
            "secondaryEntryIds": [entry["id"] for entry in entries if entry["sourceId"] != preferred],
            "establishesHistoricalConflict": False, "establishesOccurrenceAlignment": False}


def source_named_references(entry, parsed):
    """Return review leads from source composition notation, not modern alignments."""
    if entry["sourceId"] == "howell":
        return parsed.get("howell", {}).get(entry["id"], [])
    if entry["sourceId"] != "shuowen":
        return []
    references = []
    # Keep the original clause and uncertainty. This intentionally does not parse
    # semantic/phonetic roles or choose which modern component corresponds to it.
    form_class = r"[\u2e80-\u2fdf\u3400-\u9fff\U00020000-\U000323af]"
    clauses = list(re.finditer(r"[从從]([^。；;，,]{1,30})", entry["text"]))
    # A separately punctuated X聲 / X省聲 clause explicitly names a phonetic
    # reference, but still does not align it to a modern graphical occurrence.
    clauses += list(re.finditer(r"(?:^|(?<=[。；;，,]))((?![从從])" + form_class + r"{1,2})(?:省)?[聲声]", entry["text"]))
    for match in clauses:
        clause = match[0]
        if "之屬" in clause or "之属" in clause:
            continue
        content = match[1]
        phonetic = re.search(r"(" + form_class + r")(?:省)?[聲声]$", clause)
        # Described actions/forms are retained as source context rather than
        # guessed glyph names (e.g. "以手持肉", "飛之形"). Only the initial
        # bounded run of component-like notation supplies screening references.
        content = re.split(r"之形|以|持|象|凡|也|取|意|聲|声", content)[0]
        glyphs = FORM.findall(content) if len(content) <= 4 else []
        if phonetic:
            glyphs.append(phonetic[1])
        for glyph in dict.fromkeys(glyphs):
            if glyph in "从從亦省形":
                continue
            references.append({"glyph": glyph, "sourceClause": clause,
                               "sourceSpan": [match.start(), match.end()],
                               "evidenceClass": "reference-in-source-from-clause",
                               "alignmentVerified": False})
    return references


def radical_accounting(parent, token):
    """Trace an exact token and declared radical through each separate source tree.

    A radical in a sibling/nested sibling branch is accounted for there; it cannot
    identify an unresolved part by elimination. Missing tokens remain unmatched.
    """
    if not parent:
        return {"status": "no-exported-parent-context", "sources": [], "historicalRoleVerified": False}
    family = parent["declaredRadicalNumber"]
    sources = [("Hanzi", parent["hanzi"])] + [("BabelStone", alt) for alt in parent["babelstone"]]
    output = []
    prefix = lambda a, b: b[:len(a)] == a
    for kind, source in sources:
        selected = [node for node in source["nodes"] if node["token"] == token]
        matches = [node for node in source["nodes"]
                   if family is not None and any(r["number"] == family for r in node["resolvedRadicals"])]
        occurrences = []
        for node in selected:
            path = node["path"]
            outside = [m for m in matches if not prefix(path, m["path"]) and not prefix(m["path"], path)]
            inside = [m for m in matches if prefix(path, m["path"])]
            enclosing = [m for m in matches if m["path"] != path and prefix(m["path"], path)]
            occurrences.append({"path": path, "owner": node.get("owner"),
                                "radicalAlreadyAccountedForOutsideOccurrence": outside,
                                "radicalMatchesWithinOccurrence": inside, "enclosingRadicalBranches": enclosing,
                                "permitsResidualIdentityInference": False})
        output.append({"source": kind, "expression": source.get("expression"),
                       "qualifiers": source.get("qualifiers"),
                       "selectedTokenStatus": "exact-token-found" if selected else "token-not-recorded-in-this-source",
                       "occurrences": occurrences, "declaredRadicalMatches": matches})
    return {"declaredRadicalNumber": family, "sources": output,
            "crossSourceAlignment": "independent-raw-token-matches-only; no unknown-slot or subtree substitution",
            "historicalRoleVerified": False}


def complete_review(root, snapshot, indexes, inventory, samples, rows, etymology_index, parsed):
    read = lambda path: json.loads((root / path).read_text(encoding="utf-8"))
    evidence = read(EVIDENCE)
    if evidence["schemaVersion"] != 1 or evidence["unihan"]["sha256"] != UNIHAN_SHA:
        raise ValueError("Unpinned graphical Unihan evidence")
    if evidence["babelstone"]["sha256"] != snapshot["structuralSource"]["sha256"]:
        raise ValueError("Graphical structural source versions differ")
    wanted_unicode = {chr(int(key.split(":")[1], 16)) for key in indexes if key.startswith("Unicode:")}
    if set(evidence["unihan"]["componentFields"]) != wanted_unicode:
        raise ValueError("Graphical source evidence does not cover the current Unicode inventory; re-extract it")
    if set(parsed.get("structures", {})) != set(evidence["babelstone"]["standaloneRecords"]):
        raise ValueError("Incomplete parsed standalone structural evidence")
    cedict = evidence["cedict"]
    if cedict.get("sourceFile") and sha((root / cedict["sourceFile"]).read_bytes()) != cedict["sha256"]:
        raise ValueError("CC-CEDICT source archive changed")
    # Validate selected line bytes independently of JSON formatting/newlines.
    selected_records = [r for records in evidence["unihan"]["componentFields"].values() for r in records]
    selected_records += list(evidence["unihan"]["parentRadicalFields"].values())
    selected_records += list(evidence["babelstone"]["standaloneRecords"].values())
    selected_records += [r for records in cedict["entries"].values() for r in records]
    for record in selected_records:
        if sha(record["rawLine"].encode("utf-8")) != record["lineSha256"]:
            raise ValueError("Graphical source line checksum mismatch")
    by_id = {item["id"]: item for item in inventory}
    samples = {sample["id"]: sample for sample in samples}
    definitions = read("src/data/babelstone-components.json")["components"]
    records_by_glyph = defaultdict(list)
    for record in snapshot["records"]:
        records_by_glyph[record["glyph"]].append(record)
    forms_by_glyph = defaultdict(list)
    for form in snapshot["forms"]:
        forms_by_glyph[form["glyph"]].append(form)
    current_sources = {p["glyph"]: p for p in snapshot["babelstone"] if p["status"] == "current"}
    radical_headings = {}
    for key, row in rows.items():
        if key.startswith("Radicals:"):
            match = re.search(r"Radical #(\d+)", row[3])
            if match:
                radical_headings[int(match[1])] = {"number": int(match[1]), "glyph": row[0], "recordId": key}

    def dictionary_radical(glyph):
        row = rows.get("Characters:" + glyph)
        recorded = re.search(r"([^\s·]+) radical", row[3]) if row else None
        source = evidence["unihan"]["parentRadicalFields"].get(glyph)
        assignments = []
        if source:
            for value in source["value"].split():
                match = re.fullmatch(r"(\d+)(['\"!]*?)\.(-?\d+)", value)
                if match:
                    number = int(match[1])
                    assignments.append({"raw": value, "radicalNumber": number,
                                        "sourceFormQualifier": match[2], "residualStrokes": int(match[3]),
                                        "heading": radical_headings.get(number)})
        return {"catalogueDeclaredGlyph": recorded[1] if recorded else None,
                "catalogueRow": row, "unihanAssignments": assignments,
                "sourceEvidence": source, "evidenceClass": "parent-dictionary-indexing-only",
                "establishesComponentFamily": False}

    # Every shard is checksum-validated before source context can enter the queue.
    all_characters = {}
    shard_by_glyph = {}
    for relative, expected in etymology_index["shards"].items():
        file = "public/data/etymology/" + relative
        raw = (root / file).read_bytes()
        if sha(raw) != expected["sha256"]:
            raise ValueError(f"Stale etymology shard: {file}")
        for glyph, character in json.loads(raw)["characters"].items():
            all_characters[glyph] = character
            shard_by_glyph[glyph] = {"file": file, "sha256": expected["sha256"]}
    conflict_input = read(CONFLICT_REVIEWS)
    current_entries = {e["id"]: e for character in all_characters.values() for e in character["entries"]}
    reviewed_disagreements = validate_conflict_reviews(conflict_input, current_entries, indexes)
    source_entries = {}

    def entries_for(glyph):
        entries = sorted(all_characters.get(glyph, {}).get("entries", []),
                         key=lambda entry: source_priority_rank(entry.get("sourceId")))
        for entry in entries:
            source_entries[entry["id"]] = {**entry, "shardBinding": shard_by_glyph[glyph],
                                           "sourceTextSha256": sha(entry["text"].encode("utf-8")),
                                           "historicalRoleVerified": False}
        return entries

    equivalences = []
    property_path = root / "importer/data/radical-identities/EquivalentUnifiedIdeograph.txt"
    for line in property_path.read_text(encoding="utf-8").splitlines():
        data = line.split("#")[0].strip()
        if ";" not in data:
            continue
        left, right = (c.strip() for c in data.split(";"))
        lo, _, hi = left.partition("..")
        for cp in range(int(lo, 16), int(hi or lo, 16) + 1):
            equivalences.append((chr(cp), chr(int(right, 16)), line))

    # Radical heading/form membership uses exact recorded tuples and the same
    # current direct-G envelopes. No dictionary assignment becomes a shape alias.
    radical_usage = defaultdict(list)
    for parent in current_sources.values():
        heading_records = [r for r in records_by_glyph[parent["glyph"]] if r["kind"] == "Radicals"]
        qualified_forms = forms_by_glyph[parent["glyph"]]
        if not heading_records and not qualified_forms:
            continue
        for alternative in parent["alternatives"]:
            if alternative["parseStatus"] != "parsed":
                continue
            for occurrence in alternative["occurrences"]:
                token = occurrence["token"]
                numbered = re.fullmatch(r"\{(\d+)\}", token)
                key = f"BabelStone:{numbered[1]}" if numbered else f"Unicode:{ord(token):04X}" if len(token) == 1 else None
                if key not in indexes:
                    continue
                radical_usage[key].append({"ownerGlyph": parent["glyph"], "headingRecords": heading_records,
                                            "familyQualifiedForms": qualified_forms, "path": occurrence["path"],
                                            "token": token, "expression": alternative["expression"],
                                            "qualifiers": alternative["qualifiers"],
                                            "treeChecksum": parent["currentTreeChecksum"],
                                            "sidecar": parent["sidecar"],
                                            "sidecarCanonicalSha256": parent["sidecarCanonicalSha256"],
                                            "evidenceClass": "exact-graphical-usage-in-recorded-radical-form",
                                            "historicalRoleVerified": False})

    result = []
    for key in sorted(indexes, key=lambda x: (not x.startswith("BabelStone:"), int(x.split(":")[1], 10 if x.startswith("BabelStone:") else 16))):
        numbered = key.startswith("BabelStone:")
        token = "{" + key.split(":")[1] + "}" if numbered else chr(int(key.split(":")[1], 16))
        item = by_id.get(key, {"parents": [], "parentCount": 0, "occurrences": []})
        sample = samples.get(key)
        fields = evidence["unihan"]["componentFields"].get(token, [])
        descriptions = [f for f in fields if f["field"] == "kDefinition"]
        relationships = []
        for field in fields:
            if field["field"] not in VARIANT_FIELDS:
                continue
            for match in re.finditer(r"U\+([0-9A-F]{4,6})([^ ]*)", field["value"]):
                relationships.append({"target": chr(int(match[1], 16)), "kind": field["field"],
                                      "sourceQualifier": match[2], "basis": "recorded-Unihan-variant-field",
                                      "evidence": field, "scope": "standalone-exact-codepoint",
                                      "appliesToEveryParent": False, "approvedForRuntime": False})
        for source, target, raw in equivalences:
            if source == token:
                relationships.append({"target": target, "kind": "Unicode-Equivalent_Unified_Ideograph",
                                      "basis": "exact-Unicode-property-pair", "rawLine": raw,
                                      "scope": "property-defined-symbol-equivalence",
                                      "appliesToEveryParent": False, "approvedForRuntime": False})
        definition = definitions[key.split(":")[1]] if numbered else None
        substitution = parsed.get("substitutions", {}).get(key.split(":")[1]) if numbered else None
        if substitution:
            relationships.append({"kind": "BabelStone-suggested-substitution", "basis": "source-authored-graphical-substitution",
                                  "expression": substitution["expression"], "parsedSource": substitution,
                                  "scope": "numbered-source-definition-may-be-approximate",
                                  "identityEquivalenceVerified": False, "approvedForRuntime": False})
        dictionary_entries = cedict["entries"].get(token, [])
        own_entries = entries_for(token) if not numbered else []
        contexts = []
        radical_groups = defaultdict(set)
        for glyph in sorted(indexes[key], key=ord):
            parent_occurrences = [o for o in item["occurrences"] if o["parentGlyph"] == glyph]
            source = current_sources.get(glyph)
            decomposition_context = parsed.get("parentDecompositions", {}).get(glyph)
            accounting = radical_accounting(decomposition_context, token)
            # Some browser parents are Components or radical variants rather than
            # Characters. Bind their direct-G leaves explicitly instead of dropping them.
            if not parent_occurrences and source:
                parent_occurrences = [{"parentGlyph": glyph, "token": token, "path": o["path"],
                                       "expression": alt["expression"], "qualifiers": alt["qualifiers"],
                                       "treeChecksum": source["currentTreeChecksum"], "sidecar": source["sidecar"],
                                       "sidecarCanonicalSha256": source["sidecarCanonicalSha256"]}
                                      for alt in source["alternatives"] if alt["parseStatus"] == "parsed"
                                      for o in alt["occurrences"] if o["token"] == token]
            entries = entries_for(glyph)
            parent_radical = dictionary_radical(glyph)
            for assignment in parent_radical["unihanAssignments"]:
                radical_groups[assignment["radicalNumber"]].add(glyph)
            named = []
            if parent_occurrences:
                exact_other_leaves = {o["token"] for alt in (source or {}).get("alternatives", [])
                                      if alt["parseStatus"] == "parsed" for o in alt["occurrences"]}
                for entry in entries:
                    for reference in source_named_references(entry, parsed):
                        target = reference["glyph"]
                        if target == glyph or target in exact_other_leaves:
                            continue
                        named.append({**reference, "entryId": entry["id"],
                                      "sourceId": entry["sourceId"],
                                      "sourcePriorityRank": source_priority_rank(entry["sourceId"]),
                                      "alignment": "unassigned-source-reference-needs-occurrence-review",
                                      "structuralCaution": "parent-radical-already-accounted-for-in-another-branch"
                                      if any(r["number"] == accounting.get("declaredRadicalNumber")
                                             for r in parsed.get("radicalLinks", {}).get(target, []))
                                      and any(o["radicalAlreadyAccountedForOutsideOccurrence"]
                                              for s in accounting["sources"] for o in s["occurrences"]) else None,
                                      "approvedForRuntime": False})
            comparison = compare_source_references(entries, named)
            reviewed_case = reviewed_disagreements.get(glyph)
            reviewed_case = reviewed_case if reviewed_case and key in reviewed_case["componentIds"] else None
            contexts.append({"parentGlyph": glyph, "parentRecords": records_by_glyph[glyph],
                             "exactOccurrences": parent_occurrences,
                             "structuralStatus": "current-bound-occurrence" if parent_occurrences else "index-only-no-validated-occurrence",
                             "dictionaryRadical": parent_radical,
                             "parentDecompositionContextRef": glyph if decomposition_context else None,
                             "bothSourceRadicalAccounting": accounting,
                             "sourceEntryIds": [entry["id"] for entry in entries],
                             "sourcePriority": "howell-over-shuowen-on-conflict",
                             # Retain the existing field as a compatibility alias
                             # for screening; explicit passage review is separate.
                             "hasSourceConflict": comparison["hasSourceReferenceDifference"],
                             "sourceReferenceComparison": comparison,
                             "sourceConflictStatus": "reviewed-historical-account-disagreement" if reviewed_case else
                                 "potential-reference-set-difference" if comparison["hasSourceReferenceDifference"] else
                                 "no-reviewed-conflict-established",
                             "reviewedSourceDisagreementParent": glyph if reviewed_case else None,
                             "unassignedHistoricalReferences": named,
                             "sampleReviewerAssessment": next((c["reviewerContextAssessment"] for c in sample["contexts"]
                                                               if c["parentGlyph"] == glyph), None) if sample else None,
                             "historicalRoleVerified": False})
        historical_count = sum(len(c["unassignedHistoricalReferences"]) for c in contexts)
        if token == "〾":
            status = "source-notation-marker-not-a-lexical-component"
        elif relationships:
            status = "recorded-form-reference-needs-context-review"
        elif historical_count:
            status = "historical-reference-candidates-need-alignment"
        elif sample:
            status = "sample-proposal-needs-source-evidence"
        else:
            status = "context-only-no-related-form-established"
        result.append({"id": key, "token": token, "sourceKind": "babelstone-numbered" if numbered else "unicode",
                       "browserParentCount": len(indexes[key]), "validatedCharactersParentCount": item["parentCount"],
                       "reviewStatus": status, "approvedForRuntime": False, "historicalRoleVerified": False,
                       "lexicalInheritanceAllowed": False,
                       "recordedDescription": definition["description"] if definition else None,
                       "babelstoneDefinition": definition,
                       "standaloneDefinitions": descriptions, "standaloneDictionaryEntries": dictionary_entries,
                       "standaloneEtymologyEntryIds": [e["id"] for e in own_entries],
                       "standaloneStructuralEvidence": evidence["babelstone"]["standaloneRecords"].get(token),
                       "standaloneStructures": parsed.get("structures", {}).get(token, []),
                       "recordedFormReferences": relationships,
                       "otherUnihanFields": [f for f in fields if f["field"] not in VARIANT_FIELDS and f["field"] != "kDefinition"],
                       "sampleProposalId": key if sample else None,
                       "sampleProposedTargets": sample["proposedTargets"] if sample else [],
                       "parentContexts": contexts,
                       "parentRadicalGroups": [{"radicalNumber": n, "heading": radical_headings.get(n), "parents": sorted(g),
                                                "evidenceClass": "parent-dictionary-indexing-only"}
                                               for n, g in sorted(radical_groups.items())],
                       "radicalHeadingAndFormUsage": radical_usage.get(key, []),
                       "unresolvedReason": None if relationships or historical_count else
                           "No source-bound standard-form relationship established; retained exact host/structure/dictionary context is not an identity claim."})
    if {r["id"] for r in result} != set(indexes):
        raise ValueError("Incomplete graphical browser review")
    summary = {"reviewedComponents": len(result),
               "reviewedNumbered": sum(r["sourceKind"] == "babelstone-numbered" for r in result),
               "reviewedUnicode": sum(r["sourceKind"] == "unicode" for r in result),
               "byReviewStatus": dict(sorted(Counter(r["reviewStatus"] for r in result).items())),
               "withRecordedFormReferences": sum(bool(r["recordedFormReferences"]) for r in result),
               "withHistoricalReferenceCandidates": sum(any(c["unassignedHistoricalReferences"] for c in r["parentContexts"]) for r in result),
               "withParentSourceContext": sum(any(c["sourceEntryIds"] for c in r["parentContexts"]) for r in result),
               "withParentDictionaryRadicals": sum(bool(r["parentRadicalGroups"]) for r in result),
               "usedByRecordedRadicalHeadingsOrForms": sum(bool(r["radicalHeadingAndFormUsage"]) for r in result),
               "withBothSourceDecompositionContext": sum(any(c["parentDecompositionContextRef"] and
                    parsed["parentDecompositions"][c["parentGlyph"]]["hanzi"]["tree"] and
                    parsed["parentDecompositions"][c["parentGlyph"]]["babelstone"] for c in r["parentContexts"]) for r in result),
               "withRadicalAccountedForInAnotherBranch": sum(any(o["radicalAlreadyAccountedForOutsideOccurrence"]
                    for c in r["parentContexts"] for s in c["bothSourceRadicalAccounting"]["sources"]
                    for o in s["occurrences"]) for r in result),
               "unicodeWithStandaloneDefinition": sum(bool(r["standaloneDefinitions"]) for r in result),
               "unicodeWithStandaloneDictionaryEntry": sum(bool(r["standaloneDictionaryEntries"]) for r in result),
               "unicodeWithStandaloneEtymology": sum(bool(r["standaloneEtymologyEntryIds"]) for r in result),
               "unicodeWithRecordedStructure": sum(bool(r["standaloneStructuralEvidence"]) for r in result),
               "numberedWithSourceSubstitution": sum(bool(r["babelstoneDefinition"] and r["babelstoneDefinition"]["suggestedSubstitution"]) for r in result),
               "browserPartParentPairs": sum(r["browserParentCount"] for r in result),
               "unicodeFrequencyTiers": {
                   label: {"components": len(selected), "partParentPairs": sum(r["browserParentCount"] for r in selected)}
                   for label, selected in [("5-plus", [r for r in result if r["sourceKind"] == "unicode" and r["browserParentCount"] >= 5]),
                                           ("2-4", [r for r in result if r["sourceKind"] == "unicode" and 2 <= r["browserParentCount"] <= 4]),
                                           ("1", [r for r in result if r["sourceKind"] == "unicode" and r["browserParentCount"] == 1])]},
               "approvedRuntimeRelationships": 0}
    flagged = [(r["id"], c) for r in result for c in r["parentContexts"] if c["hasSourceConflict"]]
    comparison_summary = {
        "sourcePriority": "howell-over-shuowen-on-conflict",
        "screeningComponentParentContexts": len(flagged),
        "screeningUniqueParents": len({c["parentGlyph"] for _, c in flagged}),
        "screeningComponents": len({key for key, _ in flagged}),
        "reviewedDisagreementParents": len(reviewed_disagreements),
        "reviewedDisagreementComponents": len({key for case in reviewed_disagreements.values() for key in case["componentIds"]}),
        "screeningMeaning": "Unequal nonempty unassigned-reference sets; neither a proven historical conflict nor an exhaustive conflict detector.",
        "inputFile": CONFLICT_REVIEWS, "assessment": conflict_input.get("assessment"),
        "reviewedCases": list(reviewed_disagreements.values()),
        "unreviewedAccountsRetained": True, "historicalRoleVerified": False,
    }
    summary["sourceConflicts"] = {key: value for key, value in comparison_summary.items()
                                  if key.startswith("screening") and isinstance(value, int) or key.startswith("reviewedDisagreement")}
    return result, dict(sorted(source_entries.items())), summary, comparison_summary


def complete_markdown(components, summary, comparisons):
    lines = ["", "## Complete graphical-component review", "",
             f"All **{summary['reviewedComponents']} browser-index components** are included: **{summary['reviewedNumbered']} BabelStone + {summary['reviewedUnicode']} Unicode**. The earlier 30 proposals remain a separately attributed sample; they are not the limit of this review.", "",
             "Each row below links to exact source evidence in `fullComponentReview` in the candidate JSON. `relationshipSourceEntries` keeps original parent/standalone source texts, individual IDs, locators, shard hashes, notices and separate English-draft metadata. Standalone headword accounts are never inherited as the origin of a component occurrence.", "",
             "| Evidence available | Components |", "| --- | ---: |",
             f"| Recorded form-reference fields / source substitutions | {summary['withRecordedFormReferences']} |",
             f"| Historical composition reference candidates (alignment unreviewed) | {summary['withHistoricalReferenceCandidates']} |",
             f"| Exact parent etymology source context | {summary['withParentSourceContext']} |",
             f"| Recorded parent dictionary radical assignments | {summary['withParentDictionaryRadicals']} |",
             f"| Exact use in recorded radical headings or family forms | {summary['usedByRecordedRadicalHeadingsOrForms']} |",
             f"| Both Hanzi and BabelStone parent decomposition context | {summary['withBothSourceDecompositionContext']} |",
             f"| Declared radical already recorded in another branch (at least one context) | {summary['withRadicalAccountedForInAnotherBranch']} |",
             f"| Unicode standalone definitions | {summary['unicodeWithStandaloneDefinition']} |",
             f"| Unicode standalone CC-CEDICT entries | {summary['unicodeWithStandaloneDictionaryEntry']} |",
             f"| Unicode standalone historical headwords | {summary['unicodeWithStandaloneEtymology']} |",
             f"| Unicode source-authored standalone IDS records | {summary['unicodeWithRecordedStructure']} |",
             f"| Numbered parts with source-authored substitution expressions | {summary['numberedWithSourceSubstitution']} |", "",
             "These evidence counts overlap. A parent article is context, not a component explanation. Named elements are extracted only as screening leads from Howell's first recognized composition or original Shuowen 从/從 clauses; none is automatically assigned to a modern graphical leaf, even when both sources name it. Howell carries higher priority than Shuowen when the two sources conflict, while both conflicting accounts remain retained for review. Source qualifiers, alternatives and contradictory reviewer contexts remain separate.", "",
             "Parent radical groups come from exact Unihan kRSUnicode assignments, with original catalogue rows retained alongside them. Radical heading/form usage requires the exact component token in a current bound direct-G tree and retains family/form keys. Neither grouping establishes that the component is that radical or inherits its meaning, pronunciation or history.", "",
             "`parentDecompositionContexts` preserves each parent's recorded Hanzi tree alongside each independent bound BabelStone direct-G tree. Nodes retain exact paths, nearest component owners and contextual radical identities from the existing shared adapters. Per-component accounting distinguishes a radical within the selected occurrence, in an enclosing radical branch, and already present in another (possibly nested) branch. If the selected token is absent from one source, that source stays unmatched; unknown slots are not assigned to it. A radical already used elsewhere is flagged on historical source references and never used to identify the leftover part by elimination.", "",
             f"The full browser-index scope contains {summary['browserPartParentPairs']} part-parent pairs, including index-only/other-library parents. The separate 1,191-pair current Characters-tree audit remains unchanged. The expansion handoff's 49 + 99 + 214 Unicode tier counts sum to 362, not 353; the generated tiers below replace those estimates.", "",
             "| Unicode browser frequency tier | Components | Part-parent pairs |", "| --- | ---: | ---: |",
             *[f"| {label} | {counts['components']} | {counts['partParentPairs']} |" for label, counts in summary['unicodeFrequencyTiers'].items()], "",
             "BabelStone substitution expressions are sometimes approximate; 33 expressions must not be reported as 33 equivalent Unicode characters. Semantic variants, specialized variants and simplified/traditional variants retain their distinct property types. kSpoofingVariant is kept as a non-identity field. 〾 is a source variation indicator, recorded as notation rather than a lexical component.", "",
             "### Howell priority and source disagreements", "",
             "Howell has higher priority for conflicting historical interpretations. Both accounts remain separately attributed and unreviewed; this preference does not override exact Unicode identities, dictionary radicals, lexical readings, recorded IDS or stroke geometry. Howell remains the preferred account even when its parser supplies no residual reference; an empty extraction is not permission to promote Shuowen's remaining token.", "",
             f"The automated screening flags **{comparisons['screeningUniqueParents']} parent characters** across **{comparisons['screeningComponents']} components** ({comparisons['screeningComponentParentContexts']} component-parent contexts). `hasSourceConflict` retains its existing screening meaning: two unequal, nonempty unassigned-reference sets. This can reflect granularity, synonyms or omitted parsing, so it is not a count of established historical conflicts. Matching or missing reference sets also do not rule out an account disagreement.", "",
             f"A separate, [source-bound passage review](../{CONFLICT_REVIEWS}) documents **{comparisons['reviewedDisagreementParents']} historical-account disagreements** across {comparisons['reviewedDisagreementComponents']} components. These are reviewed differences between the recorded accounts, not scholarly verification of either account; historical stages can differ. The list is not an exhaustive manual review of all flagged parents.", "",
             "| Parent | Relevant parts | Howell, preferred | Shuowen, retained |", "| --- | --- | --- | --- |"]
    for case in comparisons["reviewedCases"]:
        lines.append(f"| {case['parentGlyph']} | {', '.join(case['componentIds'])} | {case['howellAccount']} | {case['shuowenAccount']} |")
    lines += ["", "### Disjoint review outcomes", "", "| Review outcome | Components |", "| --- | ---: |"]
    for status, count in summary["byReviewStatus"].items():
        lines.append(f"| {status} | {count} |")
    lines += ["", "### All components", "",
              "References in this table are recorded variants, graphical substitution expressions, or explicitly unaligned historical screening leads. They are not approved equivalents. Definitions and full original source passages remain in the JSON.", "",
              "| Component | Browser parents | Recorded references / historical leads | Parent radical families | Review outcome |",
              "| --- | ---: | --- | --- | --- |"]
    for component in components:
        references = [r.get("target", r.get("expression", "")) for r in component["recordedFormReferences"]]
        if not references:
            references = list(dict.fromkeys(r["glyph"] for c in component["parentContexts"] for r in c["unassignedHistoricalReferences"]))
        if not references:
            references = [t["glyph"] for t in component["sampleProposedTargets"]]
        reference_text = ", ".join(references[:10]) or "No related form established"
        if len(references) > 10:
            reference_text += f" (+{len(references) - 10} in JSON)"
        families = ", ".join(str(g["radicalNumber"]) for g in component["parentRadicalGroups"]) or "—"
        lines.append(f"| {component['id']} {component['token']} | {component['browserParentCount']} | {reference_text} | {families} | {component['reviewStatus']} |")
    return "\n".join(lines) + "\n"
