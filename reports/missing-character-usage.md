# Missing character usage audit

Exact single-codepoint CJK unified/compatibility ideograph headwords in the pinned 2026-11-24 CC-CEDICT export; distinct script forms count separately. No normalization, inferred readings, lexical inheritance or catalogue changes.

CC-CEDICT readings/glosses: MDBG and community contributors, based on CEDICT by Paul Denisowski, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); [source](https://www.mdbg.net/chinese/dictionary?page=cedict). Other source text retains its individual upstream notices.

- CC-CEDICT Han forms: **14,376**.
- Missing from Characters: **4,479**; **26** already have another glyph-section record.
- Entirely absent from glyph sections: **4,453**.
- Of those, **678** occur in the scanned app references; **1,992** have some shipped evidence, including unused source headwords.

- **2 priority gaps** occur in Vocabulary/Idiom headwords, lesson/sentence content, parsed direct-G breakdowns or routed source-only etymology headwords. Narrative mentions remain a separate follow-up pool.

## Where the entirely absent forms occur

Counts overlap. A text mention is not a recorded lexical identity or proof that a particular UI renders that field. Navigable etymology means an existing selectable exact-headword Characters target or an indexed source-only headword; Advanced/collapsed text can still be hidden. Shipped headwords can be unreachable through the current index. Graphical membership never establishes etymology or stroke bindings.

| Evidence | Unique missing forms |
| --- | ---: |
| Own Howell/Shuowen source headword in shipped shards | 1,804 |
| Source-only headword routed by the etymology index | 2 |
| Mention in original Howell/Shuowen text | 1,253 |
| Mention in a Shuowen English draft | 588 |
| Mention in original notes of a navigable etymology headword | 605 |
| Mention in an English draft of a navigable etymology headword | 191 |
| Recorded related-form suggestion | 2 |
| Exact part in a recorded Make Me a Hanzi tree | 0 |
| Exact token in an exported current direct-G tree | 0 |
| Character in a Vocabulary word/phrase headword | 0 |
| Character in a Vocabulary example's Chinese text | 0 |
| Mention in Vocabulary meanings/notes | 1 |
| Character in an Idioms headword | 0 |
| Occurrence in an active lesson JSON string | 0 |
| Occurrence in supplemental character sentence text | 0 |
| Mention in recorded/reviewed catalogue meanings | 59 |
| Occurrence in runtime script-association data | 35 |
| Exact recorded radical family form or alias | 0 |
| Mention in numbered-component source descriptions | 1 |
| Occurrence in other small src/data JSON content | 2 |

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

**2** exact forms already route to their own attributed source notes without a catalogue record:

搵鐶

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

**1,804** missing forms own source entries in the shipped shards. Only those in `sourceHeadwords` are routed as source-only variants; other headwords are stored source coverage, not currently selectable records.

㐺㒳㕯㠀㤅㥏㥦㩜㮚㯳㱾㷭㼝䅵䈰䒗䗥䞓䟆䠶䫏䲔䳘䵹丮丼亯仚伀伋伭伹佸佹佺侁侂侅侐侘侚侜侹俁俔俤俴俶倃倅倓倢倣倶偁偓偟偪偫偭偰偲偸傓傔傞傮僄僇働僎僔僤僩僰僾儁儗儜儦儳儵儹儽兪冄凅凊凓凔凥凴刌刓刜刱刲刵剉剗剟剸剺劀劒劖効勅勍勑勠勣勩匘匜匳匴匵卲卽厀厎厖厞叡吪呝呧呪呬呰呴咈咮咷咺哢哤唊唶唹啀啅啍啎啗喌喣喤喦喭喰嗀嗁嗃嗛嗹嗻嗿嘂嘐嘑嘒嘫嘷噀噂噉噏噞噭噳嚚嚬嚭嚵囮圅圛坋坰坱坿垍垎垗垜垝埆埦堨塓塙塼塿墐墝墦墫墺壎壒壔壜壻壼奡妘妬妭妵妸姁姅姉姞姤姱姶姸姺姽娀娒娸娿婐婞婤婥婬婼媁媄媅媊媟媢媮媰媻媿嫄嫈嫋嫐嫙嫺嫽嫿嬬嬹嬾嬿孅孼宂宍宧宬寀寁寎寑寔寖寘寠寪尐尒尟尠尩尲屖屝屩岨峯峱崚崟嵎嵾嶅嶔嶞嶢嶨嶮巇巉巓巘帗帟帣帬幇幋幏幑幠幦幩幭幰幵幷庉庤庱廏廕廙廞廱廻弢弨弸彄彉彫徧忂怗怚怞怲怳恇恉恔恟悁悆悊悑悰惄惎惏惔惷愃愊愒愓愙愬愯愼慁慅慆慙慥慽憀憃憖憙憪憭憯憸憺懃懆懱懽戁戄戣戭戹扐扠扤扱抈抌抴抶拏拕挐挶捄捗捘捥捼捽掍掔掤掫揃揅揕揗揜揫搆搉搢搣搥搨搯搰搳搵摎摛摦摲摴摷撆撚撝撢擖擣擧擩擸擽攈攐攩攲攷攺攽敂敇敍敎敓敔敜敳敹敿斁斄斝斞斠斨斸旐旛旝旟旣旤昄昒昦昪昳晄晅晛晞晢晩晻暍暘暵曀曈曏曐曑曓曡曨朅朏朓朙朢朶朾杅杇杕杗杙杝杶杸杽枊枌枏枲枴枹枻柅柎柤柮柲柶柷栔栘栞栟栫栭栵桋桯桹桺梐梜梠梡梲梴棁棃棐棨棪棫棬棳椀椄椉椑椓椳椵椶椷椸楀楅楋楎楘楢楥楬楰榦榰榼榾槢槥槩槮槹槻槾樕樠樲樴樻樿橁橃橎橚橜橧橿檇檍檟檥櫂櫌櫜櫡櫺欑欙欛欨欬欱欵歁歈歕歗歜歠歫歾殀殠殣殨殰毈毐毘毬毾氊氷汋汎汏汙汚汭汳汷沄沍沚沬沴沺泂泑泒泜泝泭泲洊洏洟洭洸洺洿浡浤浥涐涒涘涶涷淊淜淟淢淰渟渨渰湅湋湑湜湝湩湳溠溳溼滃滉滍滫漊漘漙漥漦漷漹潎潏潕潚潝潠澂澐澒澣澨澬澼濆濇濈濔濩瀁瀌瀞瀱瀳瀼灈灉灋灒灥灺炘炟炰烓烖焄焆焜焞焠煁煇煕煖煗煠煴熅熇熛熯熲燀燂燋燐燖燗燽爓爗爚爟爤牀牂牄牏牓牣牷牻牼犇犗犛犨犺狘狦猈獀獏獘獢獧獱獳玅玈玒玕玘玠玤玦玭玼珇珌珛珝珡珣珦珪珽琀琖琠琤琫琯琱琲瑀瑂瑑瑠瑲瑳璅璆璊璘璠璡璥璪璫璬璱璵璿瓘瓛瓧瓩瓬瓰瓱瓵瓸瓻甃甎甗甛甡甿畤畮畯畱畷疎疕疢疧痁痎痏痡痳痵瘉瘏瘖瘚瘨癅癈癎癙癪皀皜盇盉盋盌盦盩盬盭盻眂眅眊眕眞眣眴眹睅睆睊睍睎睒睟瞤瞫瞹矉矔矠矰矼砅砠砢砮硜硻硾碏碝碞碪碬磛磻礐礜礧礿祅祏祔祫祲禂禋禔禖禘禜禠禡禨禫秊秏秔秜秠秬稊稌稑稛稬稭稺穄穅穊穜穟穠穧穮穽窊窋窌窓窔窞窴窵窻竁竚竝竡竢笐笭笯笵筈筤筥筩筭筰筳箑箒箘箙箛箠箯箾篨篰簁簃簒簜簝簠簬籐籒籓籔籢籣籧籫籭籯籵籹粁粃粔粨粺粻糉糒糱紃紘紞紟紩紬紵紾絁絅絖絣絪絫絰絶絺絿綀綅綉綌綎綝綥綪綫綯緁緅緆緌緍緎緛緜緥緪緰縐縗縠縡縢縳縿繄繈繐繖繘繙繠繻纁纇纑纕纚罃罍罛罠罫罭罳罻罽罿羀羂羑羖羜羣羭羶翄翛翣翫翬翯翺翽翾翿耇耊耎耏耡耰耼聝聡肈肊肎肧肬肸胑胹胻胾脃脧脰腄腒腜腬腯膌膞膬膰膴膵臇臑臙臞舓艪艶芀芃芣芧芼苙苢苾茞茢茥茦茷茻荄荍荵莔莕莚莝莦菆菉菎菑菓菣菴菶菻萅萐萴萹葍葎葠葥葴葽蒢蓆蓏蓡蓱蓷蓸蔀蔆蔇蔎蔕蔘蕗蕝蕡蕣蕰薀薁薉薐薖薠薢薧薻薽薾薿藄藋藚藟藷藼蘀蘻虀虓虙虩蚔蚦蚳蛁蛅蛓蛕蛚蛣蛧蜋蜑蜙蜨蜺蜽蝀蝍蝑蝒蝘蝝蝡蝯蝱螘螣螾蟁蟅蟇蟨蟷蟺蠁蠉蠗蠜蠭蠰蠸蠽衁衋衎衞衭衵衺袗袚袪袺袿裀裋裛裯裲裵褌褎褕褘褢褧褭襃襋襌襚襛襜襡襭襮襴覂覇覗覜覰觝觡觭觵觷觼觿訄訏訒訧訬訹証詑詖詗詧詶詻誂誃誋誖誧説諆諕諝諟諴謍謑謷謼譁譆譈譊譌譒譔譞譱譶譸讇讋讘讙讟豅豑豝豣豨豭豵豶豷貆貙貜貤賨賮賵賸贇赩赬趒趡趫趮趹跅跧跲跼踆踒踖踠踡踤踦踧踰踼蹎蹏蹐蹜蹠蹢蹮蹻躄躙躛躣躧躩躳軏軖軘軜軝軥軨軭軶軷軿輈輗輣輭輮輶輹轏轑轒轖轙轜辠辤辿迆迋迣迻逌逴遉遝遡遯遰遶遹邅邎邧邲邽邿郃郈郔郕郙郚郠郪郰郳郹郿鄅鄈鄍鄎鄏鄐鄑鄗鄘鄚鄠鄩鄫鄬鄮鄻鄾酅酇酺醁醂醆醊醟醨醰醲醹醻釂釬釭釱釳鈇鈌鈒鉊鉋鉏鉥鉶銍銛鋂鋊鋺鋻錍錏錔錞錡錵鍠鍱鍼鎌鎗鎚鎡鏐鏠鏦鐶鑛鑯鑱鑴鑵钁镻閈閟閧闑闒闓闚闠闤阤阨阬阯阹陖陗陼陾隃隒隖隣隤隩隮隷雂雊雗雘雟雰霙霣霤霩靁靆靉靪靬靮靱靲靷靸鞀鞁鞃鞄鞌鞙鞚鞞鞨鞬鞵鞶鞹鞾韈韍韎韔韘韝韣韤頍頞頟頠頫頯頲顇顋顑顒顚顦颸颺颿飂飣飤飶餀餈餔餗餟餤餧餫餲餻餽饁饎饐饘饟馵馹駃駉駓駗駜駪駰駸駹駻駼駽駾騃騊騋騑騠騢騣騤騧騱騺驈驒驔驘驙驩驫骫骭骴骹骾髆髍髠髢髣髥髲髴髺髽鬀鬋鬐鬑鬗鬘鬪鬴鬵鬷魋魛魦魬魵魾鮀鮆鮊鮍鮓鮟鮡鮦鮸鮺鯈鯸鰅鰋鰕鰜鰫鰶鰼鱇鱓鱨鱮鱵鳠鳲鳽鴃鴗鴜鴠鴥鴳鵃鵩鵷鵺鵻鶡鶤鶪鶱鶲鶸鷁鷇鷖鷞鷟鷩鷭鷽鸇鸑麀麌麐麑麚麛麞麠麤麪麭麮麰黀黇黈黐黕黗黮黱黶鼃鼄鼇鼈鼏鼒鼖鼛鼪鼫齕齗齞齩齯齰齾龖龗龢龤

## Entirely absent forms referenced elsewhere

Complete per-character list; see CSV for categories and JSON for source lines and up to five exact file/JSON-pointer evidence samples per category.

㐰㐺㑩㒳㕯㞞㠀㤅㥁㫺䅵䠶䩄䳘丗丮丼乕亝伇伋佹侚倅倢倣偁偓偟偪偫偰傒僇働僣僰儗儞兪冄冐凓凴刌刓剟劒効勅勍勑勠勣匄匘匴卆卽厀厔厠吥呪哋哢唶啅啎啗啲喭嗁嗛嘐嘑噀噉噏噭嚬嚭嚵囓囘囮垻埆埦墐墝墦墶壔壠壻壼奬妘妬姁姉姱姶娚婐婬媻嫋嫐嫺嬬嬾寀寕尒尟屖屩峯崄崏崐崘崟嵖巉帗帬幑幵幷庉庤廏廕弍彠彫従徧恇悁惏惷愊愒愬愼慙憭憯憺懃戼扱拏挶捄捓捥捽揃揗搢搨搰搵摎摷撝擣擸擽攲攷敍敎敺斄斝旐旛旣旤晅晞曏曡朏朢朶杇杙杸枌枏枲柎柮柲柶柷栢栫桹梠梡棃椀椑椓楅榠榦榼樲樻橜檍檥櫂櫺欀欝欬欵歁歠歫歮歴殀毘毬毾氊氌氷汎汏汙汭沍沚沺泂泜泝泲洸洿浤淟淸渰湅湑湝溼滃滉滙澁澂澣濬瀒瀞炗炰烓烗焜焞焠煁煇煑煕熅燐燗爚爟爤牀牁牂牣犗犛獁獢玕玦玭珌珓珡琫琲琹瑠瑳璘甃甎甗甛甡畱疎疢痎瘉癅皀皁皐皜盇盩盭眊眞眹睊睎瞏矠矼砕碪碯礆礧禖禜禝秊秏秔秬稊稌穉穊穜穟窓窻竚竝竢笭笵筥筩筭箘箙箠篭簁籐籒籢粃糉糒糱糺紘紞紩紵絏絖絪絫絰絶絺絿綉綌綫綳緁緜緤緥緪緫縗繋纻缞罍罎羑羖羜羣翄翫翬翺耎耡耼聝聡聦肈肎胷胻胾脃腄膓臞臯艢艪芔芣苾茦茻荄菆菎菑菣菶萐萵葍葎蓆蓱蔀蔆蔘蕣薀薉薐藷虡蛚蜋蜑蜨蜺蜽蝀蝄蝘蝲螘螾蟷蠆蠐衂衞衵衺袿裯褎褢襍襬襴覂覇覉覥覩觍觝觵觿訏訑訒証詶誋説諟謌謍謑謡譁譈譊譱譶譸讇讋讐讙豋豨豭貙賫贜跲跼踆踦踰踼蹎蹏蹠蹢躛躧躰躳軆軨軷軿輈輮輶輼轑辠辤迆迻逌逴逺遟遡遰遶遹邅鄠酇醖醻釕釭釱鉏鉼銍銛銱鋙鋺鍫鍼鎌鎗鎚鎡鏠鐶鑴閟闑闓闚阨阬阯陼隟隣隤隩隷雊雟雰霤靁靉靱鞀鞁鞞鞶韈韍韤韮頟頯顚飜飤飮餈餋餔餟餤餷饐饟駡駹騃騑驒驩骴骾髲鬬鮍鮟鮺鰕鲏鳠鳬鳻鵃鵖鵩鵷鶪鶸鷃鷞鷩鸇鸒鸼麌麐麑麞麠麤麪麰黕黶鼃鼇鼈鼏鼖齇齗齩齰龖龝龢𤆵𪨊𫐘𫶕𬘡𬞟𬧀𱌶𱌹

## Loading

`src/lib/catalog-store.ts:loadCatalog` fetches all eleven section/metadata/sidecar files concurrently and waits for every response before hydration. `workspace.tsx` starts it at mount. Characters are in one section file, not paged shards. Etymology, full translation-sense review and stroke geometry remain separate lazy loads.

| Initial catalogue file | Raw bytes | Local gzip bytes |
| --- | ---: | ---: |
| `public/data/catalog.json` | 5,249,683 | 497,495 |
| `public/data/characters.json` | 900,856 | 196,101 |
| `public/data/radicals.json` | 20,789 | 6,034 |
| `public/data/components.json` | 164,519 | 40,303 |
| `public/data/radical-identities.json` | 198,452 | 11,726 |
| `public/data/radical-strokes.json` | 893,028 | 39,518 |
| `public/data/usage-order.json` | 4,956,689 | 937,789 |
| `public/data/character-variants-v1.4.0.json` | 572,766 | 69,676 |
| `public/data/strokes.json` | 6,325 | 1,104 |
| `public/data/character-meaning-normalizations.json` | 36,422 | 5,422 |
| `public/data/translation-sense-leads.json` | 734,135 | 118,090 |
| **Total** | **13,733,664** | **1,923,258** |

A mechanical 4,453-row expansion adds 211,723 uncompressed compact JSON bytes. Current characters.json is 900,856 bytes (196,101 locally gzipped); the compact sample expansion is 1,055,117 bytes (268,726 locally gzipped).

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
