# Missing etymology sources audit

Evaluates all **12461** selectable `Characters` records using
the app's shared etymology adapters (`etymologyView`, `glyphNotesView` and `inheritableCounterpart`).
Simplified characters that inherit notes in place from their Traditional
counterpart are excluded from the missing count.

Wiktionary has **7998** exact Characters matches. Make Me a Hanzi has **9015** exact mnemonic matches, counted separately and never as historical etymology.

## Coverage breakdown

| Category | Characters | Counted as missing? |
| --- | ---: | --- |
| Own exact headword (`exact-headword`) | 10234 | No |
| Simplified inheriting Traditional (`inheritableCounterpart`) | 810 | No (excluded) |
| Related-form / source-headword link only (`related.length > 0`) | 367 | No (linked form available) |
| **Completely missing (no Howell, Shuowen, Wiktionary, or related form)** | **1050** | **Yes** |

### Completely missing by script and usage

- **By script**: Common `565`, Simplified `211` (their Traditional counterparts also lack Howell/Shuowen), Traditional `206`, unclassified `68`.
- **In HSK 1–6 vocabulary words**: `28`
- **In SUBTLEX-CH**: `356`
- **In Chipola**: `132`
- **In Written (Jun Da)**: `636`

## Top 50 completely missing characters by spoken/written rank

| Glyph | Pinyin | Script | HSK | SUBTLEX | Chipola | Written |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 她 | tā | Common | 1 | 33 | 123 | 91 |
| 噢 | ō / òu | Common | — | 267 | 3787 | 2347 |
| 痴 | chī | Common | 7 | 1088 | 2379 | 2225 |
| 砸 | zá | Common | 7 | 1193 | 1870 | 2456 |
| 挖 | wā | Common | 6 | 1460 | 1325 | 1860 |
| 卧 | wò | Common | 5 | 1494 | 1763 | 1944 |
| 妞 | niū | Common | — | 1581 | 3153 | 3200 |
| 娅 | yà | Simplified | — | 1766 | 3088 | 2877 |
| 哟 | yō / yo / yāo | Simplified | — | 1795 | 2369 | 2524 |
| 揍 | zòu | Common | 7 | 1798 | 2635 | 3540 |
| 喽 | lóu / lou | Simplified | — | 2085 | 1688 | 3220 |
| 铐 | kào | Simplified | — | 2100 | 3692 | 3760 |
| 垮 | kuǎ | Common | 7 | 2167 | 2464 | 2674 |
| 肮 | āng | Simplified | — | 2212 | 3388 | 3194 |
| 妳 | nǎi / nǐ | Common | — | 2224 | 4427 | — |
| 镑 | bàng | Simplified | — | 2235 | 3246 | 2515 |
| 捅 | tǒng | Common | 7 | 2264 | 2566 | 3361 |
| 扳 | bān / pān | Common | 7 | 2279 | 3378 | 3169 |
| 莓 | méi | Common | — | 2283 | 2315 | 4076 |
| 屉 | tì | Simplified | 7 | 2510 | 2827 | 3127 |
| 榈 | lǘ | Simplified | — | 2590 | 3883 | 3971 |
| 撬 | qiào | Common | 7 | 2681 | 2972 | 3613 |
| 嗒 | dā / tà | Common | — | 2771 | — | 3497 |
| 蘑 | mó | Common | 7 | 2777 | 2914 | 3528 |
| 蟑 | zhāng | Common | — | 2795 | 2853 | 4269 |
| 拧 | níng / nǐng / nìng | Simplified | 7 | 2807 | 2172 | 3178 |
| 跷 | qiāo | Simplified | 7 | 2836 | 3772 | 3720 |
| 乓 | pāng | Common | 4 | 2871 | 3051 | 3502 |
| 啪 | pā | Common | — | 2939 | 2121 | 2812 |
| 糙 | cāo | Common | 7 | 2943 | 2459 | 3118 |
| 坨 | tuó | Common | — | 2950 | 2806 | 5617 |
| 酮 | tóng | Common | — | 2952 | 3619 | 3905 |
| 焊 | hàn | Common | — | 2961 | 3573 | 4087 |
| 碱 | jiǎn | Common | — | 2968 | 3359 | 2872 |
| 胰 | yí | Common | — | 2968 | 3530 | 3238 |
| 羁 | jī | Simplified | — | 2994 | 2951 | 3297 |
| 乒 | pīng | Common | 4 | 3030 | 3051 | 3447 |
| 嘀 | dí / dī | Common | 7 | 3043 | 3436 | 3299 |
| 咚 | dōng | Common | — | 3048 | 3313 | 2950 |
| 嘣 | bēng | Common | — | 3053 | 3904 | 5034 |
| 桨 | jiǎng | Simplified | 7 | 3053 | 3805 | 2939 |
| 踹 | chuài | Common | 7 | 3053 | 2816 | 4485 |
| 淌 | tǎng | Common | 7 | 3069 | 3100 | 2994 |
| 喳 | zhā / chā | Common | — | 3114 | — | 3311 |
| 咔 | kā / kǎ | Common | — | 3130 | 2532 | 3754 |
| 喱 | lí / lǐ | Common | — | 3166 | 3148 | 5879 |
| 嗦 | suō | Common | 7 | 3168 | 2926 | 3089 |
| 瘪 | biě | Simplified | — | 3183 | 3692 | 3812 |
| 搐 | chù | Common | — | 3187 | 4004 | 3680 |
| 钙 | gài | Simplified | 7 | 3217 | 3318 | 2951 |

