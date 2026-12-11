"""Pass-only selection, preserved lexical/source identities and replay protection."""
import copy
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from vocabulary_store import read_vocabulary, write_vocabulary

spec = importlib.util.spec_from_file_location("import_word_examples", Path(__file__).with_name("import-tatoeba-word-examples.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class WordExampleImportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.baseline, cls.reviewed, cls.batch, cls.review = module.load_inputs()
        cls.new = module.make_new_examples(cls.batch, cls.review)
        cls.current = read_vocabulary()
        cls.before = copy.deepcopy(cls.current)
        baseline_by_id = {e["id"]: e for e in cls.baseline}
        for entry in cls.before["entries"]:
            if entry["id"] in baseline_by_id:
                entry["examples"] = copy.deepcopy(baseline_by_id[entry["id"]]["examples"])
            entry["examples"] = [x for x in entry["examples"] if x["id"] not in cls.new]
        cls.updated = module.apply_selection(cls.before, cls.baseline, cls.reviewed, cls.batch, cls.review, cls.new)

    def test_exact_published_selection_and_idempotence(self):
        self.assertEqual(self.updated, self.current)
        self.assertEqual(module.apply_selection(self.updated, self.baseline, self.reviewed, self.batch, self.review, self.new), self.updated)
        examples = {x["id"]: x for e in self.updated["entries"] for x in e["examples"]}
        self.assertEqual(sum(r["reviewer_status"] == "Pass" for r in self.reviewed), 574)
        for row in self.reviewed:
            self.assertEqual(row["id"] in examples, row["reviewer_status"] == "Pass")
        self.assertEqual(len(self.new), 60)
        self.assertEqual(sum(x.get("linguisticSource") == "tatoeba" for x in examples.values()), 1079)

    def test_lexical_fields_audio_and_unrelated_examples_stay_exact(self):
        for before, after in zip(self.before["entries"], self.updated["entries"]):
            self.assertEqual({k: v for k, v in before.items() if k != "examples"}, {k: v for k, v in after.items() if k != "examples"})
            other = lambda e: [x for x in e["examples"] if x.get("linguisticSource") != "tatoeba"]
            self.assertEqual(other(before), other(after))
        self.assertEqual(len(self.before["entries"]), len(self.updated["entries"]))

    def test_retained_historical_text_pinyin_and_attachments_unchanged(self):
        current = {x["id"]: x for e in self.updated["entries"] for x in e["examples"]}
        for entry in self.baseline:
            for old in entry["examples"]:
                if old["id"] not in current or old.get("linguisticSource") != "tatoeba":
                    continue
                new = current[old["id"]]
                for key in old.keys() - {"notes", "reviewStatus", "sourceReference"}:
                    self.assertEqual(new[key], old[key])
                self.assertEqual({k: v for k, v in new["sourceReference"].items() if k != "review"}, old["sourceReference"])
                self.assertEqual(new["reviewStatus"], "ai_review_pass")

    def test_new_examples_keep_exact_direct_pair_and_no_recordings(self):
        for candidate in self.batch["candidates"]:
            identity = candidate["id"]
            self.assertEqual(identity in self.new, self.review["decisions"][identity]["status"] == "Pass")
            if identity not in self.new:
                continue
            example = self.new[identity]
            self.assertEqual(example["simplified"], candidate["chinese"]["text"])
            self.assertEqual(example["english"], candidate["english"]["text"])
            self.assertEqual(example["sourceReference"]["chinese"]["id"], candidate["chinese"]["id"])
            self.assertEqual(example["sourceReference"]["english"]["id"], candidate["english"]["id"])
            self.assertIsNone(example["audio"])
            self.assertEqual("".join(t["text"] for t in example["tokens"]), example["simplified"])
            self.assertTrue(all(t["pinyin"] for t in example["tokens"] if t["kind"] == "hanzi"))
            self.assertFalse(example["sourceReference"]["review"]["spokenOriginVerified"])

    def test_changed_target_and_changed_candidate_fail_closed(self):
        changed = copy.deepcopy(self.before)
        identity = self.baseline[0]["id"]
        next(e for e in changed["entries"] if e["id"] == identity)["pinyinDisplay"] = "changed"
        with self.assertRaisesRegex(ValueError, "Changed historical target"):
            module.apply_selection(changed, self.baseline, self.reviewed, self.batch, self.review, self.new)
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "batch.json"
            path.write_bytes(module.BATCH.read_bytes() + b" ")
            with patch.object(module, "BATCH", path):
                with self.assertRaisesRegex(ValueError, "Changed candidate batch checksum"):
                    module.load_inputs()

    def test_python_writer_preserves_auxiliary_sidecars(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            sidecar = folder / "variant-glosses.json"
            sidecar.write_bytes(b'{"preserve":"exact bytes"}\r\n')
            stale = folder / "level-99.json"
            stale.write_bytes(b'[]')
            write_vocabulary({"categories": [], "entries": [{"id": "a", "hskLevel": 1}]}, folder)
            self.assertEqual(sidecar.read_bytes(), b'{"preserve":"exact bytes"}\r\n')
            self.assertFalse(stale.exists())

    def test_outputs_and_public_mirrors_are_current(self):
        updated, outputs, audit = module.generate(self.current)
        self.assertEqual(updated, self.current)
        # The 24 original HSK gaps remain distinct from newly imported unlevelled
        # dictionary words, which intentionally await the next example review.
        self.assertEqual(sum(not e["examples"] and e.get("hskLevel") is not None for e in self.current["entries"] if e.get("entryKind") == "word"), 24)
        self.assertEqual(len(audit["wordsWithoutExamples"]), sum(not e["examples"] for e in self.current["entries"] if e.get("entryKind") == "word"))
        for path, raw in outputs.items():
            self.assertEqual(path.read_bytes(), raw)
        index = json.loads((module.ROOT / 'src/data/vocabulary/index.json').read_bytes())
        for part in index["parts"]:
            self.assertEqual((module.ROOT / 'src/data/vocabulary' / part).read_bytes(), (module.ROOT / 'public/data/vocabulary' / part).read_bytes())


if __name__ == "__main__":
    unittest.main()
