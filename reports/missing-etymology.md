# Missing etymology sources audit

Evaluates all **12461** selectable `Characters` records using
the app's shared etymology adapters (`etymologyView`, `glyphNotesView` and `inheritableCounterpart`).
Simplified characters that inherit notes in place from their Traditional
counterpart are excluded from the missing count.

Wiktionary has **7674** exact Characters matches. Make Me a Hanzi has **9015** exact mnemonic matches, counted separately and never as historical etymology.

## Coverage breakdown

| Category | Characters | Counted as missing? |
| --- | ---: | --- |
| Own exact headword (`exact-headword`) | 9910 | No |
| Simplified inheriting Traditional (`inheritableCounterpart`) | 810 | No (excluded) |
| Related-form / source-headword link only (`related.length > 0`) | 367 | No (linked form available) |
| **Completely missing (no Howell, Shuowen, Wiktionary, or related form)** | **1374** | **Yes** |

### Completely missing by script and usage

- **By script**: Common `654`, Simplified `340` (their Traditional counterparts also lack Howell/Shuowen), Traditional `261`, unclassified `119`.
- **In HSK 1–6 vocabulary words**: `50`
- **In SUBTLEX-CH**: `487`
- **In Chipola**: `188`
- **In Written (Jun Da)**: `786`

## Top 50 completely missing characters by spoken/written rank

| Glyph | Pinyin | Script | HSK | SUBTLEX | Chipola | Written |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 她 | tā | Common | 1 | 33 | 123 | 91 |
| 嘿 | hēi | Common | 6 | 194 | 2579 | 2423 |
| 噢 | ō / òu | Common | — | 267 | 3787 | 2347 |
| 够 | gòu | Simplified | 4 | 316 | 215 | 538 |
| 举 | jǔ | Simplified | 4 | 837 | 722 | 586 |
| 丢 | diū | Simplified | 3 | 884 | 1294 | 1639 |
| 扰 | rǎo | Simplified | 4 | 927 | 1238 | 1483 |
| 痴 | chī | Common | 7 | 1088 | 2379 | 2225 |
| 绑 | bǎng | Simplified | 7 | 1119 | 1580 | 2421 |
| 砸 | zá | Common | 7 | 1193 | 1870 | 2456 |
| 圾 | jī / sè | Common | 4 | 1211 | 1530 | 2634 |
| 净 | jìng | Simplified | 3 | 1252 | 1404 | 1377 |
| 挖 | wā | Common | 6 | 1460 | 1325 | 1860 |
| 卧 | wò | Common | 5 | 1494 | 1763 | 1944 |
| 坞 | wù | Simplified | — | 1550 | 1930 | 3157 |
| 挣 | zhēng / zhèng | Simplified | 5 | 1568 | 1106 | 1875 |
| 妞 | niū | Common | — | 1581 | 3153 | 3200 |
| 娅 | yà | Simplified | — | 1766 | 3088 | 2877 |
| 鉴 | jiàn | Simplified | 6 | 1787 | 1905 | 1655 |
| 哟 | yō / yo / yāo | Simplified | — | 1795 | 2369 | 2524 |
| 揍 | zòu | Common | 7 | 1798 | 2635 | 3540 |
| 榄 | lǎn | Simplified | — | 1902 | 2661 | 3607 |
| 喽 | lóu / lou | Simplified | — | 2085 | 1688 | 3220 |
| 铐 | kào | Simplified | — | 2100 | 3692 | 3760 |
| 圳 | zhèn / zùn | Common | — | — | 1523 | 2137 |
| 勋 | xūn | Simplified | 7 | 2139 | 2344 | 2349 |
| 橱 | chú | Simplified | 7 | 2142 | 2676 | 3041 |
| 垮 | kuǎ | Common | 7 | 2167 | 2464 | 2674 |
| 颠 | diān | Simplified | 7 | 2202 | 1827 | 2134 |
| 肮 | āng | Simplified | — | 2212 | 3388 | 3194 |
| 妳 | nǎi / nǐ | Common | — | 2224 | 4427 | — |
| 镑 | bàng | Simplified | — | 2235 | 3246 | 2515 |
| 啰 | luō / luó / luo | Simplified | 7 | 2245 | 3013 | — |
| 捅 | tǒng | Common | 7 | 2264 | 2566 | 3361 |
| 扳 | bān / pān | Common | 7 | 2279 | 3378 | 3169 |
| 莓 | méi | Common | — | 2283 | 2315 | 4076 |
| 柠 | níng | Simplified | — | 2311 | 2709 | 4252 |
| 屉 | tì | Simplified | 7 | 2510 | 2827 | 3127 |
| 榈 | lǘ | Simplified | — | 2590 | 3883 | 3971 |
| 吩 | fēn | Common | 7 | 2630 | 4036 | 2299 |
| 撬 | qiào | Common | 7 | 2681 | 2972 | 3613 |
| 蚂 | mǎ / mā / mà | Simplified | 6 | 2686 | 2513 | 2888 |
| 掺 | chān / shǎn | Simplified | 7 | 2726 | 2785 | 3308 |
| 痪 | huàn | Simplified | 7 | 2761 | 3139 | 3128 |
| 嗒 | dā / tà | Common | — | 2771 | — | 3497 |
| 蘑 | mó | Common | 7 | 2777 | 2914 | 3528 |
| 蟑 | zhāng | Common | — | 2795 | 2853 | 4269 |
| 拧 | níng / nǐng / nìng | Simplified | 7 | 2807 | 2172 | 3178 |
| 跷 | qiāo | Simplified | 7 | 2836 | 3772 | 3720 |
| 乓 | pāng | Common | 4 | 2871 | 3051 | 3502 |

