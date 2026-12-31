#!/usr/bin/env python3
"""Build the Measure Words (量词) grammar lesson package (245 entries).

Validates the lesson, then writes only
  importer/data/lessons/Mandarin_Grammar_Lesson_Measure_Words_v1.0.0_taxonomy-v2.0.0.zip
holding README.md and the four-file lesson ZIP (JSON, HTML, Markdown, report.md).
Install it with import-lesson-measure-words.py, which pins the printed SHA-256;
raise VERSION and update that pin whenever the content changes. Requires jsonschema.
"""
from __future__ import annotations

import hashlib
import io
import json
from pathlib import Path
import sys
import unicodedata
import zipfile

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
CORE = ROOT / 'src/data/study_lessons/core'
STEM = 'GRAMMAR_LESSON_MEASURE_WORDS'
VERSION = '1.0.0'
OUT_ZIP = ROOT / f'importer/data/lessons/Mandarin_Grammar_Lesson_Measure_Words_v{VERSION}_taxonomy-v2.0.0.zip'

sys.path.insert(0, str(CORE))
import generate_lesson
import validate_core

# (num, simp, trad_or_None, pinyin, usage_en, ex_phrase, ex_pinyin, ex_en, sentence_or_None)
TIERS = [
    ('P1 · Essential', 'p1-essential', [
        (1, '个', '個', 'gè', 'general classifier', '一个人', 'yí ge rén', 'a person', '我有一个问题。(Wǒ yǒu yí ge wèntí.) — I have a question.'),
        (2, '本', None, 'běn', 'bound publications', '一本书', 'yì běn shū', 'a book', '我买了两本书。(Wǒ mǎi le liǎng běn shū.) — I bought two books.'),
        (3, '张', '張', 'zhāng', 'flat objects and surfaces', '一张票', 'yì zhāng piào', 'a ticket', '请给我两张票。(Qǐng gěi wǒ liǎng zhāng piào.) — Two tickets, please.'),
        (4, '只', '隻', 'zhī', 'animals and single members of pairs', '一只猫', 'yì zhī māo', 'a cat', '我家有两只猫。(Wǒ jiā yǒu liǎng zhī māo.) — We have two cats at home.'),
        (5, '杯', None, 'bēi', 'cupfuls', '一杯水', 'yì bēi shuǐ', 'a glass of water', '我想喝一杯茶。(Wǒ xiǎng hē yì bēi chá.) — I’d like a cup of tea.'),
        (6, '件', None, 'jiàn', 'clothing, matters, items', '一件衣服', 'yí jiàn yīfu', 'an item of clothing', '这件衣服很贵。(Zhè jiàn yīfu hěn guì.) — This garment is expensive.'),
        (7, '次', None, 'cì', 'occurrences', '两次', 'liǎng cì', 'twice', '我去过北京两次。(Wǒ qùguo Běijīng liǎng cì.) — I’ve been to Beijing twice.'),
        (8, '条', '條', 'tiáo', 'long objects, roads, fish, messages', '一条鱼', 'yì tiáo yú', 'a fish', '我收到了一条消息。(Wǒ shōudào le yì tiáo xiāoxi.) — I received a message.'),
        (9, '位', None, 'wèi', 'people, respectfully', '一位老师', 'yí wèi lǎoshī', 'a teacher', '我们有三位客人。(Wǒmen yǒu sān wèi kèrén.) — We have three guests.'),
        (10, '瓶', None, 'píng', 'bottlefuls', '一瓶水', 'yì píng shuǐ', 'a bottle of water', '请买两瓶牛奶。(Qǐng mǎi liǎng píng niúnǎi.) — Please buy two bottles of milk.'),
        (11, '辆', '輛', 'liàng', 'wheeled vehicles', '一辆车', 'yí liàng chē', 'a car', '他买了一辆新车。(Tā mǎi le yí liàng xīn chē.) — He bought a new car.'),
        (12, '家', None, 'jiā', 'businesses and households', '一家餐厅', 'yì jiā cāntīng', 'a restaurant', '附近有一家医院。(Fùjìn yǒu yì jiā yīyuàn.) — There is a hospital nearby.'),
        (13, '双', '雙', 'shuāng', 'matched pairs', '一双鞋', 'yì shuāng xié', 'a pair of shoes', '我需要一双筷子。(Wǒ xūyào yì shuāng kuàizi.) — I need a pair of chopsticks.'),
        (14, '块', '塊', 'kuài', 'pieces, chunks, colloquial yuan', '一块蛋糕', 'yí kuài dàngāo', 'a piece of cake', '这个五块钱。(Zhège wǔ kuài qián.) — This costs five yuan.'),
        (15, '些', None, 'xiē', 'indefinite plural quantity', '一些水果', 'yì xiē shuǐguǒ', 'some fruit', '我买了一些水果。(Wǒ mǎi le yì xiē shuǐguǒ.) — I bought some fruit.'),
        (16, '点', '點', 'diǎn', 'small indefinite quantity', '一点水', 'yì diǎn shuǐ', 'a little water', '我想喝一点水。(Wǒ xiǎng hē yì diǎn shuǐ.) — I’d like a little water.'),
        (17, '碗', None, 'wǎn', 'bowlfuls', '一碗饭', 'yì wǎn fàn', 'a bowl of rice', '我要一碗面。(Wǒ yào yì wǎn miàn.) — I’d like a bowl of noodles.'),
        (18, '支', None, 'zhī', 'pens, slender objects, teams', '一支笔', 'yì zhī bǐ', 'a pen', '你有一支笔吗？(Nǐ yǒu yì zhī bǐ ma?) — Do you have a pen?'),
        (19, '把', None, 'bǎ', 'handled objects and handfuls', '一把伞', 'yì bǎ sǎn', 'an umbrella', '门口有一把伞。(Ménkǒu yǒu yì bǎ sǎn.) — There is an umbrella by the door.'),
        (20, '种', '種', 'zhǒng', 'kinds and types', '一种水果', 'yì zhǒng shuǐguǒ', 'a kind of fruit', '这里有三种茶。(Zhèlǐ yǒu sān zhǒng chá.) — There are three kinds of tea here.'),
        (21, '份', None, 'fèn', 'portions, copies, documents', '一份菜单', 'yí fèn càidān', 'a menu', '我要一份炒饭。(Wǒ yào yí fèn chǎofàn.) — I’d like one serving of fried rice.'),
        (22, '台', None, 'tái', 'machines and devices', '一台电脑', 'yì tái diànnǎo', 'a computer', '公司买了两台电脑。(Gōngsī mǎi le liǎng tái diànnǎo.) — The company bought two computers.'),
        (23, '间', '間', 'jiān', 'rooms', '一间房', 'yì jiān fáng', 'a room', '我们订了一间房。(Wǒmen dìng le yì jiān fáng.) — We booked a room.'),
        (24, '层', '層', 'céng', 'layers and floors', '三层楼', 'sān céng lóu', 'three floors', '这栋楼有五层。(Zhè dòng lóu yǒu wǔ céng.) — This building has five floors.'),
        (25, '遍', None, 'biàn', 'complete repetitions', '一遍', 'yí biàn', 'once through', '请再说一遍。(Qǐng zài shuō yí biàn.) — Please say it again.'),
        (26, '所', None, 'suǒ', 'institutions', '一所学校', 'yì suǒ xuéxiào', 'a school', '附近有一所大学。(Fùjìn yǒu yì suǒ dàxué.) — There is a university nearby.'),
        (27, '座', None, 'zuò', 'large fixed structures and mountains', '一座山', 'yí zuò shān', 'a mountain', '河上有一座桥。(Hé shàng yǒu yí zuò qiáo.) — There is a bridge over the river.'),
        (28, '口', None, 'kǒu', 'household members, mouthfuls', '三口人', 'sān kǒu rén', 'three family members', '我家有三口人。(Wǒ jiā yǒu sān kǒu rén.) — There are three people in my family.'),
        (29, '群', None, 'qún', 'groups and crowds', '一群孩子', 'yì qún háizi', 'a group of children', '一群孩子在玩。(Yì qún háizi zài wán.) — A group of children is playing.'),
        (30, '段', None, 'duàn', 'sections, intervals', '一段时间', 'yí duàn shíjiān', 'a period of time', '我在这里住了一段时间。(Wǒ zài zhèlǐ zhù le yí duàn shíjiān.) — I lived here for a while.'),
    ]),
    ('P2 · Common', 'p2-common', [
        (31, '封', None, 'fēng', 'letters', '一封信', 'yì fēng xìn', 'a letter', None),
        (32, '句', None, 'jù', 'sentences and utterances', '一句话', 'yí jù huà', 'a sentence', None),
        (33, '首', None, 'shǒu', 'songs and poems', '一首歌', 'yì shǒu gē', 'a song', None),
        (34, '部', None, 'bù', 'films, books, devices', '一部电影', 'yí bù diànyǐng', 'a film', None),
        (35, '场', '場', 'chǎng', 'events, performances, matches', '一场比赛', 'yì chǎng bǐsài', 'a match', None),
        (36, '顿', '頓', 'dùn', 'meals and scoldings', '一顿饭', 'yí dùn fàn', 'a meal', None),
        (37, '套', None, 'tào', 'sets and suites', '一套衣服', 'yí tào yīfu', 'a set of clothes', None),
        (38, '对', '對', 'duì', 'pairs, couples', '一对夫妻', 'yí duì fūqī', 'a married couple', None),
        (39, '盒', None, 'hé', 'boxfuls', '一盒鸡蛋', 'yì hé jīdàn', 'a box of eggs', None),
        (40, '包', None, 'bāo', 'packages', '一包饼干', 'yì bāo bǐnggān', 'a packet of biscuits', None),
        (41, '袋', None, 'dài', 'bagfuls', '一袋米', 'yí dài mǐ', 'a bag of rice', None),
        (42, '盘', '盤', 'pán', 'platefuls', '一盘菜', 'yì pán cài', 'a plate of food', None),
        (43, '片', None, 'piàn', 'slices, flat pieces, expanses', '一片面包', 'yí piàn miànbāo', 'a slice of bread', None),
        (44, '颗', '顆', 'kē', 'small rounded objects', '一颗糖', 'yì kē táng', 'a candy', None),
        (45, '粒', None, 'lì', 'small grains', '一粒米', 'yí lì mǐ', 'a grain of rice', None),
        (46, '根', None, 'gēn', 'slender objects', '一根香蕉', 'yì gēn xiāngjiāo', 'a banana', None),
        (47, '棵', None, 'kē', 'plants and trees', '一棵树', 'yì kē shù', 'a tree', None),
        (48, '朵', None, 'duǒ', 'flowers and clouds', '一朵花', 'yì duǒ huā', 'a flower', None),
        (49, '头', '頭', 'tóu', 'large livestock', '一头牛', 'yì tóu niú', 'a cow', None),
        (50, '匹', None, 'pǐ', 'horses and bolts of cloth', '一匹马', 'yì pǐ mǎ', 'a horse', None),
        (51, '架', None, 'jià', 'aircraft and some machines', '一架飞机', 'yí jià fēijī', 'an airplane', None),
        (52, '艘', None, 'sōu', 'ships and boats', '一艘船', 'yì sōu chuán', 'a ship', None),
        (53, '栋', '棟', 'dòng', 'buildings', '一栋楼', 'yí dòng lóu', 'a building', None),
        (54, '幢', None, 'zhuàng', 'buildings', '一幢房子', 'yí zhuàng fángzi', 'a house', None),
        (55, '扇', None, 'shàn', 'doors and windows', '一扇门', 'yí shàn mén', 'a door', None),
        (56, '面', None, 'miàn', 'mirrors, flags, walls', '一面镜子', 'yí miàn jìngzi', 'a mirror', None),
        (57, '顶', '頂', 'dǐng', 'hats and tents', '一顶帽子', 'yì dǐng màozi', 'a hat', None),
        (58, '床', None, 'chuáng', 'quilts and blankets', '一床被子', 'yì chuáng bèizi', 'a quilt', None),
        (59, '盏', '盞', 'zhǎn', 'lamps', '一盏灯', 'yì zhǎn dēng', 'a lamp', None),
        (60, '幅', None, 'fú', 'paintings and pictures', '一幅画', 'yì fú huà', 'a painting', None),
        (61, '篇', None, 'piān', 'articles and essays', '一篇文章', 'yì piān wénzhāng', 'an article', None),
        (62, '页', '頁', 'yè', 'pages', '一页纸', 'yí yè zhǐ', 'a page', None),
        (63, '行', None, 'háng', 'rows and lines', '一行字', 'yì háng zì', 'a line of characters', None),
        (64, '字', None, 'zì', 'written characters (counting unit)', '三个字', 'sān ge zì', 'three characters', None),
        (65, '节', '節', 'jié', 'lessons, sections', '一节课', 'yì jié kè', 'a class period', None),
        (66, '堂', None, 'táng', 'classes', '一堂课', 'yì táng kè', 'a lesson', None),
        (67, '门', '門', 'mén', 'subjects, courses', '一门课', 'yì mén kè', 'a course', None),
        (68, '科', None, 'kē', 'academic subjects', '一科考试', 'yì kē kǎoshì', 'an exam in one subject', None),
        (69, '项', '項', 'xiàng', 'tasks, projects, enumerated items', '一项任务', 'yí xiàng rènwu', 'a task', None),
        (70, '笔', '筆', 'bǐ', 'transactions and sums', '一笔钱', 'yì bǐ qián', 'a sum of money', None),
    ]),
    ('P3 · Intermediate', 'p3-intermediate', [
        (71, '名', None, 'míng', 'people in formal counts', '一名学生', 'yì míng xuésheng', 'a student', None),
        (72, '员', '員', 'yuán', 'certain personnel, literary', '一员大将', 'yì yuán dàjiàng', 'a senior general', None),
        (73, '队', '隊', 'duì', 'organized groups', '一队士兵', 'yí duì shìbīng', 'a squad of soldiers', None),
        (74, '组', '組', 'zǔ', 'sets and groups', '一组数据', 'yì zǔ shùjù', 'a set of data', None),
        (75, '批', None, 'pī', 'batches', '一批货', 'yì pī huò', 'a batch of goods', None),
        (76, '排', None, 'pái', 'rows', '一排树', 'yì pái shù', 'a row of trees', None),
        (77, '列', None, 'liè', 'trains, columns', '一列火车', 'yí liè huǒchē', 'a train', None),
        (78, '班', None, 'bān', 'scheduled services, groups', '一班飞机', 'yì bān fēijī', 'a scheduled flight', None),
        (79, '趟', None, 'tàng', 'trips', '一趟旅行', 'yí tàng lǚxíng', 'a trip', None),
        (80, '回', None, 'huí', 'occasions, narrative chapters', '一回', 'yì huí', 'one occasion', None),
        (81, '下', None, 'xià', 'brief actions', '一下', 'yí xià', 'once briefly', None),
        (82, '声', '聲', 'shēng', 'sounds and utterances', '一声谢谢', 'yì shēng xièxie', 'a word of thanks', None),
        (83, '眼', None, 'yǎn', 'glances', '一眼', 'yì yǎn', 'a glance', None),
        (84, '刀', None, 'dāo', 'cuts, strokes of a knife', '一刀', 'yì dāo', 'one cut', None),
        (85, '拳', None, 'quán', 'punches', '一拳', 'yì quán', 'one punch', None),
        (86, '脚', '腳', 'jiǎo', 'kicks', '一脚', 'yì jiǎo', 'one kick', None),
        (87, '步', None, 'bù', 'steps', '一步', 'yí bù', 'one step', None),
        (88, '轮', '輪', 'lún', 'rounds', '一轮比赛', 'yì lún bǐsài', 'a round of competition', None),
        (89, '番', None, 'fān', 'extended actions or efforts', '一番努力', 'yì fān nǔlì', 'a sustained effort', None),
        (90, '阵', '陣', 'zhèn', 'bursts, spells', '一阵风', 'yí zhèn fēng', 'a gust of wind', None),
        (91, '场', '場', 'cháng', 'spells of rain, illness, experiences', '一场雨', 'yì cháng yǔ', 'a spell of rain', None),
        (92, '股', None, 'gǔ', 'streams, forces, smells', '一股香味', 'yì gǔ xiāngwèi', 'a waft of fragrance', None),
        (93, '道', None, 'dào', 'dishes, questions, lines, barriers', '一道菜', 'yí dào cài', 'a dish', None),
        (94, '则', '則', 'zé', 'news items, notices', '一则新闻', 'yì zé xīnwén', 'a news item', None),
        (95, '款', None, 'kuǎn', 'models and designs', '一款手机', 'yì kuǎn shǒujī', 'a phone model', None),
        (96, '类', '類', 'lèi', 'categories', '一类问题', 'yí lèi wèntí', 'a category of problems', None),
        (97, '样', '樣', 'yàng', 'kinds of things', '一样东西', 'yí yàng dōngxi', 'one thing', None),
        (98, '笔', '筆', 'bǐ', 'strokes in writing', '一笔', 'yì bǐ', 'one stroke', None),
        (99, '画', '畫', 'huà', 'strokes in character writing', '三画', 'sān huà', 'three strokes', None),
        (100, '卷', None, 'juǎn', 'rolls', '一卷纸', 'yì juǎn zhǐ', 'a roll of paper', None),
        (101, '册', '冊', 'cè', 'volumes', '一册书', 'yì cè shū', 'a volume', None),
        (102, '卷', None, 'juàn', 'volumes, scrolls', '第一卷', 'dì yī juàn', 'volume one', None),
        (103, '章', None, 'zhāng', 'chapters', '一章内容', 'yì zhāng nèiróng', 'a chapter of content', None),
        (104, '集', None, 'jí', 'episodes', '一集电视剧', 'yì jí diànshìjù', 'an episode of a TV series', None),
        (105, '期', None, 'qī', 'issues, installments', '一期杂志', 'yì qī zázhì', 'an issue of a magazine', None),
        (106, '届', '屆', 'jiè', 'editions, cohorts', '一届奥运会', 'yí jiè Àoyùnhuì', 'an edition of the Olympics', None),
        (107, '串', None, 'chuàn', 'strings, skewers', '一串葡萄', 'yí chuàn pútao', 'a bunch of grapes', None),
        (108, '束', None, 'shù', 'bundles, bouquets, beams', '一束花', 'yí shù huā', 'a bouquet', None),
        (109, '扎', None, 'zā', 'bundles', '一扎纸', 'yì zā zhǐ', 'a bundle of paper', None),
        (110, '捆', None, 'kǔn', 'tied bundles', '一捆柴', 'yì kǔn chái', 'a bundle of firewood', None),
        (111, '堆', None, 'duī', 'heaps', '一堆书', 'yì duī shū', 'a pile of books', None),
        (112, '摞', None, 'luò', 'stacks', '一摞书', 'yí luò shū', 'a stack of books', None),
        (113, '叠', '疊', 'dié', 'stacks of flat things', '一叠纸', 'yì dié zhǐ', 'a stack of paper', None),
        (114, '打', None, 'dá', 'dozens', '一打鸡蛋', 'yì dá jīdàn', 'a dozen eggs', None),
        (115, '箱', None, 'xiāng', 'boxfuls, crates', '一箱苹果', 'yì xiāng píngguǒ', 'a crate of apples', None),
    ]),
    ('P4 · Specialized', 'p4-specialized', [
        (116, '桶', None, 'tǒng', 'bucketfuls', '一桶水', 'yì tǒng shuǐ', 'a bucket of water', None),
        (117, '壶', '壺', 'hú', 'potfuls', '一壶茶', 'yì hú chá', 'a pot of tea', None),
        (118, '锅', '鍋', 'guō', 'potfuls of cooked food', '一锅汤', 'yì guō tāng', 'a pot of soup', None),
        (119, '盆', None, 'pén', 'basinfuls, potted plants', '一盆花', 'yì pén huā', 'a pot of flowers', None),
        (120, '勺', None, 'sháo', 'spoonfuls', '一勺糖', 'yì sháo táng', 'a spoonful of sugar', None),
        (121, '滴', None, 'dī', 'drops', '一滴水', 'yì dī shuǐ', 'a drop of water', None),
        (122, '罐', None, 'guàn', 'canfuls, jars', '一罐可乐', 'yí guàn kělè', 'a can of cola', None),
        (123, '筒', None, 'tǒng', 'cylindrical containers', '一筒羽毛球', 'yì tǒng yǔmáoqiú', 'a tube of shuttlecocks', None),
        (124, '篮', '籃', 'lán', 'basketfuls', '一篮水果', 'yì lán shuǐguǒ', 'a basket of fruit', None),
        (125, '碟', None, 'dié', 'small platefuls', '一碟花生', 'yì dié huāshēng', 'a small plate of peanuts', None),
        (126, '桌', None, 'zhuō', 'tablefuls', '一桌菜', 'yì zhuō cài', 'a tableful of dishes', None),
        (127, '车', '車', 'chē', 'vehicle loads', '一车货', 'yì chē huò', 'a truckload of goods', None),
        (128, '身', None, 'shēn', 'outfits, bodily coverage', '一身衣服', 'yì shēn yīfu', 'an outfit', None),
        (129, '脸', '臉', 'liǎn', 'facefuls, temporary measure', '一脸汗', 'yì liǎn hàn', 'a face covered in sweat', None),
        (130, '手', None, 'shǒu', 'skill, handwriting', '一手好字', 'yì shǒu hǎo zì', 'fine handwriting', None),
        (131, '肚子', None, 'dùzi', 'temporary measure of feelings', '一肚子气', 'yí dùzi qì', 'a bellyful of anger', None),
        (132, '截', None, 'jié', 'cut-off lengths', '一截绳子', 'yì jié shéngzi', 'a length of rope', None),
        (133, '节', '節', 'jié', 'sections, railway carriages', '一节车厢', 'yì jié chēxiāng', 'a railway carriage', None),
        (134, '枝', None, 'zhī', 'branches, cut flowers', '一枝玫瑰', 'yì zhī méigui', 'a rose', None),
        (135, '杆', None, 'gǎn', 'long-shafted implements', '一杆枪', 'yì gǎn qiāng', 'a gun', None),
        (136, '柄', None, 'bǐng', 'handled implements', '一柄剑', 'yì bǐng jiàn', 'a sword', None),
        (137, '枚', None, 'méi', 'coins, medals, small objects', '一枚硬币', 'yì méi yìngbì', 'a coin', None),
        (138, '丸', None, 'wán', 'pills, small balls', '一丸药', 'yì wán yào', 'a medicinal pill', None),
        (139, '瓣', None, 'bàn', 'segments, cloves', '一瓣蒜', 'yí bàn suàn', 'a clove of garlic', None),
        (140, '绺', '綹', 'liǔ', 'locks or strands', '一绺头发', 'yì liǔ tóufa', 'a lock of hair', None),
        (141, '缕', '縷', 'lǚ', 'fine strands, wisps', '一缕阳光', 'yì lǚ yángguāng', 'a ray of sunlight', None),
        (142, '丝', '絲', 'sī', 'traces, threads', '一丝希望', 'yì sī xīwàng', 'a glimmer of hope', None),
        (143, '抹', None, 'mǒ', 'streaks or touches of color', '一抹红色', 'yì mǒ hóngsè', 'a touch of red', None),
        (144, '轮', '輪', 'lún', 'round celestial objects', '一轮明月', 'yì lún míngyuè', 'a bright moon', None),
        (145, '弯', '彎', 'wān', 'crescent shapes', '一弯新月', 'yì wān xīnyuè', 'a crescent moon', None),
    ]),
    ('P5 · Advanced', 'p5-advanced', [
        (146, '眼', None, 'yǎn', 'wells and springs', '一眼井', 'yì yǎn jǐng', 'a well', None),
        (147, '孔', None, 'kǒng', 'cave dwellings, apertures', '一孔窑洞', 'yì kǒng yáodòng', 'a cave dwelling', None),
        (148, '尊', None, 'zūn', 'statues', '一尊佛像', 'yì zūn fóxiàng', 'a Buddha statue', None),
        (149, '具', None, 'jù', 'bodies, apparatus', '一具尸体', 'yí jù shītǐ', 'a corpse', None),
        (150, '副', None, 'fù', 'paired sets, expressions', '一副眼镜', 'yí fù yǎnjìng', 'a pair of glasses', None),
        (151, '袭', '襲', 'xí', 'robes, literary', '一袭长裙', 'yì xí chángqún', 'a long dress', None),
        (152, '领', '領', 'lǐng', 'robes, historical', '一领袈裟', 'yì lǐng jiāshā', 'a Buddhist robe', None),
        (153, '乘', None, 'shèng', 'sedan chairs, historical', '一乘轿子', 'yí shèng jiàozi', 'a sedan chair', None),
        (154, '尾', None, 'wěi', 'fish, formal or literary', '一尾鱼', 'yì wěi yú', 'a fish', None),
        (155, '峰', None, 'fēng', 'camels, specialized', '一峰骆驼', 'yì fēng luòtuo', 'a camel', None),
        (156, '窝', '窩', 'wō', 'litters', '一窝小狗', 'yì wō xiǎogǒu', 'a litter of puppies', None),
        (157, '胎', None, 'tāi', 'pregnancies, litters', '一胎小猪', 'yì tāi xiǎozhū', 'a litter of piglets', None),
        (158, '帮', '幫', 'bāng', 'informal groups', '一帮朋友', 'yì bāng péngyou', 'a bunch of friends', None),
        (159, '伙', None, 'huǒ', 'groups of people', '一伙人', 'yì huǒ rén', 'a group of people', None),
        (160, '拨', '撥', 'bō', 'successive groups', '一拨客人', 'yì bō kèrén', 'a group of guests', None),
        (161, '波', None, 'bō', 'waves of events or people', '一波游客', 'yì bō yóukè', 'a wave of tourists', None),
        (162, '宗', None, 'zōng', 'cases, transactions', '一宗案件', 'yì zōng ànjiàn', 'a legal case', None),
        (163, '桩', '樁', 'zhuāng', 'matters, cases', '一桩案子', 'yì zhuāng ànzi', 'a case', None),
        (164, '起', None, 'qǐ', 'incidents', '一起事故', 'yì qǐ shìgù', 'an accident', None),
        (165, '例', None, 'lì', 'cases, examples', '一例病例', 'yí lì bìnglì', 'one medical case', None),
        (166, '通', None, 'tōng', 'telephone calls, extended actions', '一通电话', 'yì tōng diànhuà', 'a telephone call', None),
        (167, '记', '記', 'jì', 'strikes, shots', '一记耳光', 'yí jì ěrguāng', 'a slap', None),
        (168, '发', '發', 'fā', 'rounds of ammunition', '一发子弹', 'yì fā zǐdàn', 'a round of ammunition', None),
        (169, '剂', '劑', 'jì', 'doses of medicine', '一剂药', 'yí jì yào', 'a dose of medicine', None),
        (170, '服', None, 'fù', 'doses of traditional medicine', '一服药', 'yì fù yào', 'a dose of medicine', None),
        (171, '贴', '貼', 'tiē', 'medicinal patches', '一贴膏药', 'yì tiē gāoyao', 'a medicinal plaster', None),
        (172, '泡', None, 'pāo', 'urination, colloquial', '一泡尿', 'yì pāo niào', 'a urination', None),
        (173, '撮', None, 'cuō', 'pinches', '一撮盐', 'yì cuō yán', 'a pinch of salt', None),
        (174, '捧', None, 'pěng', 'double handfuls', '一捧水', 'yì pěng shuǐ', 'a double handful of water', None),
        (175, '掬', None, 'jū', 'handfuls, literary', '一掬清水', 'yì jū qīngshuǐ', 'a handful of clear water', None),
        (176, '沓', None, 'dá', 'stacks of papers', '一沓文件', 'yì dá wénjiàn', 'a stack of documents', None),
    ]),
    ('Measurement unit', 'units', [
        (177, '斤', None, 'jīn', '500 grams in mainland China', '一斤苹果', 'yì jīn píngguǒ', '500 g of apples', None),
        (178, '公斤', None, 'gōngjīn', 'kilogram', '一公斤米', 'yì gōngjīn mǐ', 'a kilogram of rice', None),
        (179, '克', None, 'kè', 'gram', '五克盐', 'wǔ kè yán', 'five grams of salt', None),
        (180, '吨', '噸', 'dūn', 'metric tonne', '一吨货', 'yì dūn huò', 'a tonne of goods', None),
        (181, '两', '兩', 'liǎng', '50 grams in mainland China', '二两面', 'èr liǎng miàn', '100 g of noodles', None),
        (182, '升', None, 'shēng', 'litre', '一升水', 'yì shēng shuǐ', 'a litre of water', None),
        (183, '毫升', None, 'háoshēng', 'millilitre', '五十毫升水', 'wǔshí háoshēng shuǐ', '50 mL of water', None),
        (184, '米', None, 'mǐ', 'metre', '两米布', 'liǎng mǐ bù', 'two metres of cloth', None),
        (185, '厘米', None, 'límǐ', 'centimetre', '十厘米', 'shí límǐ', 'ten centimetres', None),
        (186, '毫米', None, 'háomǐ', 'millimetre', '五毫米', 'wǔ háomǐ', 'five millimetres', None),
        (187, '公里', None, 'gōnglǐ', 'kilometre', '三公里', 'sān gōnglǐ', 'three kilometres', None),
        (188, '里', '裡', 'lǐ', 'Chinese distance unit, 500 m in mainland China', '十里路', 'shí lǐ lù', 'five kilometres of road', None),
        (189, '尺', None, 'chǐ', 'traditional length unit', '一尺布', 'yì chǐ bù', 'one chi of cloth', None),
        (190, '寸', None, 'cùn', 'traditional length unit', '一寸', 'yí cùn', 'one cun', None),
        (191, '英寸', None, 'yīngcùn', 'inch', '十英寸', 'shí yīngcùn', 'ten inches', None),
        (192, '平方米', None, 'píngfāngmǐ', 'square metre', '十平方米', 'shí píngfāngmǐ', 'ten square metres', None),
        (193, '公顷', '公頃', 'gōngqǐng', 'hectare', '一公顷土地', 'yì gōngqǐng tǔdì', 'a hectare of land', None),
        (194, '亩', '畝', 'mǔ', 'Chinese land area unit', '一亩地', 'yì mǔ dì', 'one mu of land', None),
        (195, '度', None, 'dù', 'degrees, colloquially kWh for electricity', '三十度', 'sānshí dù', 'thirty degrees', None),
        (196, '元', None, 'yuán', 'yuan', '十元', 'shí yuán', 'ten yuan', None),
        (197, '角', None, 'jiǎo', 'one tenth of a yuan', '五角', 'wǔ jiǎo', 'half a yuan', None),
        (198, '毛', None, 'máo', 'colloquial tenth of a yuan', '五毛钱', 'wǔ máo qián', 'half a yuan', None),
        (199, '分', None, 'fēn', 'cent, minute in time expressions, score', '五分', 'wǔ fēn', 'five cents or points, depending on context', None),
        (200, '秒', None, 'miǎo', 'second', '十秒', 'shí miǎo', 'ten seconds', None),
        (201, '分钟', '分鐘', 'fēnzhōng', 'minute', '五分钟', 'wǔ fēnzhōng', 'five minutes', None),
        (202, '小时', '小時', 'xiǎoshí', 'hour', '两小时', 'liǎng xiǎoshí', 'two hours', None),
        (203, '天', None, 'tiān', 'day', '三天', 'sān tiān', 'three days', None),
        (204, '日', None, 'rì', 'day, formal', '三日', 'sān rì', 'three days', None),
        (205, '周', None, 'zhōu', 'week', '两周', 'liǎng zhōu', 'two weeks', None),
        (206, '星期', None, 'xīngqī', 'week, often with 个', '两个星期', 'liǎng ge xīngqī', 'two weeks', None),
        (207, '月', None, 'yuè', 'month in compounds; normally 个 for duration', '三个月', 'sān ge yuè', 'three months', None),
        (208, '年', None, 'nián', 'year', '两年', 'liǎng nián', 'two years', None),
        (209, '岁', '歲', 'suì', 'years of age', '十岁', 'shí suì', 'ten years old', None),
        (210, '倍', None, 'bèi', 'multiples', '三倍', 'sān bèi', 'three times as much', None),
        (211, '成', None, 'chéng', 'tenths, proportions', '三成', 'sān chéng', 'thirty percent', None),
        (212, '折', None, 'zhé', 'discount in tenths of original price', '八折', 'bā zhé', 'twenty percent off', None),
    ]),
    ('HSK 1–9 · Additional', 'hsk-additional', [
        (213, '号', '號', 'hào', 'number, size, date (HSK 1)', '三号楼', 'sān hào lóu', 'Building 3', None),
        (214, '时', '時', 'shí', 'hour in formal time (HSK 2)', '三时', 'sān shí', 'three o’clock (formal)', None),
        (215, '刻', None, 'kè', 'quarter of an hour (HSK 3)', '一刻钟', 'yí kè zhōng', 'fifteen minutes', None),
        (216, '管', None, 'guǎn', 'tube-shaped items (HSK 4)', '一管牙膏', 'yì guǎn yágāo', 'a tube of toothpaste', None),
        (217, '俩', '倆', 'liǎ', 'two people/items together, fusion of 两个 (HSK 4)', '咱俩', 'zán liǎ', 'the two of us', None),
        (218, '千克', None, 'qiānkè', 'kilogram (HSK 4)', '五千克', 'wǔ qiānkè', 'five kilograms', None),
        (219, '摄氏度', '攝氏度', 'shèshìdù', 'degrees Celsius (HSK 4)', '二十摄氏度', 'èrshí shèshìdù', 'twenty degrees Celsius', None),
        (220, '夜', None, 'yè', 'nights (HSK 4)', '一夜', 'yí yè', 'one night', None),
        (221, '单', '單', 'dān', 'orders, sheets, bills (HSK 5)', '一单生意', 'yì dān shēngyi', 'a business order', None),
        (222, '堵', None, 'dǔ', 'walls (HSK 5)', '一堵墙', 'yì dǔ qiáng', 'a wall', None),
        (223, '级', '級', 'jí', 'levels, grades, steps (HSK 5)', '一级台阶', 'yì jí táijiē', 'one step', None),
        (224, '派', None, 'pài', 'schools of thought, scenes (HSK 5)', '一派新气象', 'yí pài xīn qìxiàng', 'a vibrant new scene', None),
        (225, '团', '團', 'tuán', 'balls, lumps, clouds (HSK 5)', '一团火', 'yì tuán huǒ', 'a ball of fire', None),
        (226, '版', None, 'bǎn', 'editions, printings (HSK 6)', '第一版', 'dì yī bǎn', 'first edition', None),
        (227, '户', '戶', 'hù', 'households, families (HSK 6)', '一户人家', 'yì hù rénjiā', 'a household', None),
        (228, '环', '環', 'huán', 'links, rings, rounds (HSK 6)', '重要一环', 'zhòngyào yì huán', 'an important link', None),
        (229, '局', None, 'jú', 'games, matches, rounds (HSK 6)', '一局棋', 'yì jú qí', 'a game of chess', None),
        (230, '平方', None, 'píngfāng', 'square, area unit (HSK 6)', '十平方', 'shí píngfāng', 'ten square metres (colloquial)', None),
        (231, '线', '線', 'xiàn', 'rays, threads, slim hope (HSK 6)', '一线希望', 'yí xiàn xīwàng', 'a ray of hope', None),
        (232, '株', None, 'zhū', 'trees, plants (HSK 6)', '一株树', 'yì zhū shù', 'a tree', None),
        (233, '磅', None, 'bàng', 'pound, weight unit (HSK 7–9)', '五磅', 'wǔ bàng', 'five pounds', None),
        (234, '丛', '叢', 'cóng', 'clusters, clumps of plants (HSK 7–9)', '一丛花', 'yì cóng huā', 'a cluster of flowers', None),
        (235, '担', '擔', 'dàn', 'shoulder-pole loads (HSK 7–9)', '一担水', 'yí dàn shuǐ', 'a carrying-pole load of water', None),
        (236, '驾', '駕', 'jià', 'horse-drawn carriages (HSK 7–9)', '一驾马车', 'yí jià mǎchē', 'a horse-drawn carriage', None),
        (237, '立方', None, 'lìfāng', 'cubic metre, colloquial (HSK 7–9)', '十立方', 'shí lìfāng', 'ten cubic metres', None),
        (238, '立方米', None, 'lìfāngmǐ', 'cubic metre (HSK 7–9)', '十立方米', 'shí lìfāngmǐ', 'ten cubic metres', None),
        (239, '马力', '馬力', 'mǎlì', 'horsepower (HSK 7–9)', '一百马力', 'yìbǎi mǎlì', 'one hundred horsepower', None),
        (240, '码', '碼', 'mǎ', 'yard, length unit (HSK 7–9)', '十码', 'shí mǎ', 'ten yards', None),
        (241, '幕', None, 'mù', 'acts of a play, scenes (HSK 7–9)', '一幕戏', 'yí mù xì', 'an act of a play', None),
        (242, '人次', None, 'réncì', 'person-times, visits (HSK 7–9)', '一百万人次', 'yìbǎiwàn réncì', 'one million visits', None),
        (243, '摊', '攤', 'tān', 'puddles, piles, stalls (HSK 7–9)', '一摊水', 'yì tān shuǐ', 'a puddle of water', None),
        (244, '席', None, 'xí', 'banquets, talks/speeches (HSK 7–9)', '一席话', 'yì xí huà', 'a conversation / heart-to-heart talk', None),
        (245, '旬', None, 'xún', 'ten-day period of a month (HSK 7–9)', '上旬', 'shàngxún', 'first ten days of a month', None),
    ]),
]


