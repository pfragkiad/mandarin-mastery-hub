# Pinyin character coverage

The character library has **12438** selectable entries. Of **223** previously empty exact sounds, **24** now have a character example (20 new records and two existing-character reading supplements).

| Sound | Exact character examples |
| --- | --- |
| an2 | 䜙 án, 儑 án |
| biao2 | 嫑 biáo |
| chai3 | 茝 chǎi |
| chuai2 | 膗 chuái |
| chui4 | 龡 chuì |
| eng1 | 鞥 ēng |
| fou2 | 紑 fóu, 芣 fóu |
| ha4 | 哈 hà |
| hai5 | 嚡 hai |
| hou1 | 齁 hōu, 𩙡 hōu |
| mang1 | 牤 māng, 𩛲 māng |
| nang4 | 齉 nàng |
| nie2 | 苶 nié |
| nuo3 | 㛂 nuǒ |
| qia2 | 拤 qiá |
| rang1 | 嚷 rāng |
| reng4 | 芿 rèng |
| ruan2 | 堧 ruán |
| run2 | 犉 rún |
| ruo2 | 挼 ruó |
| teng1 | 熥 tēng |
| xin3 | 伈 xǐn |
| zui1 | 厜 zuī, 嗺 zuī, 脧 zuī |
| zuo5 | 咗 zuo |

**1** tone 1–4 gap remains: gang2. No supported gáng character was found; the imported inventory is preserved rather than silently corrected.

**198** neutral-tone entries remain without character examples in the catalogue. Many originate in word contexts; independent character-reading and sense/context evidence must be reviewed before import. The broader [missing-pronunciation audit](missing-pronunciation-corrections.md) records Unihan candidates separately. The JSON lists every remaining sound.

齉 is recorded as nàng, 36 strokes, dictionary radical 鼻 #209, with its own sourced English. Its exact Sound chart recording is reused with source/speaker/license. New records have no supplied writing geometry; none is inferred.

Rare-glyph font coverage is recorded for the existing Kai, Serif and Sans styles. A small original-WenKai web subset fills Kai gaps, while the two Noto styles reuse recorded Google text subsets. Exact unicode ranges load these fonts only when needed; no font outlines become handwriting geometry.

All previous character tuples/order, existing dictionary reviews (except the explicitly extended 哈 review), source trees, radical identities and corpus measurements remain preserved. The 哈 hà and 嚷 rāng additions retain explicit compound/historical restrictions from their exact Han Dian character entries. No word readings were split into new character readings.

[Frozen selection, source provenance and regeneration](../importer/data/pinyin-character-coverage/README.md).

Generate/check: `node scripts/audit-pinyin-character-coverage.mjs --write` / `--check`.
