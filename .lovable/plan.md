# Collections: import/export, custom collections, bookmark target, Flashcards

## What you get

1. A new **Collections** page where every collection can be exported to its own JSON file and JSON files can be imported.
2. Custom collections you create, rename and delete; the built-in **Default** collection (today's bookmarks) always exists and is always listed first.
3. A preview of the selected collection's cards, grouped by type like the "In a …" sections.
4. When more than one collection exists, the bookmark opens a small menu to pick the target collection(s); with only Default it stays a one-click toggle as today.
5. Flashcards lets you choose Default or any other collection.
6. Collections are remembered in this browser (your choice), so they survive reloads; JSON files move them between devices.

## Current state (checked)

- Bookmarks are one flat list of exact record IDs held only in memory in the shared workspace, so they are lost on reload.
- Flashcards already offers a "Saved" choice beside "Course" in its Collections row, built from that list.
- Libraries, Drawing game, small cards and missed-round review all read the same list and use the shared bookmark buttons.

## Build steps

1. **Collection store**
   - Replace the single list with a set of collections: `{ id, name, itemIds[], createdAt, updatedAt }`, Default with a fixed id and first position.
   - Remember them in this browser; restore after load so the first paint is unaffected.
   - Keep today's meaning of "saved": everything that reads bookmarks (Saved-only filters, counts, Drawing game, missed-round bookmarking) keeps working against **Default**, unchanged.

2. **JSON file format (one file per collection)**
   - `{ format: "mandarin-tutor-collection", version: 1, name, exportedAt, items: [{ id, kind, hanzi }] }`.
   - `id` is the exact record ID (including family-qualified radical variants); `kind` and `hanzi` are for readability and for reporting items that cannot be matched.
   - Import validates the format, matches items only by exact ID (never by shape or text), and reports how many were added and how many were not found. Unmatched items are kept in the collection so a later data load or re-export does not lose them.
   - On a name clash the import dialog asks: merge into the existing collection, replace it, or import as a new copy. Importing into Default merges unless you choose replace.

3. **Collections page** (`/collections`, listed in the menu under Practice next to the games)
   - Left: collection list (Default first) with item counts, **New collection**, and per collection Rename / Export JSON / Delete (Default cannot be renamed or deleted, only cleared).
   - Top actions: **Import JSON** (one or several files at once) and **Export all** (one file per collection).
   - Right: preview of the selected collection in sections — Words, Phrases, Idioms, Characters, Components, Radicals, Strokes — each using the existing small grid cards with their bookmark and Details chevron; empty sections hidden; an empty collection shows the usual full-colour "nothing here" note.
   - Selected collection lives in the URL so Back/forward restore it. Narrow screens stack the list above the preview.

4. **Bookmark target menu**
   - One shared bookmark control used everywhere (grid cards, List rows, small cards, detail cards, game result rows).
   - Only Default exists: single click toggles, exactly as now.
   - Several collections: click opens a menu listing Default first, then the others, each with a tick showing whether this record is in it; ticking adds, unticking removes. The icon shows filled when the record is in any collection.

5. **Flashcards**
   - The existing "Saved" choice becomes a collection picker: Default first, then the other collections; the choice is kept in the URL like the other game settings. Old "Saved" links open Default.

6. **Checks**
   - Tests for: Default always first and undeletable, export → import round trip keeps exact IDs, unknown IDs are reported and preserved, merge vs replace, bookmark menu appears only with several collections, Flashcards deck comes from the chosen collection.
   - Browser check of the page at wide and narrow widths, a real file download and re-import, and persistence across a reload.

## Technical details

- New `src/lib/collections.ts` (types, validation, import/export, storage key `tutor-collections`, versioned) with tests; `workspace.tsx` exposes `collections`, `saved` (= Default's ids, for existing callers), `toggleSaved(id, collectionId?)`, and create/rename/delete/import actions.
- Storage is read in an effect after mount (SSR-safe), mirroring how preferences are restored.
- Export uses a client-side Blob download following the in-app download skill; import uses a file input with `FileReader`, size-capped and schema-checked before anything is stored.
- New route `src/routes/collections.tsx` with `validateSearch` for `collection`; new `collections-page.tsx` reusing `WordSmallCard`, `CharacterSmallCard`, `DetailSheet` navigation, shared close/select/filter components and `library-page` spacing.
- Bookmark menu built on the existing Popover/menu components inside `RailBookmark`/`TileBookmark`, so no surface gets its own variant.
- Flashcards: `category=Saved` gains an optional `savedCollection` search param; `poolFor` receives the chosen collection's ids.
- Memory files updated: bookmarks are no longer session-only; Default-first rule; bookmark menu rule.

## Not included (say if you want them)

- Drawing game collection choice (it keeps using Default).
- "Saved only" filters in Glyphs/Vocabulary choosing a collection (they keep using Default).
- Syncing collections to an account across devices.
