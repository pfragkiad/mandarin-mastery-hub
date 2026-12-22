# Missing character usage audit

Exact single-codepoint CJK unified/compatibility ideograph headwords in the pinned 2026-11-24 CC-CEDICT export; distinct script forms count separately. No normalization, inferred readings, lexical inheritance or catalogue changes.

CC-CEDICT readings/glosses: MDBG and community contributors, based on CEDICT by Paul Denisowski, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); [source](https://www.mdbg.net/chinese/dictionary?page=cedict). Other source text retains its individual upstream notices.

- CC-CEDICT Han forms: **14,376**.
- Missing from Characters: **3,437**; **26** already have another glyph-section record.
- Entirely absent from glyph sections: **3,411**.
- Of those, **495** occur in the scanned app references; **1,381** have some shipped evidence, including unused source headwords.

- **1 priority gaps** occur in Vocabulary/Idiom headwords, lesson/sentence content, parsed direct-G breakdowns or routed source-only etymology headwords. Narrative mentions remain a separate follow-up pool.

## Where the entirely absent forms occur

Counts overlap. A text mention is not a recorded lexical identity or proof that a particular UI renders that field. Navigable etymology means an existing selectable exact-headword Characters target or an indexed source-only headword; Advanced/collapsed text can still be hidden. Shipped headwords can be unreachable through the current index. Graphical membership never establishes etymology or stroke bindings.

| Evidence | Unique missing forms |
| --- | ---: |
| Own Howell/Shuowen source headword in shipped shards | 1,231 |
| Source-only headword routed by the etymology index | 1 |
| Mention in original Howell/Shuowen text | 824 |
| Mention in a Shuowen English draft | 381 |
| Mention in original notes of a navigable etymology headword | 417 |
| Mention in an English draft of a navigable etymology headword | 131 |
| Recorded related-form suggestion | 1 |
| Exact part in a recorded Make Me a Hanzi tree | 0 |
| Exact token in an exported current direct-G tree | 0 |
| Character in a Vocabulary word/phrase headword | 0 |
| Character in a Vocabulary example's Chinese text | 0 |
| Mention in Vocabulary meanings/notes | 0 |
| Character in an Idioms headword | 0 |
| Occurrence in an active lesson JSON string | 0 |
| Occurrence in supplemental character sentence text | 0 |
| Mention in recorded/reviewed catalogue meanings | 72 |
| Occurrence in runtime script-association data | 22 |
| Exact recorded radical family form or alias | 0 |
| Mention in numbered-component source descriptions | 1 |
| Occurrence in other small src/data JSON content | 1 |

## Direct learner-content and breakdown gaps

These are exact code points, not substitute forms. Source-only traditional/orthographic variants stay separate identities. Dictionary readings below remain numeric source notation, not newly approved app readings.

### Character in a Vocabulary word/phrase headword (0)

| Missing glyph | CC-CEDICT reading(s) | First recorded use |
| --- | --- | --- |

### Character in an Idioms headword (0)

| Missing glyph | CC-CEDICT reading(s) | First recorded use |
| --- | --- | --- |

### Exact token in an exported current direct-G tree (0)

| Missing glyph | CC-CEDICT reading(s) | First recorded use |
| --- | --- | --- |

### Routed source-only etymology headwords

**1** exact forms already route to their own attributed source notes without a catalogue record:

搵

## Corpus-ranked characters absent from the catalogue

This comparison uses all exact source keys, independently of the CC-CEDICT headword universe above. The complete [frequency-gap CSV](missing-character-usage-frequency.csv) preserves each source rank/count separately.

| Source | Recorded forms | Missing from Characters | Absent from all glyph sections | Absent with CC-CEDICT headword |
| --- | ---: | ---: | ---: | ---: |
| written | 7,753 | 2 | 0 | 0 |
| subtlex | 5,936 | 4 | 0 | 0 |
| chipola | 4,613 | 0 | 0 | 0 |

**0 unique forms** are entirely absent; 0 occur in both spoken sources. 0 have CC-CEDICT headwords; **0** were outside the earlier dictionary-only scope.

Written mirrors only the supplied existing Jun Da subset, not the complete upstream list. Spoken tables preserve all exact recorded source characters; competition ranks/ties are unchanged. Corpus occurrence does not establish Mandarin lexical identity. Forms without a CC-CEDICT headword were outside the original usage-audit universe; no absence of other app references is inferred.

The independent spoken-source importer check verifies exact pinned source checksums and runtime table reproduction: `python scripts/import-character-frequency-sources.py --check`.


## Etymology source headwords without catalogue entries

**1,231** missing forms own source entries in the shipped shards. Only those in `sourceHeadwords` are routed as source-only variants; other headwords are stored source coverage, not currently selectable records.

㠀㥏㥦㩜㮚㯳㱾㷭㼝䅵䈰䒗䗥䞓䟆䠶䫏䲔䳘仚伀伋伭伹佸佺侂侅侘侚侜侹俁俤俴倃倢倶偁偓偟偫偸傓傔傞傮僄僩儁儗儜儦儳儹凅凥凴刌刓刜刲刵剉剗剟剸劀劒劖勍勑勣勩匴卲厎厞呝呪呰咈咷咺哢哤唊唶唹啀啅啍啗喣喤喭喰嗀嗃嗛嗹嗻嗿嘑嘒嘫嘷噀噉噞噭噳嚚嚭嚵坰坱坿垎垗垜垝埆埦堨塓塙塼塿墝墦壎壒壔壼妭妵妸姁姅姞姱姶姸姺姽娀娒娸娿婐婤婥婬媄媅媟媢媮媰媻嫄嫈嫙嫺嬬嬾嬿孅孼宂宍寀寁寎寑寔寖寪尒尟尠尩尲屝岨崚嵎嵾嶔嶞嶨嶮巇巉巓帗帟帣帬幋幏幑幦幩幭幰庉庱廏廕廞廻弢弨弸彉徧怗怚怞恉恔恟悁悆悑惄惎惏惔惷愃愓愙愬愯愼慁慅慆慽憀憃憖憙憪憯憸憺懆懱懽戁戄扐扤抈抌抶挶捄捥捼掍掤掫揕揗揜搉搢搣搥搨搯搰搳搵摛摦摲摴撚撝撢擩攈攐攩攷攺攽敂敇敎敓敳敹敿斄斞斠旣旤昄昒昪昳晄晛晞晢晩晻暍曀曈曓曨杕杗杝杸枌枏枲枴枻柅柤柮柶柷栘栞栟栫栭栵桋桯桹梐梜梠梡梲棁棃棨棪棫棬棳椄椳椵椷椸楀楅楋楎楢楥楬楰榰榼榾槢槥槩槮槹槾樕樠樲樻樿橁橃橎橚橜橧橿檇檍檟櫌櫜櫺欑欙欛欵歈歜歫歾殀殠殣殨毈毘毾氷汋汎汚汭汳汷沄沴泑泒泜泝泲洊洏洭洺洿浡浤涒涘涶淊淜淟渟渨湅湝湩湳溠溳溼滃滍滫漷漹潎潏潕潝潠澂澒澣澨澬澼濈濔濩瀁瀌瀞瀱瀳灉灒灥灺炘炟炰焄焆焠煁煇煗煠熛熯燀燐燗燽爓爗爟爤牂牄牏牓牣牷牻牼犺狘猈獀獏獘獢獧獱獳玅玒玕玘玤玦玭玼珇珌珛珝珣琀琖琠琤琫瑀瑂瑑瑲璅璊璘璠璡璥璪璫璬璱璵瓘瓛瓧瓬瓰瓱瓵瓸甃甿畤畷疢疧痁痎痏痡痳痵瘉瘏瘚瘨癅癈癪皜盉盌盦盩盬盭盻眂眅眊眕眣眴睅睆睊睍睒睟瞤瞫瞹矉矔矠砠砢硜硻硾碝碞碪碬磛磻礐礧礿祅祏祔祫祲禂禔禖禠禨禫秏秔秠秬稊稌稛稬稭穅穊穟穠穧穮穽窊窋窌窓窞窴窵竁竚竡笐笭笯筤筥筩筭筰箑箒箘箛箯箾篨篰簁簒簜簠簬籒籓籔籢籣籧籫籯籵籹粃粔粨粺粻糒糱紃紘紞紟紾絁絅絖絣絪絰絶綅綌綎綝綥綪綯緁緅緆緍緎緛緜緥緪縗縠縡縢縿繄繈繖繘繙繻纁纑纕纚罃罍罛罭罳罻罿羀羑翄翛翣翬翺翽翿耊耡耰耼聡肈肊肧肸胹胻腄腒腜膌膬膰膴膵臑臙艪艶芀芧苙苢苾茞茢茥茦茷荍荵莔莚莝莦菎菣菴菶萐萴葍葎葠葥葴葽蒢蓆蓏蓡蓱蓷蓸蔀蔇蔎蔘蕗蕝蕡蕣蕰薀薁薉薐薠薾薿藄藋藚藼蘀蘻虀虙虩蚔蚦蛁蛅蛕蛚蛣蛧蜋蜨蜺蜽蝍蝝蝯螘螣蟁蟅蟇蟨蟷蠁蠗蠜蠰蠸蠽衵袗袚袪袺袿裛裯裲裵褕褢褧襃襋襌襚襛襜襡襭襴覂覇覜觝觭觵觷觼訄訏訒訧訬証詧詶誂誋誖誧諆諕諝諴謍謑謼譁譈譌譒譔譸讇讋讘讙豅豑豣豶豷貆貙貜貤賨賮賵赩趡趫趮趹跅跧跲跼踒踖踠踡踤踦踧踰蹎蹏蹐蹠蹮躄躙躛躣躧躩躳軏軖軘軝軥軨軭軶軷軿輗輣輮輶輹轏轑轒轖轙轜辤辿迆迣迻逌逴遉遰遶邅邎邧邽邿郃郈郔郕郙郚郹鄅鄈鄍鄎鄏鄐鄑鄗鄘鄚鄠鄩鄫鄬鄮鄻鄾酺醁醂醆醊醟醨醰醹醻釂釬釭釱釳鈇鈌鈒鉊鉋鉏鉶銍鋂鋊鋺鋻錞鍠鍱鎚鎡鏦鑯鑱鑴鑵钁镻閟闒闚闠阨阯阹陖陼陾隃隖隤隩雂雊雘霤霩靆靪靮靱靲靷靸鞀鞁鞃鞌鞙鞚鞞鞨鞶鞾韈韍韎韘韝韤頍頟頠頯頲顇顋顑顒顚顦颿飂飣飶餀餈餗餟餤餧餫餻餽饁饘馵馹駃駉駓駗駜駰駸駹駻駼駽騃騊騋騑騠騢騣騤騧驈驒驔驙驩骫骭骴骾髍髠髣髥髲髴髽鬀鬋鬐鬑鬗鬘鬪鬴鬷魬魾鮆鮊鮍鮓鮡鮦鯈鯸鰅鰋鰜鰫鰶鰼鱇鱓鱨鱵鳠鳲鴃鴗鴜鴥鵃鵩鵷鵺鶡鶤鶪鶱鶸鷖鷟鷩鷽鸇鸑麌麑麛麞麠麭麮黀黇黈黕黗黱鼇鼖鼛鼫龗龤

## Entirely absent forms referenced elsewhere

Complete per-character list; see CSV for categories and JSON for source lines and up to five exact file/JSON-pointer evidence samples per category.

㐰㑩㠀㧐㫺㱩䅵䗥䠶䩄䳘丗乕亝伇伋侚倢偁偓偟偫傜僣儗儞冐凴刌刓刲剟劒勍勑勣匴厔厠吥呪哋哢唶啀啅啗啲喭嗀嗛嘑噀噉噭嚭嚵囓坱埆埦塼墝墦壆壔壼奬姁姱姶娚婐婬媟媰媻嫺嬬嬾寀寕尒尟崄崏崐崘嵖巉帗帬幑庉廏廕徧悁惏惷愬愼慅慤憯憺懆戼挶捄捓捥揗搢搣搨搰搵撚撝攷敎敺斄旣旤晞晳杸枌枏枲柮柶柷栟栢栫桹梠梡棁棃棪楅楬榠榼槾樲樻橜檍櫺欀欑欝欵歈歫歴殀毘毾氷汎汭泜泝泲洿浤淟淸湅湝湢溼滃滙漨澁澂澣濬瀒瀞炰烗焠煁煇燐燗爟爤牂牣獢玕玤玦玭珌琖琫琹璘璢甃疢痎瘉瘏癅皐皜盩盭眊睊睒瞏矟矠砕碪碯礧禖禝秏秔秬稊稌穉穊穟穽窊窓竚笭筥筩筭箘篭簁籒籢粃糒糱糺紘紞紟絏絖絪絰絶綌綳緁緅緜緤緥緪緫縗缞罍罎羑翄翬翺耡耼聡聦肈胷胻腄膓臯舩艢艪苢苾茦菎菣菶萐萮葍葎蓆蓱蔀蔘蕝蕣薀薉薐虡虵蛚蛣蜋蜨蜺蜽蝲螘蟇蟷衂衵袿裯褏褢襬襴覂覇覉覥覩觍觝觵訏訒証詶誋謍謑謡譁譈譌譸讇讋讐讙豋貙賫跲跼踦踧踰蹎蹏蹠躛躣躧躳軆軨軷軿輮輶輼轑辤迆迻逌逴逺遟遰遶邅鄠醊醖醟醻釕釬釭釱釳鈃鉏銍銱鋺鍐鎚鎡鑴閟闒闚阨阯陖陼隟隤隩雊霤靆靱鞀鞁鞞鞶韈韍韤韮頟頯顚飮餈餋餟餤餷饁駡駹騃騑驒驩骴骾髲髳鬅鬬鮍鰋鱇鲏鳠鳬鳻鵃鵖鵙鵩鵮鵷鶪鶸鷃鷖鷩鷽鸇鸼麌麑麞麠黓黕鼇鼖齇龝𤆵𫐘𫔶𫶕𬘡𬞟𬧀𬸩𱉵𱌶𱌹

## Loading

`src/lib/catalog-store.ts:loadCatalog` fetches all eleven section/metadata/sidecar files concurrently and waits for every response before hydration. `workspace.tsx` starts it at mount. Characters are in one section file, not paged shards. Etymology, full translation-sense review and stroke geometry remain separate lazy loads.

| Initial catalogue file | Raw bytes | Local gzip bytes |
| --- | ---: | ---: |
| `public/data/catalog.json` | 8,020,309 | 736,784 |
| `public/data/characters.json` | 1,111,038 | 258,362 |
| `public/data/radicals.json` | 20,789 | 6,034 |
| `public/data/components.json` | 164,519 | 40,303 |
| `public/data/radical-identities.json` | 198,452 | 11,726 |
| `public/data/radical-strokes.json` | 893,028 | 39,518 |
| `public/data/usage-order.json` | 4,956,689 | 937,789 |
| `public/data/character-variants-v1.4.0.json` | 572,766 | 69,676 |
| `public/data/strokes.json` | 6,325 | 1,104 |
| `public/data/character-meaning-normalizations.json` | 36,422 | 5,422 |
| `public/data/translation-sense-leads.json` | 734,135 | 118,093 |
| **Total** | **16,714,472** | **2,224,811** |

A mechanical 3,411-row expansion adds 161,375 uncompressed compact JSON bytes. Current characters.json is 1,111,038 bytes (258,362 locally gzipped); the compact sample expansion is 1,214,951 bytes (313,907 locally gzipped).

Size illustration only, using numeric source readings and all source glosses. Not import-ready rows; excludes new provenance, reviewed meanings, trees and audio bindings. gzip sizes are local compression, not observed network transfers.

More rows also increase hydration, search and entry materialization work. The existing hydration indexes reading revisions and valid reading-audio attachments once; it does not scan all audio bindings for each new entry. No phone/browser/network benchmark or guarantee is implied by these size measurements.

## Scope, evidence and reproduction

Canonical Vocabulary parts, active lesson files listed by lesson-summaries, Idioms headwords, supplemental sentence display text, recorded trees, validated etymology shard bytes and current-tree direct-G exports, catalogue meanings, script associations, radical family forms, numbered-component descriptions and small src/data JSON are scanned. URL/media/source-metadata values and duplicate public vocabulary/lesson copies are excluded. This does not scan arbitrary TypeScript strings, ignored/offline historical imports, source-only CC-CEDICT word entries, or prove that every stored mention is visible in the current UI.

Frequency measurements and exact Hanzi Writer file availability are separate JSON/CSV columns and do not count as app references. Forms outside this CC-CEDICT headword universe are not included. English drafts/source accounts retain their existing unreviewed status.

```text
node scripts/export-catalog-ids.mjs --check
python scripts/audit-missing-characters.py --write
python scripts/audit-missing-characters.py --check
```

The JSON records SHA-256 for every read input; sampled pointers refer to those exact input versions. `--check` rebuilds all report contents without writing source or runtime data.