## HSK 1–6 characters with completely missing etymology (50)

她丢净够举扰圾乓乒卧挣嘿挖鉴蚂痴绑砸揍勋橱垮颠啰捅扳屉吩撬掺痪蘑拧跷呛惭糙嘀桨踹淌巅嗦钙胚叼撵狈腼溉

## Complete list of all 1374 completely missing characters

她嘿噢够举丢扰痴绑砸圾净挖卧坞挣妞娅鉴哟揍榄喽铐圳勋橱垮颠肮妳镑啰捅扳莓柠屉榈吩撬蚂掺痪嗒蘑蟑拧跷乓呛哒哔虱惭啪糙坨酮焊碱胰噜羁乒嘀咚嘣桨踹淌厩喳咔裆鹉巅喱嗦铝瘪搐钠焘钙剁羹胚赣叼馊遢撂嘭嚓烩叁钚円蓓呣钛腮躏钾镰鹌撵掳漩嚯孢呯碉狈摁蚱噻獾嘞摒镁囔捱蟾淄椿铀鞑傣镍哞嬷嗖崴碴哝嵋琏噼榔蚪蝌咂腼蹿吡攥犸蚯挝赊铂鹊溉囤猡踮唷吋锂罡吆踱鲟渲焖搡跚吔忑掮隠臃喆鹃卍猕绱螨嗪彛啕踉锃锆鹕噘恵沢铰氩狰哌喏砣邢馍髂哐胭蓖钹恹抿渋犄觑鸢唑榉烃耷藿钡铆馕沣椤萘跩靛咣菪蟌轱钸铪墒壑巻赅蹚荭凇垛婌碜跶旮旯沪蛐鏖铡锰镉鸬乩唰嗵岘樋潵笤镓麂滢锟邝伕噔囫嶋愫擞胼蜱鳀苁茯呲咘哏啫嘁囵婫徕朲瘆砟箐肄褡跐鳝呤峁揿忪撘旎粑蔵蝰醌鎳钎钨铱锗饽馐骍骻髈鳌鸸硎兖镏匦窸呋啨啷喲圡怄戗挲撸撺溏炆狨甴痦癍肟蛳螅鏊铋锔魟鲥鹋鹾赜蛴媸崆橛缂蒯饧臁珏芾淝鲎潆崮凖呖呡唻喯嗉嘙噙嚐尓岷崁巯悻慠扽桲棂楦檫汴滝瀬煅煸獐獴瑭砜砹茚蜣蝈袮裢辺鈈钆铑铟锇锛锨锿镅镚関餠鲮咭碚芎嘧蚧濉砉阌嗍裰笾馓蟛垅傈庥跞搿蒺垭跹笸砩蠊佪冼卐叅哬唗唛唢啶嗐嗱噚垡増姃姮嬅宼対峒崂広廹彵憷扡挕捯搛旽暪暻朷柒柛柺梾棅棶榘榚榫氽沷渕渼滦煊煫爀犳狲猢玢畳痝盳硐磞祾秸稲筘筣糍缷艄艉芚莐萜萳蔢薫蘩蚴蛃蛌蛗蟃裥譲趔蹺遒鎇鑚钌钒钔钕钰钷钽铈铕铥铯铷铼锎锕锘锝锫镄镎镢镤镧镨阃頼颀骝骟骯髙魨鰎鰤鲳鲹鳮鴅鸶麺齑崾僳胨鳊獯昀熘炝钪崃勐鹨凼厍鞒熳钼铧碡埙锩虿蛑咴艏耪鹁獬闫滟罘洳渑芤隳焐檩骱舨魈诼肷钭螬裉嫘蝽鐾暌罱岿唿蕖狍袼嵝庀煳蚰蘼槔堞硖嵛鹱嫒塬肀裣仫崤钇鹪庹舾籼岣瑷锼铒睃鸺筇桤炻磙鹮菘馇葜垴煺肜砬蒴硇鞲漯橥吣荸锪眬胩锞趵僬祎槠榍撄嵫糌砘谳鄹崦铌缑魆岜镪苈籀褙颟桕艨髹桫岽垧骺嫜砑腧鹣舴傺磲葶杩鹛吲戽璺瘰碥劂螋塄仵氇氆镔蚺躞茛樨礅胬铖粞菝岙漶貊舭艋蕻狁堙菥萏搠惝哚鲴趱疬鳑觫鲦蒗篌卺犰狳埝磉攮箜摅脒钬攉脞唣埯谫瘐鸰栳饸蓣薤鲞坭蔌夼眍饹螵鸊堍揸滏蒽赕躜鹡埭臌礓茌捃鳓镩耧舡臜礞茼滠澉骕耱榀坜恝镙镱耖鳘溻茺鱥筢鬏劐廒葙楱鼱箢瘊鶺蟭鉄韰镲檑腙痖蓰疰铽腽痄臢苠骒戤铞耢筼冁踘蟓鵲趦膲鈣驌糢沩颼踺钶鲼齄褵苘掭鹍軃藘鰟虰驎苲脎墚搌哳耥醑稆筻醃縩襫醄鵂踥铹羈塥鶊鷿躉鳋鹒瞜巛尜罙蛜蹡膪鸘鹙蓔蹧癀驦鹠簹蕷賅鋇鯗鶓鈆荮舋岍蕒蟢礤鷦銲骣鱀鴒㐄㐌㐫㐬㒓㒫㓹㔝㔾㖖㖮㗿㘉㘓㙔㙯㜕㜰㜽㝉㝊㝛㝡㝵㞋㞑㞡㟺㠘㡭㢆㣺㣼㥁㦡㧜㪅㫷㬅㴑㴝㵒㵘㽞㿽䆸䊯䋿䏍䒑䓣䔈䕭䖝䗿䘏䙴䚩䝿䠂䠩䡛䬕䰟䰾䱀䱽䲅䲖䴉䶕䶪䶱丠丣丷乶乹乿亇亜亹伄伈佉侌侷俉俻倻偺傕僱儎儸冝凈凢刄剷勈匛匭卄卆卝卪厪厺叄呿咑哱唅唎唓唘唚唝唨啇喒喼嗊嗩嘍嘠嘺噝嚝嚻囒囘囬圇圙圤圥圼坣垯埄埧埲堃堧堲塲壢妠婭媠媷媺嬦嬭孄実宩専屃屜屭屻嵼嶗嶡巆巋巵巺弍弪弮弳彟彸徠忕恓惪慪慼憍憹懨懮戧払扢拤掱掽摀撖撡撾擰擻攆攛敪敻斵旉旲旹旾昚昬昷暋曱柂柹桒梖棻椥椪楪楳榲榿槑槕槜槳槺樆檃櫆櫚櫸欞欮歀歛歨殗毪気氶洑浉浽湣湼滺潽澠炏炗烴焢焫煆熥燜燴爌牁牤牮犪犾狉猇猳猻獼玥珅珤璚甽畧痯癟皁皒皻瞘矓碹礡禚秌稨穪笓筀筜篔篹簉簖粛糭紥絘絻継綞綷繂繋耔耠聻腖膃膗臲艻芿苶茳萠葄蒀蒎蒕蕠藒蘓蘵虆螄蟎蟏蟟蠨袯褟褳襍訁訑訩誙諙謅讃豓豙豱貇貟賉賙賛賾贑赸躘躚躥躪軤軲迶遀鄋酕醓釺鈄鈬鉚鉝鉧鉾銕銬銾鋥鋯錀錒錕鍁鍶鎊鐽鑔鑭铘铴閦閫陏隡靑頕頾颮飀飈飬餄餎餑餳餿饃饊馿騮骦骽髵鬦魢魺鮿鯄鯧鯪鯷鰛鰦鰮鱘鱠鱭鲺鴔鴯鵑鵓鶖鶵鶹鶼鹴麕鼅齙龎龡龥龹龺𠔉𠖥𠬶𠯑𡍮𡗗𡨄𣪠𤆍𥝢𧢝𨭎𪘲𪨊𬛸𬜯𬭸𰃮𰸊

## Reproduction

- Machine-readable report: [missing-etymology.json](missing-etymology.json)
- Generate / check: `node scripts/audit-missing-etymology.mjs --write` / `--check`
