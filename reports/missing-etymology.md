# Missing etymology sources audit

Evaluates all **10127** selectable `Characters` records using
the app's shared etymology adapters (`etymologyView` and `inheritableCounterpart`).
Simplified characters that inherit notes in place from their Traditional
counterpart are excluded from the missing count.

## Coverage breakdown

| Category | Characters | Counted as missing? |
| --- | ---: | --- |
| Own exact headword (`exact-headword`) | 6384 | No |
| Simplified inheriting Traditional (`inheritableCounterpart`) | 1414 | No (excluded) |
| Related-form / source-headword link only (`related.length > 0`) | 473 | No (linked form available) |
| **Completely missing (no Howell, Shuowen, or related form)** | **1856** | **Yes** |

### Completely missing by script and usage

- **By script**: Common `1090`, Simplified `390` (their Traditional counterparts also lack Howell/Shuowen), Traditional `301`, unclassified `75`.
- **In HSK 1–6 vocabulary words**: `185`
- **In SUBTLEX-CH**: `869`
- **In Chipola**: `434`
- **In Written (Jun Da)**: `1252`

## Top 50 completely missing characters by spoken/written rank

| Glyph | Pinyin | Script | HSK | SUBTLEX | Chipola | Written |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 们 | men | Simplified | 1 | 7 | 17 | 13 |
| 吗 | ma / má / mǎ | Simplified | 1 | 26 | 132 | 453 |
| 她 | tā | Common | 1 | 33 | 123 | 91 |
| 吧 | ba / bā / biā | Common | 1 | 40 | 109 | 470 |
| 真 | zhēn | Common | 1 | 54 | 101 | 204 |
| 做 | zuò | Common | 1 | 56 | 63 | 246 |
| 啊 | a / ā / á / ǎ / à | Common | 2 | 58 | 74 | 753 |
| 怎 | zěn | Common | 1 | 59 | 127 | 382 |
| 呢 | ne / ní | Common | 1 | 104 | 90 | 383 |
| 找 | zhǎo | Common | 1 | 110 | 249 | 466 |
| 哪 | nǎ / na / né / něi / nuó | Common | 1 | 142 | 251 | 652 |
| 帮 | bāng | Simplified | 2 | 164 | 379 | 769 |
| 嘿 | hēi | Common | 6 | 194 | 2579 | 2423 |
| 嗯 | ǹg / en / ēn / èn | Common | 4 | 237 | 793 | 2042 |
| 查 | chá / zhā | Common | 3 | 255 | 771 | 459 |
| 噢 | ō / òu | Common | — | 267 | 3787 | 2347 |
| 嗨 | hāi | Common | — | 301 | 1918 | 3294 |
| 够 | gòu | Simplified | 4 | 316 | 215 | 538 |
| 呃 | è | Common | — | 324 | 1743 | 3173 |
| 卡 | kǎ / qiǎ | Common | 3 | 360 | 708 | 717 |
| 蛋 | dàn | Common | 1 | 366 | 927 | 1387 |
| 搞 | gǎo | Common | 5 | 376 | 563 | 1146 |
| 您 | nín | Common | 1 | 396 | 713 | 726 |
| 啦 | la / lā | Common | 6 | 472 | 1384 | 1194 |
| 另 | lìng | Common | 4 | 501 | 345 | 489 |
| 喂 | wèi / wéi | Common | 1 | 579 | 1874 | 1988 |
| 偷 | tōu | Common | 6 | 616 | 1174 | 1284 |
| 奶 | nǎi | Common | 1 | 739 | 824 | 1278 |
| 傻 | shǎ | Common | 5 | 760 | 1406 | 1989 |
| 瞧 | qiáo | Common | 6 | 763 | 2422 | 1551 |
| 懂 | dǒng | Common | 2 | 768 | 638 | 1211 |
| 蒂 | dì | Common | 7 | 769 | 1880 | 1429 |
| 碰 | pèng | Common | 5 | 777 | 978 | 1371 |
| 咱 | zán / zá | Common | 3 | 800 | 298 | 1265 |
| 卫 | wèi | Simplified | 3 | 802 | 1011 | 669 |
| 举 | jǔ | Simplified | 4 | 837 | 722 | 586 |
| 丢 | diū | Simplified | 3 | 884 | 1294 | 1639 |
| 扰 | rǎo | Simplified | 4 | 927 | 1238 | 1483 |
| 啡 | fēi | Common | 2 | 959 | 810 | 2326 |
| 咖 | kā / gā | Common | 2 | 964 | 770 | 2379 |
| 妮 | nī / ní | Common | — | 992 | 1883 | 2124 |
| 档 | dàng / dǎng | Simplified | 5 | 998 | 1075 | 1787 |
| 啥 | shá / shà | Common | — | 1060 | 568 | 2082 |
| 痴 | chī | Common | 7 | 1088 | 2379 | 2225 |
| 绑 | bǎng | Simplified | 7 | 1119 | 1580 | 2421 |
| 桌 | zhuō | Common | 1 | 1150 | 1037 | 1193 |
| 躲 | duǒ | Common | 5 | 1164 | 1740 | 1644 |
| 窗 | chuāng | Common | 4 | 1165 | 1267 | 1074 |
| 沉 | chén | Common | 5 | 1192 | 954 | 747 |
| 砸 | zá | Common | 7 | 1193 | 1870 | 2456 |

