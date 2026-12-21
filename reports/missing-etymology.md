# Missing etymology sources audit

Evaluates all **10127** selectable `Characters` records using
the app's shared etymology adapters (`etymologyView`, `glyphNotesView` and `inheritableCounterpart`).
Simplified characters that inherit notes in place from their Traditional
counterpart are excluded from the missing count.

Wiktionary has **5665** exact Characters matches. Make Me a Hanzi has **9015** exact mnemonic matches, counted separately and never as historical etymology.

## Coverage breakdown

| Category | Characters | Counted as missing? |
| --- | ---: | --- |
| Own exact headword (`exact-headword`) | 7641 | No |
| Simplified inheriting Traditional (`inheritableCounterpart`) | 810 | No (excluded) |
| Related-form / source-headword link only (`related.length > 0`) | 355 | No (linked form available) |
| **Completely missing (no Howell, Shuowen, Wiktionary, or related form)** | **1321** | **Yes** |

### Completely missing by script and usage

- **By script**: Common `725`, Simplified `337` (their Traditional counterparts also lack Howell/Shuowen), Traditional `195`, unclassified `64`.
- **In HSK 1–6 vocabulary words**: `79`
- **In SUBTLEX-CH**: `552`
- **In Chipola**: `232`
- **In Written (Jun Da)**: `863`

## Top 50 completely missing characters by spoken/written rank

| Glyph | Pinyin | Script | HSK | SUBTLEX | Chipola | Written |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 她 | tā | Common | 1 | 33 | 123 | 91 |
| 吧 | ba / bā / biā | Common | 1 | 40 | 109 | 470 |
| 做 | zuò | Common | 1 | 56 | 63 | 246 |
| 哪 | nǎ / na / né / něi / nuó | Common | 1 | 142 | 251 | 652 |
| 嘿 | hēi | Common | 6 | 194 | 2579 | 2423 |
| 噢 | ō / òu | Common | — | 267 | 3787 | 2347 |
| 够 | gòu | Simplified | 4 | 316 | 215 | 538 |
| 另 | lìng | Common | 4 | 501 | 345 | 489 |
| 傻 | shǎ | Common | 5 | 760 | 1406 | 1989 |
| 咱 | zán / zá | Common | 3 | 800 | 298 | 1265 |
| 卫 | wèi | Simplified | 3 | 802 | 1011 | 669 |
| 举 | jǔ | Simplified | 4 | 837 | 722 | 586 |
| 丢 | diū | Simplified | 3 | 884 | 1294 | 1639 |
| 扰 | rǎo | Simplified | 4 | 927 | 1238 | 1483 |
| 啥 | shá / shà | Common | — | 1060 | 568 | 2082 |
| 痴 | chī | Common | 7 | 1088 | 2379 | 2225 |
| 绑 | bǎng | Simplified | 7 | 1119 | 1580 | 2421 |
| 沉 | chén | Common | 5 | 1192 | 954 | 747 |
| 砸 | zá | Common | 7 | 1193 | 1870 | 2456 |
| 垃 | lā / lè | Common | 4 | 1206 | 1530 | 2628 |
| 圾 | jī / sè | Common | 4 | 1211 | 1530 | 2634 |
| 净 | jìng | Simplified | 3 | 1252 | 1404 | 1377 |
| 乖 | guāi | Common | 7 | 1387 | 2327 | 2470 |
| 耍 | shuǎ | Common | 7 | 1393 | 2405 | 2260 |
| 挖 | wā | Common | 6 | 1460 | 1325 | 1860 |
| 卧 | wò | Common | 5 | 1494 | 1763 | 1944 |
| 唔 | wú | Common | — | 1518 | — | 3202 |
| 坞 | wù | Simplified | — | 1550 | 1930 | 3157 |
| 咒 | zhòu | Common | — | 1554 | 2006 | 2286 |
| 挣 | zhēng / zhèng | Simplified | 5 | 1568 | 1106 | 1875 |
| 妞 | niū | Common | — | 1581 | 3153 | 3200 |
| 甩 | shuǎi | Common | 7 | 1606 | 2095 | 2603 |
| 污 | wū | Common | 4 | 1756 | 1921 | 1405 |
| 娅 | yà | Simplified | — | 1766 | 3088 | 2877 |
| 鉴 | jiàn | Simplified | 6 | 1787 | 1905 | 1655 |
| 哟 | yō / yo / yāo | Simplified | — | 1795 | 2369 | 2524 |
| 揍 | zòu | Common | 7 | 1798 | 2635 | 3540 |
| 榄 | lǎn | Simplified | — | 1902 | 2661 | 3607 |
| 噩 | è | Common | 7 | 2031 | 2656 | 3408 |
| 喽 | lóu / lou | Simplified | — | 2085 | 1688 | 3220 |
| 铐 | kào | Simplified | — | 2100 | 3692 | 3760 |
| 圳 | zhèn / zùn | Common | — | — | 1523 | 2137 |
| 勋 | xūn | Simplified | 7 | 2139 | 2344 | 2349 |
| 橱 | chú | Simplified | 7 | 2142 | 2676 | 3041 |
| 歧 | qí | Common | 7 | 2165 | 1802 | 2071 |
| 垮 | kuǎ | Common | 7 | 2167 | 2464 | 2674 |
| 碟 | dié | Common | 7 | 2186 | 2640 | 2835 |
| 颠 | diān | Simplified | 7 | 2202 | 1827 | 2134 |
| 肮 | āng | Simplified | — | 2212 | 3388 | 3194 |
| 妳 | nǎi / nǐ | Common | — | 2224 | 4427 | — |