def is_cjk_ideograph(ch: str) -> bool:
    return unicodedata.name(ch, '').startswith('CJK UNIFIED IDEOGRAPH')


def collect_catalog_refs(obj, catalog: dict[str, str]) -> dict[str, str]:
    used = set()

    def visit(v):
        if isinstance(v, dict):
            for k, val in v.items():
                if k != 'catalog_character_refs':
                    visit(val)
        elif isinstance(v, list):
            for val in v:
                visit(val)
        elif isinstance(v, str):
            used.update(ch for ch in v if is_cjk_ideograph(ch))

    visit(obj)
    return {ch: catalog[ch] for ch in sorted(used & catalog.keys())}


def build_lesson(catalog: dict[str, str]) -> dict:
    lesson_id = 'grammar-measure-words'
    blocks = [
        {
            'id': 'b-intro',
            'kind': 'explanation',
            'text': (
                'Mandarin nouns require a measure word (量词 liàngcí) after numbers or demonstratives: '
                '数字 + 量词 + 名词. Use 两 (liǎng) before most classifiers rather than 二 (èr), while ordinals use 二 (e.g. 第二次 dì èr cì, the second time). '
                'This reference covers 245 classifiers and measurement units from essential everyday usage to advanced, specialized, and HSK 1–9 registers.'
            ),
        },
        {
            'id': 'b-dialogue',
            'kind': 'dialogue',
            'title': 'Ordering, Shopping & Comparing Classifiers',
            'turns': [
                {
                    'speaker': 'A',
                    'hanzi': '请问，我想买两本书、一张地图和一支笔。',
                    'pinyin': 'Qǐngwèn, wǒ xiǎng mǎi liǎng běn shū, yì zhāng dìtú hé yì zhī bǐ.',
                    'english': 'Excuse me, I’d like to buy two books, a map, and a pen.',
                },
                {
                    'speaker': 'B',
                    'hanzi': '好的，一共五十八元。您还要别的吗？',
                    'pinyin': 'Hǎo de, yígòng wǔshíbā yuán. Nín hái yào biéde ma?',
                    'english': 'Sure, that’s 58 yuan in total. Would you like anything else?',
                },
                {
                    'speaker': 'A',
                    'hanzi': '旁边那家餐厅，我想点一碗面、一盘菜和一杯茶。',
                    'pinyin': 'Pángbiān nà jiā cāntīng, wǒ xiǎng diǎn yì wǎn miàn, yì pán cài hé yì bēi chá.',
                    'english': 'At that restaurant next door, I’d like to order a bowl of noodles, a plate of food, and a cup of tea.',
                },
                {
                    'speaker': 'B',
                    'hanzi': '那家店不错，我也去过两次，每次都从头到尾看一遍菜单。',
                    'pinyin': 'Nà jiā diàn búcuò, wǒ yě qùguo liǎng cì, měi cì dōu cóngtóu dàowěi kàn yí biàn càidān.',
                    'english': 'That shop is great; I’ve been there twice too, and each time I read through the menu from start to finish.',
                },
            ],
        },
        {
            'id': 'gp-structure',
            'kind': 'grammar_pattern',
            'pattern_hanzi': '数字 / 这 / 那 / 几 + 量词 + 名词',
            'pattern_pinyin': 'shùzì / zhè / nà / jǐ + liàngcí + míngcí',
            'pattern_pseudo_translation': '<number / this / that / how many> + <classifier> + <noun>',
            'function_en': 'Combine a numeral or demonstrative with a classifier before a noun; use 两 (liǎng) instead of 二 (èr) before classifiers.',
            'example': {
                'id': 'ex-mw-1',
                'hanzi': '你有几本书？我买了两本书。',
                'pinyin': 'Nǐ yǒu jǐ běn shū? Wǒ mǎi le liǎng běn shū.',
                'english': 'How many books do you have? I bought two books.',
                'teaching_note': 'Ordinals still use 二 (èr): 第二次 (dì èr cì, the second time).',
            },
        },
        {
            'id': 'gp-pair-vs-single',
            'kind': 'grammar_pattern',
            'pattern_hanzi': '一双 + <Pair> …… 一只 + <Single>',
            'pattern_pinyin': 'yì shuāng + <Pair> …… yì zhī + <Single>',
            'pattern_pseudo_translation': 'a pair of + <Pair> ... a single + <Single>',
            'function_en': 'Use 双 (shuāng) for matched pairs and 只 (zhī) for one individual item of a pair.',
            'example': {
                'id': 'ex-mw-2',
                'hanzi': '我买了一双鞋，可是找不到一只鞋了。',
                'pinyin': 'Wǒ mǎi le yì shuāng xié, kěshì zhǎo bu dào yì zhī xié le.',
                'english': 'I bought a pair of shoes, but now I cannot find one shoe.',
                'teaching_note': 'Pairs vs. individual items.',
            },
        },
        {
            'id': 'gp-ci-vs-bian',
            'kind': 'grammar_pattern',
            'pattern_hanzi': 'V + <N> + 次 …… V + <N> + 遍',
            'pattern_pinyin': 'V + <N> + cì …… V + <N> + biàn',
            'pattern_pseudo_translation': '<Verb> + <N> + times (occurrences) ... <Verb> + <N> + times through',
            'function_en': 'Contrast 次 (cì, number of occurrences) with 遍 (biàn, complete repetitions from beginning to end).',
            'example': {
                'id': 'ex-mw-3',
                'hanzi': '我看过这部电影三次，每次都从头到尾看一遍。',
                'pinyin': 'Wǒ kànguo zhè bù diànyǐng sān cì, měi cì dōu cóngtóu dàowěi kàn yí biàn.',
                'english': 'I have watched this film three times, each time from beginning to end.',
                'teaching_note': 'Occurrences vs. complete repetitions.',
            },
        },
        {
            'id': 'gp-flat-vs-bound',
            'kind': 'grammar_pattern',
            'pattern_hanzi': '一张 + <Flat> + 和 + 一本 + <Bound>',
            'pattern_pinyin': 'yì zhāng + <Flat> + hé + yì běn + <Bound>',
            'pattern_pseudo_translation': 'a sheet of + <Flat> + and + a bound + <Bound>',
            'function_en': 'Contrast 张 (zhāng, flat surfaces/sheets) with 本 (běn, bound publications).',
            'example': {
                'id': 'ex-mw-4',
                'hanzi': '请给我一张纸和一本笔记本。',
                'pinyin': 'Qǐng gěi wǒ yì zhāng zhǐ hé yì běn bǐjìběn.',
                'english': 'Please give me a sheet of paper and a notebook.',
                'teaching_note': 'Flat surfaces vs. bound volumes.',
            },
        },
        {
            'id': 'gp-travel-containers',
            'kind': 'grammar_pattern',
            'pattern_hanzi': '一间 + 房 / 两张 + 票 / 一斤 + <Weight>',
            'pattern_pinyin': 'yì jiān + fáng / liǎng zhāng + piào / yì jīn + <Weight>',
            'pattern_pseudo_translation': 'a room / two tickets / 500 g of + <Item>',
            'function_en': 'Combine travel, dining, and shopping classifiers with containers and measurement units.',
            'example': {
                'id': 'ex-mw-5',
                'hanzi': '我想买一斤苹果和两瓶水。',
                'pinyin': 'Wǒ xiǎng mǎi yì jīn píngguǒ hé liǎng píng shuǐ.',
                'english': 'I would like to buy 500 grams of apples and two bottles of water.',
                'teaching_note': 'Standard measurement unit (斤 = 500 g in mainland China) + container (瓶).',
            },
        },
    ]

    tier_checkpoints = []
    for label, slug, rows in TIERS:
        items = []
        for num, simp, trad, pinyin, usage_en, ex_p, ex_py, ex_en, sent in rows:
            note_parts = [f'#{num:03d}']
            if trad:
                note_parts.append(f'Trad: {trad}')
            note_parts.append(f'{ex_p} ({ex_py}) — {ex_en}')
            if sent:
                note_parts.append(sent)
            items.append({
                'expression_id': f'mw-{num:03d}',
                'hanzi': simp,
                'pinyin': pinyin,
                'meaning_en': usage_en,
                'usage_label': label,
                'usage_note': ' · '.join(note_parts),
            })
        block_id = f'rs-{slug}'
        blocks.append({
            'id': block_id,
            'kind': 'review_set',
            'items': items,
        })
        tier_checkpoints.append({
            'id': f'{lesson_id}--{block_id}',
            'kind': 'section',
            'label': f'Review {label} ({len(rows)} entries)',
            'optional': True,
            'target_id': block_id,
        })

    blocks.append({
        'id': 'b-study-notes',
        'kind': 'explanation',
        'text': (
            'Study notes: Learn classifiers with noun combinations rather than isolated English glosses. '
            'The generic 个 (gè) is common, but cannot replace every classifier naturally. Regional usage and register vary.'
        ),
    })

    questions = [
        {
            'id': 'q1',
            'kind': 'selection',
            'prompt': 'Which number form is used before most classifiers (e.g. “two books”)?',
            'choices': [
                {'id': 'a', 'hanzi': '两', 'pinyin': 'liǎng', 'meaning_en': 'two (before classifiers)'},
                {'id': 'b', 'hanzi': '二', 'pinyin': 'èr', 'meaning_en': 'two (counting / ordinals)'},
                {'id': 'c', 'hanzi': '双', 'pinyin': 'shuāng', 'meaning_en': 'pair'},
            ],
            'correct_choice_ids': ['a'],
            'explanation': 'Use 两 (liǎng) before most classifiers: 两本书 (liǎng běn shū). Ordinals use 二: 第二次 (dì èr cì).',
        },
        {
            'id': 'q2',
            'kind': 'selection',
            'prompt': 'Which classifier measures complete repetitions from beginning to end?',
            'choices': [
                {'id': 'a', 'hanzi': '次', 'pinyin': 'cì', 'meaning_en': 'occurrences'},
                {'id': 'b', 'hanzi': '遍', 'pinyin': 'biàn', 'meaning_en': 'complete repetitions'},
                {'id': 'c', 'hanzi': '下', 'pinyin': 'xià', 'meaning_en': 'brief actions'},
            ],
            'correct_choice_ids': ['b'],
            'explanation': '遍 (biàn) emphasizes doing an action completely from start to finish (e.g. 请再说一遍).',
        },
        {
            'id': 'q3',
            'kind': 'selection',
            'prompt': 'Which classifier is used for one single shoe when the pair is separated?',
            'choices': [
                {'id': 'a', 'hanzi': '双', 'pinyin': 'shuāng', 'meaning_en': 'matched pairs'},
                {'id': 'b', 'hanzi': '条', 'pinyin': 'tiáo', 'meaning_en': 'long objects'},
                {'id': 'c', 'hanzi': '只', 'pinyin': 'zhī', 'meaning_en': 'animals and single members of pairs'},
            ],
            'correct_choice_ids': ['c'],
            'explanation': '一双鞋 is a pair of shoes; 一只鞋 is a single shoe.',
        },
        {
            'id': 'q4',
            'kind': 'selection',
            'prompt': 'Which classifier is used for flat objects like tickets or sheets of paper?',
            'choices': [
                {'id': 'a', 'hanzi': '张', 'pinyin': 'zhāng', 'meaning_en': 'flat objects and surfaces'},
                {'id': 'b', 'hanzi': '本', 'pinyin': 'běn', 'meaning_en': 'bound publications'},
                {'id': 'c', 'hanzi': '件', 'pinyin': 'jiàn', 'meaning_en': 'clothing, matters, items'},
            ],
            'correct_choice_ids': ['a'],
            'explanation': '一张票 (a ticket) and 一张纸 (a sheet of paper) use 张 (zhāng).',
        },
        {
            'id': 'q5',
            'kind': 'production',
            'prompt': 'Translate into Mandarin: “I would like to buy 500 grams of apples and two bottles of water.”',
            'choices': [],
            'correct_choice_ids': [],
            'answer': '我想买一斤苹果和两瓶水。',
            'explanation': 'Wǒ xiǎng mǎi yì jīn píngguǒ hé liǎng píng shuǐ.',
        },
    ]

    progress = {
        'tracking_mode': 'checkpoints',
        'sections': [
            {
                'id': f'{lesson_id}--section--grammar',
                'section_key': 'grammar',
                'title': 'Grammar & contrasts',
                'checkpoints': [
                    {
                        'id': f'{lesson_id}--b-intro',
                        'kind': 'section',
                        'label': 'Read the classifier structure overview',
                        'optional': False,
                        'target_id': 'b-intro',
                    },
                    {
                        'id': f'{lesson_id}--b-dialogue',
                        'kind': 'section',
                        'label': 'Read the model conversation',
                        'optional': False,
                        'target_id': 'b-dialogue',
                    },
                    {
                        'id': f'{lesson_id}--gp-structure',
                        'kind': 'section',
                        'label': 'Understand 数字 + 量词 + 名词 and 两 vs. 二',
                        'optional': False,
                        'target_id': 'gp-structure',
                    },
                    {
                        'id': f'{lesson_id}--gp-pair-vs-single',
                        'kind': 'section',
                        'label': 'Contrast 双 (pair) and 只 (single)',
                        'optional': False,
                        'target_id': 'gp-pair-vs-single',
                    },
                    {
                        'id': f'{lesson_id}--gp-ci-vs-bian',
                        'kind': 'section',
                        'label': 'Contrast 次 (occurrences) and 遍 (complete repetitions)',
                        'optional': False,
                        'target_id': 'gp-ci-vs-bian',
                    },
                    {
                        'id': f'{lesson_id}--gp-flat-vs-bound',
                        'kind': 'section',
                        'label': 'Contrast 张 (flat) and 本 (bound)',
                        'optional': False,
                        'target_id': 'gp-flat-vs-bound',
                    },
                    {
                        'id': f'{lesson_id}--gp-travel-containers',
                        'kind': 'section',
                        'label': 'Combine containers and measurement units',
                        'optional': False,
                        'target_id': 'gp-travel-containers',
                    },
                ],
            },
            {
                'id': f'{lesson_id}--section--inventory',
                'section_key': 'inventory',
                'title': '245 Measure Words Inventory',
                'checkpoints': tier_checkpoints,
            },
            {
                'id': f'{lesson_id}--section--notes',
                'section_key': 'notes',
                'title': 'Study notes',
                'checkpoints': [
                    {
                        'id': f'{lesson_id}--b-study-notes',
                        'kind': 'section',
                        'label': 'Review study notes',
                        'optional': True,
                        'target_id': 'b-study-notes',
                    },
                ],
            },
            {
                'id': f'{lesson_id}--section--practice',
                'section_key': 'practice',
                'title': 'Practice',
                'checkpoints': [
                    {
                        'id': f'{lesson_id}--practice-{q["id"]}',
                        'kind': 'practice',
                        'label': q['prompt'],
                        'optional': False,
                        'target_id': q['id'],
                    }
                    for q in questions
                ],
            },
        ],
    }

    doc = {
        'schema_version': 'mandarin-general-lesson/3.4.0',
        'lesson_id': lesson_id,
        'lesson_type': 'grammar',
        'lesson': {
            'title': 'Mandarin Measure Words (量词)',
            'subtitle': '245 essential to specialized classifiers and HSK 1–9 measurement units',
            'description': 'Learn to pair numbers and demonstratives with 245 Mandarin classifiers and measurement units across everyday, intermediate, and formal HSK 1–9 registers.',
            'slug': 'measure-words-liangci',
        },
        'classification': {
            'primary_topic_id': 'numbers-quantities',
            'topic_ids': ['numbers-quantities', 'grammar-functions'],
            'tags': ['measure-words', 'classifiers', 'quantities'],
            'course_topic_refs': [],
            'primary_subtopic_id': None,
            'subtopic_ids': [],
        },
        'learning_objectives': [
            'Combine numerals and demonstratives with classifiers using 数字 + 量词 + 名词 and 两 vs. 二.',
            'Distinguish high-frequency pairs such as 双 vs. 只, 次 vs. 遍, and 张 vs. 本 in context.',
            'Reference all 245 practical classifiers and measurement units from P1 essential to P5 specialized and HSK 1–9 additions.',
        ],
        'metadata': {
            'status': 'draft',
            'template_version': '3.3.0',
            'audience': 'All HSK levels (Levels 1–6 reference)',
            'language': 'zh-CN',
            'date_reviewed': None,
        },
        'catalog_character_refs': {},
        'sections': {
            'blocks': blocks,
            'practice': {
                'enabled': True,
                'questions': questions,
            },
        },
        'progress': progress,
        'estimated_minutes': 45,
    }
    doc['catalog_character_refs'] = collect_catalog_refs(doc, catalog)
    return doc


