# Pinyin spacing corrections (applied)

Drafted 2026-12-12 from the [pinyin spacing review](pinyin-spacing-review.md) and **applied by the owner the same
day** (commit `c6201190`): all 46 rows below are now the recorded pinyin in the vocabulary level files, their public
copies and the lessons that quote them. The search index and word-frequency checksums were regenerated afterwards.

- 46 sentences; 40 move spaces only (same letters and tone marks), 6 also correct a
  syllable's reading or tone and are marked, because that is a change of recorded pronunciation, not just spacing.
- The last column is how the sentence's words would group once the proposed pinyin is recorded.
- The other rows of the review list were judged correctly spaced (their word is simply not a vocabulary entry) and get no proposal.
- The review list only catches sentences where the spacing leaves loose characters. Two rows below (本周你有时间吗？,
  他一生气就不说话。) are outside that list (their bad spacing leaves no loose character), so more such cases may exist undetected.

| Sentence | Recorded pinyin | Proposed pinyin | Change | Word grouping after |
| --- | --- | --- | --- | --- |
| 这里有方便残疾人士的通道吗？ | Zhèlǐ yǒufāng biàn cánjí rénshì de tōngdào ma? | Zhèlǐ yǒu fāngbiàn cánjí rénshì de tōngdào ma? | Spacing only | 这里 · 有 · 方便 · 残疾 · 人士 · 的 · 通道 · 吗 |
| 员工可通过手机完成考勤打卡。 | Yuángōng kětōng guò shǒujī wánchéng kǎoqín dǎkǎ. | Yuángōng kě tōngguò shǒujī wánchéng kǎoqín dǎkǎ. | Spacing only | 员工 · 可 · 通过 · 手机 · 完成 · 考 · 勤 · 打卡 |
| 新政策提高了退休人员的福利。 | Xīnzhèng cè tígāo le tuìxiū rényuán de fúlì. | Xīn zhèngcè tígāo le tuìxiū rényuán de fúlì. | Spacing only | 新 · 政策 · 提高 · 了 · 退休 · 人员 · 的 · 福利 |
| 你看门口的公告了吗？ | Nǐ kānmén kǒu de gōnggào le ma? | Nǐ kàn ménkǒu de gōnggào le ma? | **Also changes a reading or tone** | 你 · 看 · 门口 · 的 · 公告 · 了 · 吗 |
| 新旧制度之间设置了过渡期。 | Xīn jiùzhì dù zhījiān shèzhì le guòdù qī. | Xīn jiù zhìdù zhījiān shèzhì le guòdù qī. | Spacing only | 新 · 旧 · 制度 · 之间 · 设置 · 了 · 过渡 · 期 |
| 欢乐的笑声回荡在校园里。 | Huānlè de xiàoshēng huídàng zàixiào yuán lǐ. | Huānlè de xiàoshēng huídàng zài xiàoyuán lǐ. | Spacing only | 欢乐 · 的 · 笑声 · 回 · 荡 · 在 · 校园 · 里 |
| 食堂为师生准备了可口的饭菜。 | Shítáng wéishī shēng zhǔnbèi le kěkǒu de fàncài. | Shítáng wèi shīshēng zhǔnbèi le kěkǒu de fàncài. | **Also changes a reading or tone** | 食堂 · 为 · 师生 · 准备 · 了 · 可口 · 的 · 饭 · 菜 |
| 这款有别的颜色吗？ | Zhè kuǎn yǒubié de yánsè ma? | Zhè kuǎn yǒu biéde yánsè ma? | Spacing only | 这 · 款 · 有 · 别的 · 颜色 · 吗 |
| 厨师切碎辣椒后加入锅中。 | Chúshī qiēsuì làjiāo hòujiā rù guō zhōng. | Chúshī qiēsuì làjiāo hòu jiārù guō zhōng. | Spacing only | 厨师 · 切 · 碎 · 辣椒 · 后 · 加入 · 锅 · 中 |
| 这味道让我联想起家乡。 | Zhè wèidào ràng wǒ liánxiǎng qǐjiā xiāng. | Zhè wèidào ràng wǒ liánxiǎng qǐ jiāxiāng. | Spacing only | 这 · 味道 · 让 · 我 · 联想 · 起 · 家乡 |
| 模特儿展示了设计师的新作品。 | Mótèr zhǎnshì le shèjìshī de xīnzuò pǐn. | Mótèr zhǎnshì le shèjìshī de xīn zuòpǐn. | Spacing only | 模特儿 · 展示 · 了 · 设计师 · 的 · 新 · 作品 |
| 他年轻时在外地念书。 | Tā niánqīng shí zàiwài de niànshū. | Tā niánqīng shí zài wàidì niànshū. | **Also changes a reading or tone** | 他 · 年轻 · 时 · 在 · 外地 · 念书 |
| 损坏设备的一方应承担赔偿责任。 | Sǔnhuài shèbèi de yīfāng yìngchéng dān péicháng zérèn. | Sǔnhuài shèbèi de yīfāng yīng chéngdān péicháng zérèn. | **Also changes a reading or tone** | 损坏 · 设备 · 的 · 一 · 方 · 应 · 承担 · 赔偿 · 责任 |
| 你把头发染黑了？ | Nǐ bǎtóu fā rǎn hēi le? | Nǐ bǎ tóufa rǎn hēi le? | **Also changes a reading or tone** | 你 · 把 · 头发 · 染 · 黑 · 了 |
| 亲身体验加深了学生对生态的认知。 | Qīnshēn tǐyàn jiāshēn le xuéshēng duìshēng tài de rènzhī. | Qīnshēn tǐyàn jiāshēn le xuéshēng duì shēngtài de rènzhī. | Spacing only | 亲身 · 体验 · 加深 · 了 · 学生 · 对 · 生态 · 的 · 认知 |
| 那家公司被谁收购了？ | Nà jiāgōng sī bèi shéi shōugòu le? | Nà jiā gōngsī bèi shéi shōugòu le? | Spacing only | 那 · 家 · 公司 · 被 · 谁 · 收购 · 了 |
| 这种材料只在特定条件下发生变化。 | Zhèzhǒng cáiliào zhǐ zài tèdìng tiáojiàn xiàfā shēng biànhuà. | Zhèzhǒng cáiliào zhǐ zài tèdìng tiáojiàn xià fāshēng biànhuà. | Spacing only | 这种 · 材料 · 只 · 在 · 特定 · 条件 · 下 · 发生 · 变化 |
| 学校组织学生参加天文观测活动。 | Xuéxiào zǔzhīxué shēng cānjiā tiānwén guāncè huódòng. | Xuéxiào zǔzhī xuéshēng cānjiā tiānwén guāncè huódòng. | Spacing only | 学校 · 组织 · 学生 · 参加 · 天文 · 观测 · 活动 |
| 这种结构能够调节室内的空气流动。 | Zhèzhǒng jiégòu nénggòu tiáojié shìnèi de kōngqìliú dòng. | Zhèzhǒng jiégòu nénggòu tiáojié shìnèi de kōngqì liúdòng. | Spacing only | 这种 · 结构 · 能够 · 调节 · 室内 · 的 · 空气 · 流动 |
| 她在跳水比赛中完成了高难度动作。 | Tā zài tiàoshuǐ bǐsài zhōng wánchéng le gāonán dù dòngzuò. | Tā zài tiàoshuǐ bǐsài zhōng wánchéng le gāo nándù dòngzuò. | Spacing only | 她 · 在 · 跳水 · 比赛 · 中 · 完成 · 了 · 高 · 难度 · 动作 |
| 铜具有良好的导电性能。 | Tóng jùyǒu liánghǎo de dǎodiànxìng néng. | Tóng jùyǒu liánghǎo de dǎodiàn xìngnéng. | Spacing only | 铜 · 具有 · 良好 · 的 · 导 · 电 · 性能 |
| 工人挖开路面检查地下管道。 | Gōngrén wā kāilù miàn jiǎnchá dìxià guǎndào. | Gōngrén wā kāi lùmiàn jiǎnchá dìxià guǎndào. | Spacing only | 工人 · 挖 · 开 · 路面 · 检查 · 地下 · 管道 |
| 往年这时候也这么热吗？ | Wǎngnián zhèshí hòu yě zhème rè ma? | Wǎngnián zhè shíhòu yě zhème rè ma? | Spacing only | 往年 · 这 · 时候 · 也 · 这么 · 热 · 吗 |
| 未经许可，外来人员不得进入。 | Wèi jīng xǔkě, wàiláirén yuán bùdé jìnrù. | Wèi jīng xǔkě, wàilái rényuán bùdé jìnrù. | Spacing only | 未 · 经 · 许可 · 外来 · 人员 · 不得 · 进入 |
| 这一发现无疑推动了相关研究。 | Zhè yīfā xiàn wúyí tuīdòng le xiāngguān yánjiū. | Zhè yī fāxiàn wúyí tuīdòng le xiāngguān yánjiū. | Spacing only | 这 · 一 · 发现 · 无疑 · 推动 · 了 · 相关 · 研究 |
| 新兴产业吸引了大量年轻人才。 | Xīnxīng chǎnyè xīyǐn le dàliàng niánqīngrén cái. | Xīnxīng chǎnyè xīyǐn le dàliàng niánqīng réncái. | Spacing only | 新兴 · 产业 · 吸引 · 了 · 大量 · 年轻 · 人才 |
| 野生动物在保护区内自由活动。 | Yě shēngdòng wù zài bǎohùqū nèi zìyóuhuódòng. | Yěshēng dòngwù zài bǎohùqū nèi zìyóu huódòng. | Spacing only | 野生 · 动物 · 在 · 保护 · 区 · 内 · 自由 · 活动 |
| 工匠把银打造成精致的手镯。 | Gōngjiàng bǎ yín dǎzào chéngjīng zhì de shǒuzhuó. | Gōngjiàng bǎ yín dǎzào chéng jīngzhì de shǒuzhuó. | Spacing only | 工匠 · 把 · 银 · 打造 · 成 · 精致 · 的 · 手 · 镯 |
| 最近涌现了不少新作品。 | Zuìjìn yǒngxiàn le bùshǎo xīnzuò pǐn. | Zuìjìn yǒngxiàn le bùshǎo xīn zuòpǐn. | Spacing only | 最近 · 涌现 · 了 · 不少 · 新 · 作品 |
| 你会演奏这首乐曲吗？ | Nǐ huìyǎn zòu zhè shǒu yuèqǔ ma? | Nǐ huì yǎnzòu zhè shǒu yuèqǔ ma? | Spacing only | 你 · 会 · 演奏 · 这 · 首 · 乐曲 · 吗 |
| 专家对数据的可靠性提出了质疑。 | Zhuānjiā duìshù jù de kěkàoxìng tíchū le zhìyí. | Zhuānjiā duì shùjù de kěkàoxìng tíchū le zhìyí. | Spacing only | 专家 · 对 · 数据 · 的 · 可靠 · 性 · 提出 · 了 · 质疑 |
| 影片配有中英文字幕。 | Yǐngpiàn pèiyǒu zhōngyīng wén zìmù. | Yǐngpiàn pèiyǒu zhōngyīngwén zìmù. | Spacing only | 影片 · 配 · 有 · 中 · 英文 · 字幕 |
| 面粉里掺一点玉米粉，颜色更好看。 | Miànfěn lǐ chān yìdiǎn yùmǐ fěn, yánsè gènghǎo kàn. | Miànfěn lǐ chān yìdiǎn yùmǐ fěn, yánsè gèng hǎokàn. | Spacing only | 面粉 · 里 · 掺 · 一点 · 玉米 · 粉 · 颜色 · 更 · 好看 |
| 别粗心大意，出门前再查一遍。 | Bié cūxīndàyì, chū ménqián zài chá yíbiàn. | Bié cūxīndàyì, chūmén qián zài chá yíbiàn. | Spacing only | 别 · 粗心大意 · 出门 · 前 · 再 · 查 · 一 · 遍 |
| 这碗面分量足，两个人吃都够。 | Zhè wǎnmiàn fènliàng zú, liǎnggè rén chī dōu gòu. | Zhè wǎn miàn fènliàng zú, liǎnggè rén chī dōu gòu. | Spacing only | 这 · 碗 · 面 · 分量 · 足 · 两 · 个 · 人 · 吃 · 都 · 够 |
| 出门前，妈妈交代我记得锁门。 | Chū ménqián, māma jiāodài wǒ jìde suǒmén. | Chūmén qián, māma jiāodài wǒ jìde suǒmén. | Spacing only | 出门 · 前 · 妈妈 · 交代 · 我 · 记得 · 锁 · 门 |
| 他对自己吝啬，对朋友却很大方。 | Tā duì zìjǐ lìnsè, duì péngyou què hěndà fāng. | Tā duì zìjǐ lìnsè, duì péngyou què hěn dàfāng. | Spacing only | 他 · 对 · 自己 · 吝啬 · 对 · 朋友 · 却 · 很 · 大方 |
| 球迷在看台上为主队呐喊。 | Qiúmí zài kàn táishàng wéizhǔ duì nàhǎn. | Qiúmí zài kàntái shàng wèi zhǔduì nàhǎn. | **Also changes a reading or tone** | 球迷 · 在 · 看台 · 上 · 为 · 主 · 队 · 呐喊 |
| 出门前，她对着镜子梳好了头发。 | Chū ménqián, tā duì zhe jìngzi shū hǎo le tóufa. | Chūmén qián, tā duì zhe jìngzi shū hǎo le tóufa. | Spacing only | 出门 · 前 · 她 · 对 · 着 · 镜子 · 梳 · 好 · 了 · 头发 |
| 大家推选她作为代表，与场地方协商时间。 | Dàjiā tuīxuǎn tā zuòwéi dàibiǎo, yǔ chǎng dìfāng xiéshāng shíjiān. | Dàjiā tuīxuǎn tā zuòwéi dàibiǎo, yǔ chǎngdì fāng xiéshāng shíjiān. | Spacing only | 大家 · 推选 · 她 · 作 · 为 · 代表 · 与 · 场地 · 方 · 协商 · 时间 |
| 这个姓氏很少见，登记时请再核对一下。 | Zhège xìngshì hěnshǎo jiàn, dēngjì shí qǐng zài héduì yíxià. | Zhège xìngshì hěn shǎojiàn, dēngjì shí qǐng zài héduì yíxià. | Spacing only | 这个 · 姓氏 · 很 · 少见 · 登记 · 时 · 请 · 再 · 核对 · 一下 |
| 童话里的预言说，春天第一朵花会唤醒古树。 | Tónghuà lǐ de yùyán shuō, chūntiān dì yīduǒhuā huì huànxǐng gǔshù. | Tónghuà lǐ de yùyán shuō, chūntiān dì yī duǒ huā huì huànxǐng gǔshù. | Spacing only | 童话 · 里 · 的 · 预言 · 说 · 春天 · 第一 · 朵 · 花 · 会 · 唤醒 · 古 · 树 |
| 这家远近闻名的茶馆，开门前就有人排队。 | Zhèjiā yuǎnjìnwénmíng de cháguǎn, kāi ménqián jiù yǒurén páiduì. | Zhèjiā yuǎnjìnwénmíng de cháguǎn, kāimén qián jiù yǒurén páiduì. | Spacing only | 这 · 家 · 远近闻名 · 的 · 茶 · 馆 · 开门 · 前 · 就 · 有人 · 排队 |
| 冰雹砸在铁皮屋顶上，响得像敲鼓。 | Bīngbáo zá zài tiěpíwū dǐngshàng, xiǎng de xiàng qiāo gǔ. | Bīngbáo zá zài tiěpí wūdǐng shàng, xiǎng de xiàng qiāo gǔ. | Spacing only | 冰雹 · 砸 · 在 · 铁 · 皮 · 屋顶 · 上 · 响 · 得 · 像 · 敲 · 鼓 |
| 本周你有时间吗？ | Běn zhōu nǐ yǒushí jiān ma? | Běn zhōu nǐ yǒu shíjiān ma? | Spacing only | 本 · 周 · 你 · 有 · 时间 · 吗 |
| 他一生气就不说话。 | Tā yìshēng qì jiù bù shuōhuà. | Tā yì shēngqì jiù bù shuōhuà. | Spacing only | 他 · 一 · 生气 · 就 · 不 · 说话 |
