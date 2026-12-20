# Sound part and meaning part on character cards

## Goal
On a character's detail card, the facts row (Radical, Stroke count, Frequency) gains one new fact that names which part of the character hints at its sound and which part hints at its meaning, for example on 清:

```text
Radical        Stroke count   Sound and meaning parts        Frequency
#85 水 water    11             Sound 青 qīng 🔊 · Meaning 水    ...
```

This is the first step of the phonetic + semantic material. The reverse view on component cards ("gives the sound in 清 晴 情 请") is a later step and is not part of this plan.

## What I found in the existing data
Checked against the etymology notes already in the app (no new outside source needed for this step):

- 6,004 characters have their own Howell or Shuowen note.
- 4,995 of them have a plain sound-part statement in at least one source:
  - Howell marks the sound-and-meaning part with `#` in a two-part formula (`青# + 水`): 3,965 characters.
  - Shuowen uses the fixed formula 从水青聲 (meaning part, then sound part): 3,314 characters, plus 136 "abbreviated sound part" (省聲) cases.
- Where both sources speak, they name the same sound part for 2,167 characters and different ones for 249 (often an older or variant shape of the same part, e.g. 傍: 旁 vs 㫄).
- Simplified characters such as 请, 刚, 妈 have no note of their own; the note belongs to 請, 剛, 媽.
- The sources name the full form of the meaning part (水, 刀, 心, 言), while the character is drawn with the side form (氵, 刂, 忄, 讠).

## What will be shown
- One new fact, "Sound and meaning parts", on Characters detail cards only, placed after Stroke count. It is hidden when no source states it; no "Not recorded" filler.
- Sound part: the hanzi as a clickable tile (opens its exact card), with its recorded pinyin and speaker, using the same inline reference the Etymology tab already uses.
- Meaning part: the hanzi as written in the source (水, not 氵), clickable the same way, with the short gloss the source gives when there is one.
- Howell comes first when both sources exist (the project's existing Howell priority). When Shuowen names a different sound part, it is shown as a second line labelled with its source, never merged.
- Simplified characters use the Traditional form's note only for verified one-to-one pairs (the rule the Etymology tab already applies), with the same "from 請" attribution.
- An (i) hint beside the label, in sentence case, explains: these roles come from historical sources and describe how the character was built, the modern sound may have drifted (静 jìng with 青 qīng), and in Howell's notes the sound part also carries meaning. Licence and credit text stays in Preferences only.
- Shuowen's 省聲 cases are labelled "abbreviated sound part".

## What will not be done
- No roles are guessed from the drawn decomposition, the dictionary radical, or matching pinyin. A character without a source statement shows nothing.
- No change to catalogue records, meanings, readings, decomposition trees or stroke data.
- Howell notes with more than two parts or more than one `#`, and Shuowen's "亦聲" wording (about 280 notes together), stay out of this first step and remain readable in the Etymology tab.
- No grid-card, hint-card, Practice or component-card changes yet.

## Steps
1. Add a small reader that takes one character's existing notes and returns the stated sound part and meaning part per source, or nothing. Howell uses the existing notation parser; Shuowen uses only the fixed 从…聲 formula on the original Chinese text.
2. Add tests with the owner's examples: 清, 情, 晴, 河, 想, 判, 刻, 跑 (Howell only), 请 → 請, a disagreement case (傍), an abbreviated case, and characters that must show nothing (multi-part notes, no note).
3. Add the fact to the Characters facts row, loading the note lazily like the Etymology tab so the card opens as fast as before and the row does not jump when it arrives.
4. Check in the running app on 清, 请, 跑, 傍 and a character without notes, at wide and narrow widths, including the facts row wrapping.
5. Update the saved reminder: step one done, component-card reverse view still open.

## Technical details
- New `src/lib/phonetic-semantic.ts` (pure, browser-safe): `howellRoles(text)` built on `howellPresentation` / `howellInline` from `howell-structure.ts` (first composition block, exactly two parts, exactly one hanzi-attached `#`); `shuowenRoles(text)` with a strict regex for `从X[，]Y(省)?聲`; `soundMeaningParts(view)` combining them per source with source IDs kept.
- Data comes through `resolveEtymology` / `inheritableCounterpart` in `src/lib/etymology.ts`; no regeneration of `public/data/etymology`, no new sidecar. A generated reverse index is deferred to the component-card step.
- UI: new commented component rendered inside `metadataDetails` in `characters-page.tsx` for `kind === 'Characters'`; reuses `DetailExampleReference`-style inline tiles, `SourceInfo` for the hint and existing `.catalog-facts` / `.catalog-rank-label` classes; top-aligned like other plain facts.
- Hidden in Recall, like other answer-revealing detail content.

## Optional ideas
- "亦聲" and multi-part Howell notes in a second pass.
- A small tag on the Decomposition tab rows ("sound" / "meaning") once the mapping from 水 to the drawn 氵 is settled.
- Phonetic families on component cards and a Sound chart link for the sound part.