## HSK 1–6 characters with completely missing etymology (185)

们吗她吧真做怎呢找哪蛋您喂奶桌啊帮懂啡咖踢查卡咱卫丢瓶净啤朵矿瘦筷嗯够另举扰窗垃圾烤躺账趟抬污棵羡乓乒搞傻碰档躲沉拖拼卧挣哎泪慎喻嘿啦偷瞧挖涉脖鉴尴砍氧踩棕侄艳嗓岗歪碳蚂粥媳晾蒂痴绑砸扯盯乖耍趴甩哼揍爹噩瞄勋橱歧垮碟舔颠嚷啰捅扳膛叮皂蹦跤凳屉咕撇咐吩瘫撬憋岔掺菇痪榨扒蘑瞪炖瘸拧跷螃呛啃拴揪惭咧糙遛捍掰疙瘩嘀桨踹盹淌丐巅嗦惦睬钙愣胚叼捂刨拎澈刁涮撵恿狈瞅蛀籽煲腼溉沏挎夯

## Complete list of all 1856 completely missing characters

们吗她吧真做啊怎呢找哪帮嘿嗯查噢嗨够呃卡蛋搞您啦另喂偷奶傻瞧懂蒂碰咱卫举丢扰啡咖妮档啥痴绑桌躲窗沉砸拖瓶垃圾净扯婊踢烤盯啤乖耍拼躺挖卧咪账唔坞咒朵挣妞趴甩涉哎趟抬哼佬污娅脖鉴哟揍泪尴砍爹氧榄踩橄矿棕瘦槟噩瞄侄喽铐慎圳勋橱歧垮碟舔颠艳嗓肮嚷妳镑啰棵岗捅喻扳歪莓柠檬膛叮皂蹦碳跤凳屉咕撇咐鱿崽榈婶吩瘫羡撬蚂憋孽岔掺嘟熔菇痪妍榨嗒嗡扒蘑瞪氯炖瘸蟑拧氢吱跷螃氪唧乓呛骷煞哒啃拴哔揪虱惭啪咧糙遛嗝坨酮焊粥碱胰噜毓胺泵羁捍掰乒苯疙瘩嘀咚氨嘣桨踹盹淌烊厩氮酶烷喳丐咔裆鹉喵嚎孬巅喱嗦埔惦硅铝瘪睬搐钠瞌焘钙墩剁羹皖媳甭菈愣噗胚晾赣叼捂呸馊箍遢刨撂筷嘭嚓睿酯伢烩拎氰叁婷钚円坍掂蓓氟澈飚刁呣钛腮涮躏啵偌烯钾仨屌镰鹌撵嗬昊掳漩嚯孢呯碉蜇蟀恿狈咩摁蚱噻獾嘞摒镁囔捱瞅蟾淄椿蛀梆碘蜍酚铀鞑籽跺傣莴镍哞嘢嬷祂咝砷嗖崴碴锌哝氦茴嵋怦牠铵琏噼榔摞蚪蝌皈篾屄咂煲腼蹿镭吡搽攥犸蚯衩雯挝赊犁肽蔻铂鹊溉箩猓囤懵猡踮簌唷吋戟锂罡吆苜嗄蓿踱鲟渲焖醛淞搡跚吔忐忑掮隠臃喆漪蚜鳖鹃卍桉猕绱螨诌匝嗪彛飕哧啕嗲毗沏趸踉锃锆鬃鹕噘恵挎沢癔铰氩狰矬哌喏楞焗砣邢馍髂蟮偈哐犟胭蓖钹锶龅濂恹抿渋犄砝缜觑醚鸢唑仃坯擀榉烃耷肼藿蚝钡铆馕沣椤勛萘跩靛咣斓穂荽菪蟌轱钸铪墒伲嘚壑巻氖浜溴肏膺诓赅蹚酞荭凇佘呔垛婌氙氡瘙碜跶尕旮旯榕氚沪炔蛐鏖铡锰镉鸬乩丟唰嗵岘怔樋潵硌硒笤镓麂滢锟邝伕噔囫嶋徳愫擞熵珞瓤糨胼蜱鳀苁茯佟呲咘哏啫嗟嘁囵婫嵴徕朊朲瘆砟箐綁肄蝻衛褡跐鳝蠼呤峁揿喹塚忪搧撘擾旎瑢粑腈菡蔵蝰裇醌鈦鎳钎钨铱锗镴饽馐骍骻髈髯鳌鸸黢硎羿兖焓镏匦窸呋啨啷喲噶圡嫦孖怄戗挲撸撺溏炆狨甴痦痧癍矽肟膦蛳螅蠔鏊铋锔魟鲀鲥鹋鹾赜蛴媸蛞崆橛矸缂蒯饧臁虼珏岢芾淝鲎潆崮畲乜們凖呖呡唦唻喯嗆嗉嘙噙嚐囡埇夯娌尓岀岷崁巔巯悻慠扦扽抷桲棂楦榅檫毽汴滝瀬煅煸獐獴瑭砜砹腚茚蜣蝈袮裢褔賒辺酐鈈钆铑铟锇锛锨锿镅镚関餠鲮咭洱芏琊碚芎嘧浠蚧鎏濉砉嵊阌嗍裰笾踅馓蟛氘垅汊傈庥跞搿蒺垭苄跹笸砩蠊佪佷俬冇冚冧冼匾卐卨叅咹哬唗唛唢唵啉啶嗐嗱噚囍垡増奁姃姛姮嬅孭宼対峒崂崗広廹彵憷扡抺挕捯搋搛擳旽暪暻朷柒柛柺桖梾棅棰棶楽榘榚榫樑櫈氹氽沷淚渕渼滦潲煊煫爀犳狲猢玢玮甏畳痝瘈盳硐磞祾秸稲筘筣簘糍糬缷胍脲艄艉芚莐莰萜萳蔢薫蘩蚴蚵蛃蛌蛗蟃裥譲趔蹓蹺躂辋遒酰醣鎇鑚鑫钌钒钔钕钰钷钽铈铕铥铯铷铼锍锎锕锘锝锫镄镎镢镤镥镧镨阃頼颀骝骟骯髙魨鰎鰤鲙鲳鲹鳮鴅鶘鸶麺齑崾僳胨鳊苤雎獯昀熘炝屙牯钪崃勐玳畈鹨凼厍鞒佤熳钼铧碡埙锩虿蛑咴艏耪鹁獬闫滟聃罘洳渑灞羰芤隳焐亓檩骱羧舨魈甙蛏诼肷钭螬裉嫘蝽鐾暌罱岿唿蕖狍袼嵝庀煳蚰苊蘼槔堞硖嵛鲃鹱嫒塬肀裣仫崤钇鹪鲚庹舾籼幛岣瑷锼铒睃鸺筇戥逄桤炻磙醭鹮菘馇獍葜湓垴煺蹀肜砬硭酽蒴硇鞲漯橥吣荸锪眬胩锞趵僬祎槠榍撄嵫糌滹砘谳鄹崦狺舯铌缑魆蕹岜镪苈缍顸籀叻猞褙吖猁砼颟桕艨髹桫葸岽螓垧骺揎嫜砑薷腧鵰鹣舴傺磲葶杩鹛箨吲嫫戽璺瘰碥劂孓螋塄碲仵氇氆烀镔囝犴蚺躞襻茛樨昝酡礅衖劁胬铖粞菝岙漶貊舭艋蕻狁堙菥萏搠惝哚鲴狴趱疬赒鳑觫鲦蒗篌卺犰狳埝磉瞇攮箜摅脒钬鐮攉脞耵唣埯谫瘐鸰栳饸蓣郄薤鲞坭蔌夼眍饹鉀螵鸊汆堍揸滏蒽赕躜鹡猹埕舉埭腩臌礓茌捃鳓镩耧蜞舡鰲臜岈礞茼滠澉骕飑耱榀舖坜恝镙镱耖鳘瞓溻滗眳茺礦鱥觱蔸泖犋耩筢鬏劐廒葙仉氕楱鼱箢瘊鶺蟭鉄韰镲揞檑腙痖蓰鸂疰讞铽鈾腽痄臢苠骒戤铞耢筼冁踘蟓鵲趦膲螞鈣驌糢沩颼沲踺钶鲼齄褵苘掭猸脶鹍佧脷艷軃藘餵鰟鱉虰驎荬犏苲脎墚搌哳耥醑稆筻漤藇醃窾縩襫醄鵂踥铹羈塥鈉鈺顛鶊鷿饈鋅躉鳋鹒瞜巛蒭蒈尜轷罙蛜蹡垌膪鸘鹙蓔赑蹧癀驦鹠簹蕷賅鈽鋇鋰鯗鳶鶓鈆荮舋岍蕒蟢礤鵪鷦銲骣鱀鴒㐄㐅㐌㐫㐬㔾㝉㝛㝵㡭㢆㧜㽞㿽䕭䘏䙴䜙䠀䧹䰟䰾䴉丷乑乗乶乹乿亠亹伄伈佉侌侷俉倻偺傕僱儅儸兗冋冝冫凈凢剷劄勈匛匭卄卌卝卪厪厹吂咑咾哱唅唎唘唚唝啇喒喼嗊嗎嗩嗶嘍嘜嘠噠噥嚕囉囙囬圇圙圤圼垯埄埗埡埲埳堃堧堿塕塢塲壢夠奩婭媠媷嫑嬭嬸実尙尷屃屜屭峴嶗嶡嶪巆巋巠巵帰幫廄弪弮弳彟彸徠忕恓惪愽慚慪慼憹懨懮戜戧払扢拤挼掙掱摀摻撖撡撳撾擄擰擻擼攆攛敪敻斕旉旲旾昚昬昷暋暠暡曱桒棻椥椪楳榲榿槑槕槜槳槺樆檃檔檳檸櫆櫚櫥櫫櫸欖欞欮歛歨殗殸毪気氜氫氶汒洣洰浉浽湉湣湴湼滊滬潽澠炏烕烴焢煆熥熰燜燴燾爌牤牮犎犪犾狉狽猇猙猳猻玡玥珅珤瑋瑯璚璦甪畐畧畾瘓癟癧癱皒皻瞈瞘矓砳碹礡禕禚秌稨笓筀筕筜篔篹簉簖籮粿紥絘絻綷罓耂耔耠腖膃膗臱臲舘艻芿苶茳萠葄蒎蕑蕠藒蘓蘵螄蟈蟎蟏蟟蠨蠮袯褟褳襠覷訁誆誙諙謅譭讃豙豱貇賉賙賛賬賾贔贛赸躚躥躪軲迶遀鄋酕釩釺鈄鈬鉚鉧鉸鉾銨銬銾鋁鋥鋦鋯錒錕錳鍁鎂鎊鎢鎦鑒鑔鑞鑭铘铴閦閫陏隡靑韃飬餄餎餑餿饃饊饢馿騮骦魷鯧鯪鯷鰣鱆鱔鱘鱠鲺鴔鴯鵑鵓鵡鵾鶖鶹鶼鸕鹴齉齙龡龥龹龺𠈌

## Reproduction

- Machine-readable report: [missing-etymology.json](missing-etymology.json)
- Generate / check: `node scripts/audit-missing-etymology.mjs --write` / `--check`
