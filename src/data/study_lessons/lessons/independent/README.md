# Independent lessons

`CHARACTER_LESSON_CI/` and `CHARACTER_LESSON_YI/` contain the supplied lessons for
次 and 以. Each directory keeps canonical JSON, HTML, Markdown and `report.md`.
`src/lib/lessons.ts` loads the JSON; the companions and reports are offline references.

`python scripts/import-lessons-v3.6.1.py [--write]` validates and copies these
files from the current Other Lessons package. The current package adds eleven three-line constructions across the two lessons;
lesson, construction and checkpoint IDs are preserved.
The lessons remain independent of course placement.

`GRAMMAR_LESSON_MEASURE_WORDS/` is written in this project and installed from its own
[package](../../../../../importer/data/lessons/README.md) with the same four files. To change
it, edit and run `scripts/build-measure-words-lesson.py`, update the checksum in
`scripts/import-lesson-measure-words.py`, then run that importer with `--write`
(both need `jsonschema`). Do not edit the installed files.

`GRAMMAR_LESSON_TIME_AND_DATES/` is also written in this project. Edit and rerun
`scripts/build-time-and-dates-lesson.py` (needs `jsonschema`); it validates the lesson and
regenerates the lesson cards, summaries, character references and public copies.

See the [source guide](../../../../../importer/data/lessons/README.md) and
[import audit](../../../../../reports/lessons-3.6.1-import.json).

`pattern_pseudo_translation` is optional on constructions even though the format
version remains `mandarin-character-lesson/3.2.0`. Read the field by presence.