def render_report(doc: dict) -> str:
    sets = '\n'.join(f'- {label}: {len(rows)} entries' for label, _, rows in TIERS)
    return (
        f'# {doc["lesson"]["title"]} ({STEM})\n\n'
        f'- **Lesson ID:** `{doc["lesson_id"]}`\n'
        f'- **Schema:** `{doc["schema_version"]}`\n'
        f'- **Package version:** {VERSION}\n'
        '- **Source:** written in this project (`scripts/build-measure-words-lesson.py`); no external source package.\n'
        '- **Placement:** independent; in no course.\n'
        f'- **Editorial status:** {doc["metadata"]["status"]}; structurally validated against the Core general-lesson schema and exact catalogue IDs. No independent linguistic review is recorded.\n\n'
        f'## Entry groups\n\n{sets}\n'
    )


def lesson_files(doc: dict) -> dict[str, bytes]:
    html, markdown = generate_lesson.render_lesson(doc)
    texts = {
        f'{STEM}.json': json.dumps(doc, ensure_ascii=False, indent=2) + '\n',
        f'{STEM}.html': html,
        f'{STEM}.md': markdown,
        'report.md': render_report(doc),
    }
    return {name: text.encode('utf-8') for name, text in texts.items()}


def zip_bytes(files: dict[str, bytes]) -> bytes:
    """Fixed member dates, so rebuilding unchanged content keeps the pinned checksum."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as package:
        for name, data in files.items():
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.compress_type = zipfile.ZIP_DEFLATED
            package.writestr(info, data)
    return buf.getvalue()


def main():
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']
    doc = build_lesson(catalog)
    validate_core.checks_lesson(doc, catalog)
    readme = (
        f'# Mandarin Measure Words lesson v{VERSION}\n\n'
        f'One independent grammar lesson (`{doc["lesson_id"]}`, `{doc["schema_version"]}`, taxonomy v2.0.0) with '
        f'{sum(len(rows) for _, _, rows in TIERS)} entries in {len(TIERS)} groups. Written in this project, not externally supplied.\n'
    )
    raw = zip_bytes({'README.md': readme.encode('utf-8'), f'independent/{STEM}.zip': zip_bytes(lesson_files(doc))})
    OUT_ZIP.write_bytes(raw)
    print(f'Wrote {OUT_ZIP.relative_to(ROOT)} ({len(raw):,} bytes)\nSHA256: {hashlib.sha256(raw).hexdigest()}')


if __name__ == '__main__':
    main()