## HSK 1–6 characters with completely missing etymology (79)

她吧做哪咱卫丢净筷够另举扰垃圾污棵羡乓乒傻沉卧挣嘿挖鉴蚂粥晾痴绑砸乖耍甩揍噩勋橱歧垮碟颠啰捅扳皂屉吩撬掺痪蘑炖拧跷螃呛揪惭糙嘀桨踹淌丐巅嗦钙胚叼刁撵狈煲腼溉夯

## Complete list of all 1321 completely missing characters

她吧做哪嘿噢够另傻咱卫举丢扰啥痴绑沉砸垃圾净乖耍挖卧唔坞咒挣妞甩污娅鉴哟揍榄噩喽铐圳勋橱歧垮碟颠肮妳镑啰棵捅扳莓柠皂屉榈吩羡撬蚂掺嘟痪嗒蘑炖蟑拧跷螃乓呛煞哒哔揪虱惭啪糙坨酮焊粥碱胰噜羁乒嘀咚嘣桨踹淌厩喳丐咔裆鹉巅喱嗦铝瘪搐钠焘钙剁羹皖甭胚晾赣叼馊遢撂筷嘭嚓睿伢烩叁钚円蓓刁呣钛腮躏钾仨镰鹌撵嗬掳漩嚯孢呯碉狈咩摁蚱噻獾嘞摒镁囔捱蟾淄椿铀鞑傣镍哞嬷砷嗖崴碴哝嵋牠琏噼榔蚪蝌咂煲腼蹿吡搽攥犸蚯挝赊铂鹊溉囤猡踮唷吋锂罡吆踱鲟渲焖醛搡跚吔忑掮隠臃喆漪鹃卍猕绱螨匝嗪彛啕踉锃锆鹕噘恵沢铰氩狰哌喏砣邢馍髂哐胭蓖钹恹抿渋犄觑鸢唑榉烃耷藿蚝钡铆馕沣椤萘跩靛咣穂菪蟌轱钸铪墒伲壑巻赅蹚荭凇垛婌碜跶旮旯沪蛐鏖铡锰镉鸬乩唰嗵岘樋潵笤镓麂滢锟邝伕噔囫嶋徳愫擞胼蜱鳀苁茯呲咘哏啫嘁囵婫嵴徕朲瘆砟箐肄蝻褡跐鳝呤峁揿忪撘旎粑腈蔵蝰醌鎳钎钨铱锗饽馐骍骻髈鳌鸸硎兖镏匦窸呋啨啷喲圡怄戗挲撸撺溏炆狨甴痦癍肟膦蛳螅鏊铋锔魟鲥鹋鹾赜蛴媸崆橛缂蒯饧臁虼珏芾淝鲎潆崮畲乜凖呖呡唻喯嗉嘙噙嚐囡夯尓岷崁巯悻慠扽抷桲棂楦檫汴滝瀬煅煸獐獴瑭砜砹茚蜣蝈袮裢辺酐鈈钆铑铟锇锛锨锿镅镚関餠鲮咭碚芎嘧蚧濉砉阌嗍裰笾馓蟛垅傈庥跞搿蒺垭跹笸砩蠊佪冇冧冼匾卐叅哬唗唛唢唵啶嗐嗱噚垡増姃姮嬅孭宼対峒崂広廹彵憷扡挕捯搛旽暪暻朷柒柛柺梾棅棶榘榚榫樑氹氽沷渕渼滦煊煫爀犳狲猢玢畳痝盳硐磞祾秸稲筘筣糍缷脲艄艉芚莐萜萳蔢薫蘩蚴蚵蛃蛌蛗蟃裥譲趔蹺遒鎇鑚钌钒钔钕钰钷钽铈铕铥铯铷铼锎锕锘锝锫镄镎镢镤镧镨阃頼颀骝骟骯髙魨鰎鰤鲳鲹鳮鴅鸶麺齑崾僳胨鳊獯昀熘炝钪崃勐鹨凼厍鞒佤熳钼铧碡埙锩虿蛑咴艏耪鹁獬闫滟聃罘洳渑羰芤隳焐亓檩骱舨魈诼肷钭螬裉嫘蝽鐾暌罱岿唿蕖狍袼嵝庀煳蚰蘼槔堞硖嵛鹱嫒塬肀裣仫崤钇鹪庹舾籼岣瑷锼铒睃鸺筇戥逄桤炻磙鹮菘馇葜垴煺肜砬蒴硇鞲漯橥吣荸锪眬胩锞趵僬祎槠榍撄嵫糌砘谳鄹崦铌缑魆岜镪苈籀褙颟桕艨髹桫岽垧骺嫜砑腧鵰鹣舴傺磲葶杩鹛吲戽璺瘰碥劂孓螋塄仵氇氆镔蚺躞茛樨昝礅胬铖粞菝岙漶貊舭艋蕻狁堙菥萏搠惝哚鲴趱疬鳑觫鲦蒗篌卺犰狳埝磉攮箜摅脒钬攉脞唣埯谫瘐鸰栳饸蓣郄薤鲞坭蔌夼眍饹螵鸊汆堍揸滏蒽赕躜鹡埭臌礓茌捃鳓镩耧舡臜礞茼滠澉骕耱榀坜恝镙镱耖鳘溻滗茺鱥筢鬏劐廒葙仉楱鼱箢瘊鶺蟭鉄韰镲檑腙痖蓰疰铽腽痄臢苠骒戤铞耢筼冁踘蟓鵲趦膲鈣驌糢沩颼沲踺钶鲼齄褵苘掭鹍佧軃藘鰟虰驎苲脎墚搌哳耥醑稆筻醃窾縩襫醄鵂踥铹羈塥鶊鷿鋅躉鳋鹒瞜巛尜罙蛜蹡膪鸘鹙蓔蹧癀驦鹠簹蕷賅鋇鯗鶓鈆荮舋岍蕒蟢礤鷦銲骣鱀鴒㐄㐅㐌㐫㐬㔾㝉㝛㝵㡭㢆㧜㽞㿽䕭䘏䙴䠀䰟䰾䴉丷乗乶乹乿亠亹伄伈佉侌侷俉倻偺傕僱儸兗冋冝冫凈凢剷勈匛匭卄卌卝卪厪厹吂咑哱唅唎唘唚唝啇喒喼嗊嗩嘍嘠噠囙囬圇圙圤圼垯埄埲堃堧堿塲壢奩婭媠媷嫑嬭実屃屜屭嶗嶡巆巋巵弪弮弳彟彸徠忕恓惪慪慼憹懨懮戧払扢拤挼掱摀撖撡撾擄擰擻攆攛敪敻旉旲旾昚昬昷暋曱桒棻椥椪楳榲榿槑槕槜槳槺樆檃櫆櫚櫥櫸欞欮歛歨殗毪気氶洰浉浽湣湼滊潽澠炏烴焢煆熥燜燴爌牤牮犎犪犾狉猇猳猻玥珅珤璚甪畧癟皒皻瞘矓碹礡禚秌稨笓筀筜篔篹簉簖紥絘絻綷罓耂耔耠腖膃膗臲艻芿苶茳萠葄蒎蕑蕠藒蘓蘵螄蟈蟎蟏蟟蠨袯褟褳訁誙諙謅讃豙豱貇賉賙賛賾赸躚躥躪軲迶遀鄋酕釺鈄鈬鉚鉧鉾銨銬銾鋥鋯錒錕鍁鎊鑔鑭铘铴閦閫陏隡靑韃飬餄餎餑餿饃饊馿騮骦鯧鯪鯷鰣鱘鱠鲺鴔鴯鵑鵓鵾鶖鶹鶼鹴齙龡龥龹龺

## Reproduction

- Machine-readable report: [missing-etymology.json](missing-etymology.json)
- Generate / check: `node scripts/audit-missing-etymology.mjs --write` / `--check`