## HSK 1–6 characters with completely missing etymology (28)

她乓乒卧挖痴砸揍垮捅扳屉撬蘑拧跷糙嘀桨踹淌嗦钙胚叼撵腼溉

## Complete list of all 1050 completely missing characters

她噢痴砸挖卧妞娅哟揍喽铐垮肮妳镑捅扳莓屉榈撬嗒蘑蟑拧跷乓啪糙坨酮焊碱胰羁乒嘀咚嘣桨踹淌喳咔喱嗦瘪搐钙剁羹胚叼馊遢撂嘭嚓烩钚円蓓呣腮躏撵漩嚯孢呯碉摁蚱噻獾摒囔捱蟾淄椿傣镍哞嬷嗖崴碴嵋琏噼榔蚪蝌咂腼蹿吡攥蚯挝铂鹊溉囤猡踮唷吋罡吆踱鲟渲焖搡跚吔忑掮臃鹃卍猕绱螨嗪彛啕踉锃锆噘氩喏砣邢馍髂哐蓖钹恹抿渋犄榉烃耷藿钡铆沣椤萘跩靛咣菪蟌轱铪墒壑赅蹚荭凇垛婌碜旯蛐鏖铡镉乩唰嗵樋潵镓麂锟邝伕噔囫嶋愫擞胼蜱鳀茯呲咘啫嘁囵婫徕朲瘆砟箐肄褡跐呤峁忪撘旎粑蝰醌鎳钎锗饽骍骻髈鸸硎匦窸呋啨啷喲怄戗挲撺溏炆狨痦癍肟蛳螅鏊魟鹋赜媸崆橛缂饧臁珏芾淝潆崮呖呡喯嗉嘙噙岷崁巯悻慠扽桲棂楦檫汴煸獐獴瑭砜砹茚蜣袮裢钆铟锇锛锨锿镅镚関鲮咭碚芎嘧濉砉阌嗍裰馓蟛傈庥搿蒺跹笸砩蠊佪冼卐哬唗唢啶嗐嗱垡姃姮嬅対峒崂彵憷挕搛旽暪暻朷柛梾棅棶榘榚榫氽沷渼滦煊爀犳狲猢玢痝硐磞祾秸筘筣糍艄艉芚莐萜萳蔢蘩蚴蛃蛌蛗蟃裥趔遒鎇钔钽铕铯铷锎锕锘锝锫镄镎镢镧阃颀骝骟骯魨鰎鰤鲳鲹鴅崾僳胨鳊獯昀熘炝钪崃勐鹨厍鞒熳碡锩蛑咴艏耪鹁獬罘洳渑芤焐檩骱舨魈诼肷钭螬裉嫘蝽鐾暌罱岿唿蕖狍袼庀煳蚰蘼槔堞硖嵛鹱嫒塬肀裣仫崤鹪庹舾籼岣锼睃鸺筇桤炻磙鹮菘馇葜煺肜砬蒴硇鞲吣荸锪眬胩趵僬槠榍撄嵫糌砘鄹崦铌缑魆岜镪苈籀褙桕艨髹桫岽垧骺嫜砑腧鹣舴傺磲葶鹛戽璺瘰碥劂螋塄仵氆镔蚺躞茛樨礅胬铖粞菝岙漶貊舭艋蕻狁堙菥萏搠惝哚鲴趱鳑觫蒗篌犰狳埝磉攮箜脒脞唣埯谫瘐鸰栳饸蓣薤鲞蔌夼眍饹螵鸊堍揸滏蒽赕躜鹡埭臌礓茌捃鳓镩耧舡臜礞茼滠澉骕耱榀坜恝镙耖鳘溻茺鱥筢鬏廒葙楱鼱箢瘊鶺蟭韰镲檑腙痖蓰疰腽痄臢苠骒戤铞筼冁踘蟓鵲趦膲鈣驌糢沩颼踺齄褵苘掭藘鰟虰驎苲脎墚搌哳耥醑稆筻醃縩襫醄鵂踥铹羈塥鶊鷿躉鳋鹒瞜尜罙蛜蹡膪鸘鹙蓔癀驦鹠簹蕷賅鋇鯗鶓舋岍蕒蟢礤鷦銲骣鱀鴒㐄㒓㓹㔝㔾㖖㖮㗿㘉㘓㜕㜰㞋㧜㬅㴑㴝㵒㵘㿽䆸䋿䓣䔈䕭䗿䚩䠩䡛䬕䱀䱽䲅䲖䴉䶕䶪䶱丷乶亜伄伈佉侌侷俉俻倻傕僱儎儸凈匛匭卆卪厪呿咑哱唅唎唓唝啇喼嗊嗩嘍噝嚝嚻囒圇圙圤圥埄埧埲堧堲壢妠婭媠媷嬦嬭孄屃屜屭屻嵼嶗嶡巆巋巵弪弮弳彸徠忕恓慪憍憹懨懮戧払扢拤掱摀撖撾擰擻攆攛敪旲旹暋曱柂桒梖棻椥椪楪榲榿槜槳槺樆檃櫆櫚櫸欞欮殗毪気氶洑浽湣滺潽澠烴焢焫煆熥燜燴爌牤牮犪狉猇猻獼玥珅珤痯癟皒皻瞘矓碹礡禚稨笓筀筜篔篹簉簖絘絻継綞綷繂耔耠聻腖膃膗臲艻芿苶茳萠葄蒀蒎蒕蕠藒蘵虆螄蟎蟏蟟蠨袯褟褳訁訩誙諙謅豙豱貟賙賾贑赸躘躚躥躪軤軲迶鄋酕醓釺鈄鈬鉚鉝鉧鉾銕銬鋥鋯錀錒錕鍁鍶鎊鐽鑔鑭铘铴閦閫隡靑頕頾颮飀飬餄餎餑餿饃饊馿騮骦骽髵魢魺鮿鯄鯧鯪鯷鰛鰦鰮鱘鱠鱭鲺鴔鴯鵑鵓鶖鶵鶹鶼鹴麕鼅齙龺𠬶𠯑𡗗𣪠𧢝𨭎𪘲𬛸𬜯𰸊

## Reproduction

- Machine-readable report: [missing-etymology.json](missing-etymology.json)
- Generate / check: `node scripts/audit-missing-etymology.mjs --write` / `--check`
