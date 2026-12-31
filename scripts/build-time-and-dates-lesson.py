#!/usr/bin/env python3
"""Build and validate the independent "Telling the Time, Days & Dates" lesson.

Writes:
  src/data/study_lessons/lessons/independent/GRAMMAR_LESSON_TIME_AND_DATES/GRAMMAR_LESSON_TIME_AND_DATES.json
Validates it against general_lesson.schema.json + catalog_ids.json, then regenerates
lesson-cards.json, the lesson summaries/character refs, and public/data lesson copies.
"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path
import sys
import unicodedata

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
CORE = ROOT / 'src/data/study_lessons/core'
LESSONS = ROOT / 'src/data/study_lessons/lessons'
OUT = LESSONS / 'independent/GRAMMAR_LESSON_TIME_AND_DATES/GRAMMAR_LESSON_TIME_AND_DATES.json'

sys.path.insert(0, str(CORE))
sys.path.insert(0, str(ROOT / 'scripts'))
import lesson_cards
import validate_core


def load_script(name: str, filename: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


LESSON_ID = 'grammar-time-and-dates'

INTRO = [
    ('b-intro', (
        'Mandarin puts time from the largest unit to the smallest: year, month, day, day of the week, part of the day, hour, minute. '
        'Once you know the numbers from 1 to 59, you can say almost any time or date, because weekdays and months are numbered instead of named.'
    )),
    ('b-intro-tones', (
        'Listen for the tone of 一. In clock times it changes: 一点 (yì diǎn, one o’clock) and 一刻 (yí kè, a quarter), though not in 十一点 (shíyī diǎn, eleven o’clock). '
        'In months, dates, weekdays and years read digit by digit it keeps its first tone: 一月 (yīyuè), 一号 (yī hào), 星期一 (xīngqīyī).'
    )),
]

DIALOGUES = [
    ('b-dialogue-time', 'What time does the film start?', [
        ('A', '请问，现在几点了？', 'Qǐngwèn, xiànzài jǐ diǎn le?', 'Excuse me, what time is it now?'),
        ('B', '现在六点一刻。', 'Xiànzài liù diǎn yí kè.', 'It’s a quarter past six.'),
        ('A', '电影几点开始？', 'Diànyǐng jǐ diǎn kāishǐ?', 'What time does the film start?'),
        ('B', '七点半开始，还有一个多小时。', 'Qī diǎn bàn kāishǐ, hái yǒu yí ge duō xiǎoshí.', 'It starts at half past seven, so there’s still over an hour.'),
        ('A', '那我们差十分七点在门口见，好吗？', 'Nà wǒmen chà shí fēn qī diǎn zài ménkǒu jiàn, hǎo ma?', 'Then let’s meet at the entrance at ten to seven, OK?'),
        ('B', '好，别迟到！', 'Hǎo, bié chídào!', 'OK. Don’t be late!'),
    ]),
    ('b-dialogue-date', 'When is your birthday?', [
        ('A', '今天几月几号？星期几？', 'Jīntiān jǐ yuè jǐ hào? Xīngqī jǐ?', 'What’s the date today? What day of the week is it?'),
        ('B', '今天五月十二号，星期三。', 'Jīntiān wǔyuè shí’èr hào, xīngqīsān.', 'It’s Wednesday, the 12th of May.'),
        ('A', '你的生日是几月几号？', 'Nǐ de shēngrì shì jǐ yuè jǐ hào?', 'When is your birthday?'),
        ('B', '五月十五号，就是这个星期六。', 'Wǔyuè shíwǔ hào, jiù shì zhège xīngqīliù.', 'The 15th of May. It’s this Saturday.'),
        ('A', '你是哪年出生的？', 'Nǐ shì nǎ nián chūshēng de?', 'What year were you born?'),
        ('B', '我是一九九八年出生的。', 'Wǒ shì yī jiǔ jiǔ bā nián chūshēng de.', 'I was born in 1998.'),
        ('A', '那星期六晚上我们一起吃饭吧！', 'Nà xīngqīliù wǎnshang wǒmen yìqǐ chīfàn ba!', 'Then let’s have dinner together on Saturday evening!'),
    ]),
]

# (section, id, hanzi, pinyin, pseudo, function, (example hanzi, pinyin, english), note, checkpoint label)
PATTERNS = [
    ('clock', 'gp-clock', '数字 + 点 + 数字 + 分', 'shùzì + diǎn + shùzì + fēn', '<hour> + 点 + <minutes> + 分',
     'Say the hour, then the minutes. In speech, 分 is often dropped after two-digit minutes.',
     ('现在两点二十分。', 'Xiànzài liǎng diǎn èrshí fēn.', 'It’s 2:20 now.'),
     'Two o’clock is 两点 (liǎng diǎn), not 二点 (èr diǎn). Add 零 for minutes 1 to 9: 两点零五分 (liǎng diǎn líng wǔ fēn, 2:05).',
     'Say the hour and minutes with 点 and 分'),
    ('clock', 'gp-half-quarter', '数字 + 点 + 半 / 一刻 / 三刻', 'shùzì + diǎn + bàn / yí kè / sān kè', '<hour> + 点 + 半 / 一刻 / 三刻',
     'Use 半 for half past, 一刻 for quarter past and 三刻 for quarter to the next hour.',
     ('我每天七点半起床。', 'Wǒ měi tiān qī diǎn bàn qǐchuáng.', 'I get up at half past seven every day.'),
     'Count from the hour that has already struck: 三刻 (sān kè) is 45 minutes past it. Do not add 分 after these words.',
     'Use 半, 一刻 and 三刻'),
    ('clock', 'gp-minutes-to', '差 + 数字 + 分 + 数字 + 点', 'chà + shùzì + fēn + shùzì + diǎn', '差 + <minutes> + 分 + <next hour> + 点',
     'Say how many minutes remain before the next hour.',
     ('现在差五分八点。', 'Xiànzài chà wǔ fēn bā diǎn.', 'It’s five to eight now.'),
     'You will also hear the hour first: 八点差五分 (bā diǎn chà wǔ fēn). Both mean 7:55.',
     'Say “minutes to” with 差'),
    ('clock', 'gp-ask-time', '主语 + 几点 + 动词？', 'zhǔyǔ + jǐ diǎn + dòngcí?', '<person> + 几点 + <action>？',
     'Ask what time something happens. The question word stays where the answer will go.',
     ('你几点下班？', 'Nǐ jǐ diǎn xiàbān?', 'What time do you finish work?'),
     'To ask the current time, say 现在几点 (xiànzài jǐ diǎn).',
     'Ask what time something happens with 几点'),
    ('clock', 'gp-part-of-day', '上午 / 下午 / 晚上 + 时间', 'shàngwǔ / xiàwǔ / wǎnshang + shíjiān', '上午 / 下午 / 晚上 + <clock time>',
     'Put the part of the day before the clock time, where English uses a.m. or p.m. after it.',
     ('我们下午三点开会。', 'Wǒmen xiàwǔ sān diǎn kāihuì.', 'We have a meeting at 3 p.m.'),
     'Timetables often use the 24-hour clock, but in conversation 下午三点 (xiàwǔ sān diǎn) is more usual than 十五点 (shíwǔ diǎn).',
     'Put 上午, 下午 or 晚上 before the time'),
    ('clock', 'gp-point-duration', '数字 + 点 …… 数字 + 个小时', 'shùzì + diǎn …… shùzì + ge xiǎoshí', '<clock hour> + 点 …… <number of hours> + 个小时',
     'Contrast a point on the clock with a length of time.',
     ('我两点开始学习，学了两个小时。', 'Wǒ liǎng diǎn kāishǐ xuéxí, xué le liǎng ge xiǎoshí.', 'I started studying at two and studied for two hours.'),
     'The time when something happens goes before the verb; how long it lasts goes after it. Minutes work the same way: 十分 (shí fēn) is on the clock, 十分钟 (shí fēnzhōng) is a duration.',
     'Contrast 两点 (a clock time) and 两个小时 (a duration)'),
    ('clock', 'gp-from-to', '从 + 时间 + 到 + 时间', 'cóng + shíjiān + dào + shíjiān', '从 + <start time> + 到 + <end time>',
     'Give a start and an end. This works for clock times, weekdays, months and years.',
     ('商店从上午九点到晚上十点营业。', 'Shāngdiàn cóng shàngwǔ jiǔ diǎn dào wǎnshang shí diǎn yíngyè.', 'The shop is open from 9 a.m. to 10 p.m.'),
     'The whole time phrase comes before the verb. Another example: 从星期一到星期五 (cóng xīngqīyī dào xīngqīwǔ, from Monday to Friday).',
     'Give a range with 从 and 到'),
    ('calendar', 'gp-weekday', '日期 + 星期 + 数字', 'rìqī + xīngqī + shùzì', '<day> + 星期 + <1–6>',
     'Number the weekdays from Monday to Saturday. Sunday uses 天 or 日 instead of a number.',
     ('今天星期四，明天星期五。', 'Jīntiān xīngqīsì, míngtiān xīngqīwǔ.', 'Today is Thursday and tomorrow is Friday.'),
     'You can leave out 是 in a simple statement, but not in a negative one: 今天不是星期四 (jīntiān bú shì xīngqīsì).',
     'Say the days of the week'),
    ('calendar', 'gp-last-this-next', '上个 / 这个 / 下个 + 星期 / 月', 'shàng ge / zhège / xià ge + xīngqī / yuè', '上个 / 这个 / 下个 + 星期 / 月',
     'Say last, this or next week or month. A weekday can follow 星期 directly.',
     ('下个星期三我有汉语课。', 'Xià ge xīngqīsān wǒ yǒu Hànyǔ kè.', 'I have a Chinese class on Wednesday next week.'),
     'Years have their own words: 去年 (qùnián), 今年 (jīnnián) and 明年 (míngnián), never 下个年 (xià ge nián).',
     'Use 上个, 这个 and 下个'),
    ('calendar', 'gp-month-duration', '数字 + 月 …… 数字 + 个月', 'shùzì + yuè …… shùzì + ge yuè', '<month number> + 月 …… <number of months> + 个月',
     'Without 个 you name a month; with 个 you count months.',
     ('她三月去北京，要住三个月。', 'Tā sānyuè qù Běijīng, yào zhù sān ge yuè.', 'She’s going to Beijing in March and will stay for three months.'),
     'February is 二月 (èryuè), but two months is 两个月 (liǎng ge yuè). Days and years need no 个: 两天 (liǎng tiān), 两年 (liǎng nián).',
     'Contrast 三月 (March) and 三个月 (three months)'),
    ('calendar', 'gp-full-date', '年 + 月 + 日 / 号 + 星期', 'nián + yuè + rì / hào + xīngqī', '<year> 年 + <month> 月 + <day> 日/号 + 星期 <weekday>',
     'Give a full date from the year down to the weekday.',
     ('今天是二〇二七年一月一号，星期五。', 'Jīntiān shì èr líng èr qī nián yīyuè yī hào, xīngqīwǔ.', 'Today is Friday, 1 January 2027.'),
     'Read the year one digit at a time, but the day as a whole number. 号 is usual in speech; 日 is usual in writing.',
     'Say a full date in the right order'),
    ('calendar', 'gp-time-position', '主语 + 时间 + 动词', 'zhǔyǔ + shíjiān + dòngcí', '<person> + <time> + <action>',
     'Put the time before the verb, not at the end of the sentence as in English.',
     ('我明天早上八点去机场。', 'Wǒ míngtiān zǎoshang bā diǎn qù jīchǎng.', 'I’m going to the airport at eight tomorrow morning.'),
     'The time can also come first for emphasis: 明天早上八点我去机场 (míngtiān zǎoshang bā diǎn wǒ qù jīchǎng).',
     'Place the time before the verb'),
]

# A `sequence-` ID keeps the recorded order on the page; other sets sort by word frequency.
# (label, id, [(id suffix, hanzi, pinyin, meaning, note or None)])
SETS = [
    ('Clock words', 'rs-clock-words', [
        ('now', '现在', 'xiànzài', 'now', None),
        ('dian', '点', 'diǎn', 'o’clock', 'The full form 点钟 (diǎnzhōng) is used only on the exact hour.'),
        ('fen', '分', 'fēn', 'minute on the clock', None),
        ('miao', '秒', 'miǎo', 'second', None),
        ('half', '半', 'bàn', 'half', None),
        ('quarter', '一刻', 'yí kè', 'a quarter past; fifteen minutes', None),
        ('three-quarters', '三刻', 'sān kè', 'forty-five minutes past', None),
        ('short-of', '差', 'chà', 'to be short of; minutes to', None),
        ('zero', '零', 'líng', 'zero', 'Fills the gap before minutes 1 to 9.'),
        ('hour', '小时', 'xiǎoshí', 'hour (duration)', None),
        ('minutes', '分钟', 'fēnzhōng', 'minute (duration)', None),
        ('how-long', '多久', 'duō jiǔ', 'how long', None),
        ('on-time', '准时', 'zhǔnshí', 'on time', None),
        ('late', '迟到', 'chídào', 'to arrive late', None),
    ]),
    ('Clock readings', 'sequence-clock-readings', [
        ('0100', '一点', 'yì diǎn', '1:00', None),
        ('0200', '两点', 'liǎng diǎn', '2:00', None),
        ('0205', '两点零五分', 'liǎng diǎn líng wǔ fēn', '2:05', None),
        ('0215', '两点一刻', 'liǎng diǎn yí kè', '2:15', 'Also 两点十五分 (liǎng diǎn shíwǔ fēn).'),
        ('0230', '两点半', 'liǎng diǎn bàn', '2:30', 'Also 两点三十分 (liǎng diǎn sānshí fēn).'),
        ('0245', '两点三刻', 'liǎng diǎn sān kè', '2:45', 'Also 两点四十五分 (liǎng diǎn sìshíwǔ fēn).'),
        ('0255', '差五分三点', 'chà wǔ fēn sān diǎn', '2:55', 'Also 两点五十五分 (liǎng diǎn wǔshíwǔ fēn).'),
        ('1200', '中午十二点', 'zhōngwǔ shí’èr diǎn', '12 noon', None),
        ('0000', '半夜十二点', 'bànyè shí’èr diǎn', '12 midnight', None),
    ]),
    ('Parts of the day', 'sequence-parts-of-day', [
        ('small-hours', '凌晨', 'língchén', 'the early hours', 'Roughly midnight to 5 a.m.'),
        ('early-morning', '早上', 'zǎoshang', 'early morning', 'Roughly 5 to 9 a.m.'),
        ('morning', '上午', 'shàngwǔ', 'morning', 'The working morning, until about noon.'),
        ('noon', '中午', 'zhōngwǔ', 'noon; midday', 'Roughly 11 a.m. to 1 p.m.'),
        ('afternoon', '下午', 'xiàwǔ', 'afternoon', 'Roughly 1 to 6 p.m.'),
        ('dusk', '傍晚', 'bàngwǎn', 'dusk; early evening', 'Around sunset.'),
        ('evening', '晚上', 'wǎnshang', 'evening; night', 'From about 6 p.m. until bedtime.'),
        ('midnight', '半夜', 'bànyè', 'the middle of the night', 'Around midnight and after.'),
    ]),
    ('Days of the week', 'sequence-weekdays', [
        ('week', '星期', 'xīngqī', 'week', 'Two common alternatives are 周 (zhōu) and the colloquial 礼拜 (lǐbài).'),
        ('mon', '星期一', 'xīngqīyī', 'Monday', 'Also 周一 (zhōuyī).'),
        ('tue', '星期二', 'xīngqī’èr', 'Tuesday', 'Also 周二 (zhōu’èr).'),
        ('wed', '星期三', 'xīngqīsān', 'Wednesday', 'Also 周三 (zhōusān).'),
        ('thu', '星期四', 'xīngqīsì', 'Thursday', 'Also 周四 (zhōusì).'),
        ('fri', '星期五', 'xīngqīwǔ', 'Friday', 'Also 周五 (zhōuwǔ).'),
        ('sat', '星期六', 'xīngqīliù', 'Saturday', 'Also 周六 (zhōuliù).'),
        ('sun-spoken', '星期天', 'xīngqītiān', 'Sunday', 'The usual spoken form. The numbers stop at six, so 星期七 (xīngqīqī) is wrong.'),
        ('sun-written', '星期日', 'xīngqīrì', 'Sunday', 'More formal; also 周日 (zhōurì).'),
        ('which-day', '星期几', 'xīngqī jǐ', 'which day of the week', None),
        ('weekend', '周末', 'zhōumò', 'weekend', None),
        ('workday', '工作日', 'gōngzuòrì', 'working day', None),
    ]),
    ('Months', 'sequence-months', [
        ('jan', '一月', 'yīyuè', 'January', None),
        ('feb', '二月', 'èryuè', 'February', None),
        ('mar', '三月', 'sānyuè', 'March', None),
        ('apr', '四月', 'sìyuè', 'April', None),
        ('may', '五月', 'wǔyuè', 'May', None),
        ('jun', '六月', 'liùyuè', 'June', None),
        ('jul', '七月', 'qīyuè', 'July', None),
        ('aug', '八月', 'bāyuè', 'August', None),
        ('sep', '九月', 'jiǔyuè', 'September', None),
        ('oct', '十月', 'shíyuè', 'October', None),
        ('nov', '十一月', 'shíyīyuè', 'November', None),
        ('dec', '十二月', 'shí’èryuè', 'December', None),
        ('which-month', '几月', 'jǐ yuè', 'which month', None),
    ]),
    ('Last, this and next', 'sequence-relative', [
        ('day-before-yesterday', '前天', 'qiántiān', 'the day before yesterday', None),
        ('yesterday', '昨天', 'zuótiān', 'yesterday', None),
        ('today', '今天', 'jīntiān', 'today', None),
        ('tomorrow', '明天', 'míngtiān', 'tomorrow', None),
        ('day-after-tomorrow', '后天', 'hòutiān', 'the day after tomorrow', None),
        ('last-week', '上个星期', 'shàng ge xīngqī', 'last week', 'Also 上周 (shàng zhōu).'),
        ('this-week', '这个星期', 'zhège xīngqī', 'this week', 'Also 这周 (zhè zhōu).'),
        ('next-week', '下个星期', 'xià ge xīngqī', 'next week', 'Also 下周 (xià zhōu).'),
        ('last-month', '上个月', 'shàng ge yuè', 'last month', None),
        ('this-month', '这个月', 'zhège yuè', 'this month', None),
        ('next-month', '下个月', 'xià ge yuè', 'next month', None),
        ('year-before-last', '前年', 'qiánnián', 'the year before last', None),
        ('last-year', '去年', 'qùnián', 'last year', None),
        ('this-year', '今年', 'jīnnián', 'this year', None),
        ('next-year', '明年', 'míngnián', 'next year', None),
        ('year-after-next', '后年', 'hòunián', 'the year after next', None),
    ]),
    ('Years and dates', 'rs-dates', [
        ('year', '年', 'nián', 'year', None),
        ('month', '月', 'yuè', 'month', None),
        ('day-spoken', '号', 'hào', 'day of the month (spoken)', None),
        ('day-written', '日', 'rì', 'day of the month (written)', None),
        ('which-year', '哪年', 'nǎ nián', 'which year', None),
        ('birthday', '生日', 'shēngrì', 'birthday', None),
        ('y1998', '一九九八年', 'yī jiǔ jiǔ bā nián', '1998', None),
        ('y2000', '二〇〇〇年', 'èr líng líng líng nián', 'the year 2000', 'Also 两千年 (liǎng qiān nián).'),
        ('y2027', '二〇二七年', 'èr líng èr qī nián', '2027', None),
        ('jan-1', '一月一号', 'yīyuè yī hào', '1 January', None),
        ('dec-25', '十二月二十五号', 'shí’èryuè èrshíwǔ hào', '25 December', None),
        ('start-of-year', '年初', 'niánchū', 'the beginning of the year', None),
        ('end-of-year', '年底', 'niándǐ', 'the end of the year', None),
        ('solar-calendar', '阳历', 'yánglì', 'the Western (Gregorian) calendar', None),
        ('lunar-calendar', '农历', 'nónglì', 'the traditional Chinese calendar', 'Festivals such as the Spring Festival follow this calendar.'),
    ]),
    (None, 'key-expressions', [
        ('ask-now', '现在几点了？', 'Xiànzài jǐ diǎn le?', 'What time is it now?', None),
        ('ask-date', '今天几月几号？', 'Jīntiān jǐ yuè jǐ hào?', 'What’s the date today?', None),
        ('ask-weekday', '今天星期几？', 'Jīntiān xīngqī jǐ?', 'What day of the week is it today?', None),
        ('ask-free', '你星期六下午有空吗？', 'Nǐ xīngqīliù xiàwǔ yǒu kòng ma?', 'Are you free on Saturday afternoon?', None),
        ('ask-duration', '从这儿到机场要多长时间？', 'Cóng zhèr dào jīchǎng yào duō cháng shíjiān?', 'How long does it take to get from here to the airport?', None),
        ('birthday', '我的生日是八月八号。', 'Wǒ de shēngrì shì bāyuè bā hào.', 'My birthday is 8 August.', None),
        ('meet', '我们明天上午十点见。', 'Wǒmen míngtiān shàngwǔ shí diǎn jiàn.', 'See you at ten tomorrow morning.', None),
        ('late', '对不起，我迟到了十分钟。', 'Duìbuqǐ, wǒ chídào le shí fēnzhōng.', 'Sorry, I’m ten minutes late.', None),
    ]),
]


def choice(cid: str, hanzi: str, pinyin: str, meaning: str) -> dict:
    return {'id': cid, 'hanzi': hanzi, 'pinyin': pinyin, 'meaning_en': meaning}


def selection(qid: str, prompt: str, choices: list[dict], correct: str, explanation: str) -> dict:
    return {'id': qid, 'kind': 'selection', 'prompt': prompt, 'choices': choices, 'correct_choice_ids': [correct], 'explanation': explanation}


def production(qid: str, prompt: str, answer: str, explanation: str) -> dict:
    return {'id': qid, 'kind': 'production', 'prompt': prompt, 'choices': [], 'correct_choice_ids': [], 'answer': answer, 'explanation': explanation}


QUESTIONS = [
    selection('q1', 'How do you say “two o’clock”?', [
        choice('a', '二点', 'èr diǎn', 'uses the counting form of two'),
        choice('b', '两点', 'liǎng diǎn', 'uses the form of two found before measure words'),
        choice('c', '两个小时', 'liǎng ge xiǎoshí', 'counts hours'),
    ], 'b', 'Use 两点 (liǎng diǎn) for the time. 两个小时 (liǎng ge xiǎoshí) means “two hours”.'),
    selection('q2', 'Which one means 2:45?', [
        choice('a', '两点三刻', 'liǎng diǎn sān kè', 'two + three quarters'),
        choice('b', '三点一刻', 'sān diǎn yí kè', 'three + one quarter'),
        choice('c', '两点半', 'liǎng diǎn bàn', 'two + half'),
    ], 'a', '三刻 (sān kè) is three quarters of an hour past two.'),
    selection('q3', 'Your friend says 差十分九点 (chà shí fēn jiǔ diǎn). What time is it?', [
        {'id': 'a', 'text': '9:10'},
        {'id': 'b', 'text': '10:09'},
        {'id': 'c', 'text': '8:50'},
    ], 'c', '差 (chà) says how many minutes are missing before the next hour: ten to nine.'),
    selection('q4', 'Which one means Sunday?', [
        choice('a', '星期六', 'xīngqīliù', 'week + six'),
        choice('b', '星期一', 'xīngqīyī', 'week + one'),
        choice('c', '星期天', 'xīngqītiān', 'week + day'),
    ], 'c', 'The numbers stop at Saturday. Sunday is 星期天 (xīngqītiān) or 星期日 (xīngqīrì).'),
    selection('q5', 'You will stay in Beijing for three months. Which phrase do you need?', [
        choice('a', '三个月', 'sān ge yuè', 'three + measure word + month'),
        choice('b', '三月', 'sānyuè', 'three + month'),
        choice('c', '三号', 'sān hào', 'three + day of the month'),
    ], 'a', '三个月 (sān ge yuè) counts months; 三月 (sānyuè) is March.'),
    selection('q6', 'Which date is in the right order?', [
        choice('a', '一号十月二〇二七年', 'yī hào shíyuè èr líng èr qī nián', 'day, month, year'),
        choice('b', '二〇二七年十月一号', 'èr líng èr qī nián shíyuè yī hào', 'year, month, day'),
        choice('c', '十月一号二〇二七年', 'shíyuè yī hào èr líng èr qī nián', 'month, day, year'),
    ], 'b', 'Go from the largest unit to the smallest: year, month, day.'),
    production('q7', 'Say in Mandarin: “We have a meeting at 3:30 on Friday afternoon next week.”',
               '我们下个星期五下午三点半开会。',
               'Wǒmen xià ge xīngqīwǔ xiàwǔ sān diǎn bàn kāihuì. Week, weekday, part of the day and clock time all come before the verb.'),
    production('q8', 'Say in Mandarin: “My birthday is 20 June.”',
               '我的生日是六月二十号。',
               'Wǒ de shēngrì shì liùyuè èrshí hào. In writing, you can use 日 (rì) instead of 号 (hào).'),
    production('q9', 'Say in Mandarin: “I get up at a quarter past seven every day.”',
               '我每天七点一刻起床。',
               'Wǒ měi tiān qī diǎn yí kè qǐchuáng. You can also say 七点十五分 (qī diǎn shíwǔ fēn).'),
]


def is_cjk_ideograph(ch: str) -> bool:
    return unicodedata.name(ch, '').startswith('CJK UNIFIED IDEOGRAPH')


def collect_catalog_refs(doc: dict, catalog: dict[str, str]) -> dict[str, str]:
    text = json.dumps({k: v for k, v in doc.items() if k != 'catalog_character_refs'}, ensure_ascii=False)
    used = {ch for ch in text if is_cjk_ideograph(ch)}
    missing = sorted(used - catalog.keys())
    if missing:
        raise ValueError('characters without a catalogue record: ' + ''.join(missing))
    return {ch: catalog[ch] for ch in sorted(used)}


def checkpoint(target: str, label: str, optional: bool = False, kind: str = 'section') -> dict:
    name = f'practice-{target}' if kind == 'practice' else target
    return {'id': f'{LESSON_ID}--{name}', 'kind': kind, 'label': label, 'optional': optional, 'target_id': target}


def progress_section(key: str, title: str, checkpoints: list[dict]) -> dict:
    return {'id': f'{LESSON_ID}--section--{key}', 'section_key': key, 'title': title, 'checkpoints': checkpoints}


def build_lesson(catalog: dict[str, str]) -> dict:
    blocks = [{'id': bid, 'kind': 'explanation', 'text': text} for bid, text in INTRO]
    for bid, title, turns in DIALOGUES:
        blocks.append({'id': bid, 'kind': 'dialogue', 'title': title, 'turns': [
            {'speaker': s, 'hanzi': h, 'pinyin': p, 'english': e} for s, h, p, e in turns]})
    for _, pid, hanzi, pinyin, pseudo, function, example, note, _ in PATTERNS:
        blocks.append({
            'id': pid, 'kind': 'grammar_pattern', 'pattern_hanzi': hanzi, 'pattern_pinyin': pinyin,
            'pattern_pseudo_translation': pseudo, 'function_en': function,
            'example': {'id': f'ex-{pid[3:]}', 'hanzi': example[0], 'pinyin': example[1], 'english': example[2], 'teaching_note': note},
        })
    for label, sid, rows in SETS:
        prefix = 'td-expr' if label is None else f'td-{sid.split("-", 1)[1]}'
        items = []
        for suffix, hanzi, pinyin, meaning, note in rows:
            item = {'expression_id': f'{prefix}-{suffix}', 'hanzi': hanzi, 'pinyin': pinyin, 'meaning_en': meaning}
            if label:
                item['usage_label'] = label
            if note:
                item['usage_note'] = note
            items.append(item)
        blocks.append({'id': sid, 'kind': 'review_set', 'items': items})

    def pattern_checks(section: str) -> list[dict]:
        return [checkpoint(p[1], p[8]) for p in PATTERNS if p[0] == section]

    doc = {
        'schema_version': 'mandarin-general-lesson/3.4.0',
        'lesson_id': LESSON_ID,
        'lesson_type': 'grammar',
        'lesson': {
            'title': 'Telling the Time, Days & Dates',
            'subtitle': 'Clock times, days of the week, months, years and full dates',
            'description': 'Tell the time, name the days and months, say years and full dates, and make plans for a particular day and hour.',
            'slug': 'time-days-dates',
        },
        'classification': {
            'primary_topic_id': 'time-calendar',
            'topic_ids': ['time-calendar', 'numbers-quantities'],
            'tags': ['telling-time', 'days-of-the-week', 'dates'],
            'course_topic_refs': [],
            'primary_subtopic_id': None,
            'subtopic_ids': [],
        },
        'learning_objectives': [
            'Ask for and tell the time, including half past, quarter past and minutes to the hour.',
            'Name the days of the week and the months, and say last, this and next.',
            'Say years and full dates in the right order.',
            'Tell clock times and months apart from lengths of time, and place each correctly in a sentence.',
        ],
        'metadata': {'status': 'draft', 'template_version': '3.3.0', 'audience': 'Beginner Mandarin learners', 'language': 'zh-CN', 'date_reviewed': None},
        'catalog_character_refs': {},
        'sections': {'blocks': blocks, 'practice': {'enabled': True, 'questions': QUESTIONS}},
        'progress': {'tracking_mode': 'checkpoints', 'sections': [
            progress_section('conversations', 'Conversations', [
                checkpoint('b-intro', 'Learn the largest-to-smallest order'),
                checkpoint('b-dialogue-time', 'Read the conversation about the time'),
                checkpoint('b-dialogue-date', 'Read the conversation about dates'),
            ]),
            progress_section('clock', 'Telling the time', pattern_checks('clock')),
            progress_section('calendar', 'Days, months and years', pattern_checks('calendar')),
            progress_section('words', 'Words and expressions', [
                checkpoint(sid, f'Review {label.lower() if label else "key expressions"} ({len(rows)})', optional=True)
                for label, sid, rows in SETS]),
            progress_section('practice', 'Practice', [checkpoint(q['id'], q['prompt'], kind='practice') for q in QUESTIONS]),
        ]},
        'estimated_minutes': 35,
    }
    doc['catalog_character_refs'] = collect_catalog_refs(doc, catalog)
    return doc


def main():
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']
    doc = build_lesson(catalog)
    validate_core.checks_lesson(doc, catalog)
    expression_ids = [i['expression_id'] for b in doc['sections']['blocks'] if b['kind'] == 'review_set' for i in b['items']]
    if len(expression_ids) != len(set(expression_ids)):
        raise ValueError('duplicate expression_id')

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes((json.dumps(doc, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
    (LESSONS / 'lesson-cards.json').write_bytes(lesson_cards.cards_document(lesson_cards.card_counts(LESSONS)))
    load_script('lesson_summaries', 'generate-lesson-summaries.py').main()
    synced = load_script('sync_public_data', 'sync-public-data.py').sync_lessons()
    print(f'Wrote {OUT.relative_to(ROOT)} ({len(expression_ids)} entries); synced {synced} lessons to public/data/')


if __name__ == '__main__':
    main()
