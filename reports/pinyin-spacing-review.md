# Example-sentence pinyin spacing review

Generated 2026-12-12 while making word grouping in example sentences follow the recorded pinyin
spacing (`src/lib/phrase-pinyin-align.ts` `pinyinWordGuard`, `src/lib/lesson-segments.ts`).

- 16,476 distinct example sentences; 16,416 pair with their recorded pinyin; 15,994 are recorded word by word.
- 250 sentences group differently once a word may no longer cross a recorded pinyin space.
- The 91 below are the ones where following the pinyin leaves more loose single characters than the
  vocabulary alone would. Roughly half are correct pinyin whose word is simply not a vocabulary entry
  (雪地, 两家); the rest look like mis-spaced pinyin (`Nà jiāgōng sī` for 那家公司, `duìshù jù` for 对数据),
  where the recorded reading itself should be corrected at the source. Nothing was changed in the data.

| Sentence | Recorded pinyin | Grouping that follows the pinyin | Grouping from vocabulary alone |
| --- | --- | --- | --- |
| 不好意思，我来晚了。 | bù hǎoyìsi, wǒ lái wǎn le. | 不 · 好 · 意思 · ， · 我 · 来 · 晚 · 了 · 。 | 不好 · 意思 · ， · 我 · 来 · 晚 · 了 · 。 |
| “不好意思，这里有人坐吗？”他问。 | “bù hǎoyìsi, zhèlǐ yǒu rén zuò ma?” tā wèn. | “ · 不 · 好 · 意思 · ， · 这里 · 有人 · 坐 · 吗 · ？” · 他 · 问 · 。 | “ · 不好 · 意思 · ， · 这里 · 有人 · 坐 · 吗 · ？” · 他 · 问 · 。 |
| 公交车站在学校前面。 | gōngjiāochē zhàn zài xuéxiào qiánmiàn. | 公交车 · 站 · 在 · 学校 · 前面 · 。 | 公交 · 车站 · 在 · 学校 · 前面 · 。 |
| 她走过去跟朋友说话。 | tā zǒu guòqù gēn péngyou shuōhuà. | 她 · 走 · 过 · 去 · 跟 · 朋友 · 说话 · 。 | 她 · 走过 · 去 · 跟 · 朋友 · 说话 · 。 |
| 学校前面有一个公交车站。 | xuéxiào qiánmiàn yǒu yí ge gōngjiāochē zhàn. | 学校 · 前面 · 有 · 一个 · 公交车 · 站 · 。 | 学校 · 前面 · 有 · 一个 · 公交 · 车站 · 。 |
| 有人为您服务吗？ | Yǒurén wèi nín fúwù ma? | 有人 · 为 · 您 · 服务 · 吗 · ？ | 有 · 人为 · 您 · 服务 · 吗 · ？ |
| 你喜欢哪种类型的电影？ | Nǐ xǐhuan nǎ zhǒng lèixíng de diànyǐng? | 你 · 喜欢 · 哪 · 种 · 类型 · 的 · 电影 · ？ | 你 · 喜欢 · 哪 · 种类 · 型 · 的 · 电影 · ？ |
| 工作人员领着参观者走进展厅。 | Gōngzuò rényuán lǐngzhe cānguānzhě zǒujìn zhǎntīng. | 工作 · 人员 · 领 · 着 · 参观 · 者 · 走 · 进 · 展 · 厅 · 。 | 工作 · 人员 · 领 · 着 · 参观 · 者 · 走 · 进展 · 厅 · 。 |
| 这件事早晚会知道的。 | Zhè jiàn shì zǎowǎn huì zhīdào de. | 这 · 件 · 事 · 早晚 · 会 · 知道 · 的 · 。 | 这 · 件 · 事 · 早 · 晚会 · 知道 · 的 · 。 |
| 经济增长往往伴随着新的环境挑战。 | Jīngjì zēngzhǎng wǎngwǎng bànsuí zhe xīn de huánjìng tiǎozhàn. | 经济 · 增长 · 往往 · 伴随 · 着 · 新 · 的 · 环境 · 挑战 · 。 | 经济 · 增长 · 往往 · 伴 · 随着 · 新 · 的 · 环境 · 挑战 · 。 |
| 这里有方便残疾人士的通道吗？ | Zhèlǐ yǒufāng biàn cánjí rénshì de tōngdào ma? | 这里 · 有 · 方 · 便 · 残疾 · 人士 · 的 · 通道 · 吗 · ？ | 这里 · 有 · 方便 · 残疾 · 人士 · 的 · 通道 · 吗 · ？ |
| 员工可通过手机完成考勤打卡。 | Yuángōng kětōng guò shǒujī wánchéng kǎoqín dǎkǎ. | 员工 · 可 · 通 · 过 · 手机 · 完成 · 考 · 勤 · 打卡 · 。 | 员工 · 可 · 通过 · 手机 · 完成 · 考 · 勤 · 打卡 · 。 |
| 凡是符合条件的申请人均可报名。 | Fánshì fúhé tiáojiàn de shēnqǐngrén jūnkě bàomíng. | 凡是 · 符合 · 条件 · 的 · 申请 · 人 · 均 · 可 · 报名 · 。 | 凡是 · 符合 · 条件 · 的 · 申请 · 人均 · 可 · 报名 · 。 |
| 新政策提高了退休人员的福利。 | Xīnzhèng cè tígāo le tuìxiū rényuán de fúlì. | 新 · 政 · 策 · 提高 · 了 · 退休 · 人员 · 的 · 福利 · 。 | 新 · 政策 · 提高 · 了 · 退休 · 人员 · 的 · 福利 · 。 |
| 你看门口的公告了吗？ | Nǐ kānmén kǒu de gōnggào le ma? | 你 · 看 · 门 · 口 · 的 · 公告 · 了 · 吗 · ？ | 你 · 看 · 门口 · 的 · 公告 · 了 · 吗 · ？ |
| 拿根棍把球拨出来。 | Ná gēn gùn bǎ qiú bōchū lái. | 拿 · 根 · 棍 · 把 · 球 · 拨 · 出 · 来 · 。 | 拿 · 根 · 棍 · 把 · 球 · 拨 · 出来 · 。 |
| 新旧制度之间设置了过渡期。 | Xīn jiùzhì dù zhījiān shèzhì le guòdù qī. | 新 · 旧 · 制 · 度 · 之间 · 设置 · 了 · 过渡 · 期 · 。 | 新 · 旧 · 制度 · 之间 · 设置 · 了 · 过渡 · 期 · 。 |
| 欢乐的笑声回荡在校园里。 | Huānlè de xiàoshēng huídàng zàixiào yuán lǐ. | 欢乐 · 的 · 笑声 · 回 · 荡 · 在 · 校 · 园 · 里 · 。 | 欢乐 · 的 · 笑声 · 回 · 荡 · 在 · 校园 · 里 · 。 |
| 雪地上的脚印一直通向木屋。 | Xuědì shàng de jiǎoyìn yìzhí tōngxiàng mù wū. | 雪 · 地 · 上 · 的 · 脚印 · 一直 · 通 · 向 · 木 · 屋 · 。 | 雪 · 地上 · 的 · 脚印 · 一直 · 通 · 向 · 木 · 屋 · 。 |
| 食堂为师生准备了可口的饭菜。 | Shítáng wéishī shēng zhǔnbèi le kěkǒu de fàncài. | 食堂 · 为 · 师 · 生 · 准备 · 了 · 可口 · 的 · 饭 · 菜 · 。 | 食堂 · 为 · 师生 · 准备 · 了 · 可口 · 的 · 饭 · 菜 · 。 |
| 这款有别的颜色吗？ | Zhè kuǎn yǒubié de yánsè ma? | 这 · 款 · 有 · 别 · 的 · 颜色 · 吗 · ？ | 这 · 款 · 有 · 别的 · 颜色 · 吗 · ？ |
| 厨师切碎辣椒后加入锅中。 | Chúshī qiēsuì làjiāo hòujiā rù guō zhōng. | 厨师 · 切 · 碎 · 辣椒 · 后 · 加 · 入 · 锅 · 中 · 。 | 厨师 · 切 · 碎 · 辣椒 · 后 · 加入 · 锅 · 中 · 。 |
| 两家人多年来一直保持来往。 | Liǎngjiā rén duō nián lái yìzhí bǎochí láiwǎng. | 两 · 家 · 人 · 多年来 · 一直 · 保持 · 来往 · 。 | 两 · 家人 · 多年来 · 一直 · 保持 · 来往 · 。 |
| 这味道让我联想起家乡。 | Zhè wèidào ràng wǒ liánxiǎng qǐjiā xiāng. | 这 · 味道 · 让 · 我 · 联想 · 起 · 家 · 乡 · 。 | 这 · 味道 · 让 · 我 · 联想 · 起 · 家乡 · 。 |
| 漫长的等待终于有了结果。 | Màncháng de děngdài zhōngyú yǒu le jiéguǒ. | 漫长 · 的 · 等待 · 终于 · 有 · 了 · 结 · 果 · 。 | 漫长 · 的 · 等待 · 终于 · 有 · 了结 · 果 · 。 |
| 模特儿展示了设计师的新作品。 | Mótèr zhǎnshì le shèjìshī de xīnzuò pǐn. | 模特儿 · 展示 · 了 · 设计师 · 的 · 新 · 作 · 品 · 。 | 模特儿 · 展示 · 了 · 设计师 · 的 · 新 · 作品 · 。 |
| 他年轻时在外地念书。 | Tā niánqīng shí zàiwài de niànshū. | 他 · 年轻 · 时 · 在 · 外 · 地 · 念书 · 。 | 他 · 年轻 · 时 · 在 · 外地 · 念书 · 。 |
| 损坏设备的一方应承担赔偿责任。 | Sǔnhuài shèbèi de yīfāng yìngchéng dān péicháng zérèn. | 损坏 · 设备 · 的 · 一 · 方 · 应 · 承 · 担 · 赔偿 · 责任 · 。 | 损坏 · 设备 · 的 · 一 · 方 · 应 · 承担 · 赔偿 · 责任 · 。 |
| 你把头发染黑了？ | Nǐ bǎtóu fā rǎn hēi le? | 你 · 把 · 头 · 发 · 染 · 黑 · 了 · ？ | 你 · 把 · 头发 · 染 · 黑 · 了 · ？ |
| 亲身体验加深了学生对生态的认知。 | Qīnshēn tǐyàn jiāshēn le xuéshēng duìshēng tài de rènzhī. | 亲身 · 体验 · 加深 · 了 · 学生 · 对 · 生 · 态 · 的 · 认知 · 。 | 亲身 · 体验 · 加深 · 了 · 学生 · 对 · 生态 · 的 · 认知 · 。 |
| 那家公司被谁收购了？ | Nà jiāgōng sī bèi shéi shōugòu le? | 那 · 家 · 公 · 司 · 被 · 谁 · 收购 · 了 · ？ | 那 · 家 · 公司 · 被 · 谁 · 收购 · 了 · ？ |
| 这种材料只在特定条件下发生变化。 | Zhèzhǒng cáiliào zhǐ zài tèdìng tiáojiàn xiàfā shēng biànhuà. | 这种 · 材料 · 只 · 在 · 特定 · 条件 · 下 · 发 · 生 · 变化 · 。 | 这种 · 材料 · 只 · 在 · 特定 · 条件 · 下 · 发生 · 变化 · 。 |
| 学校组织学生参加天文观测活动。 | Xuéxiào zǔzhīxué shēng cānjiā tiānwén guāncè huódòng. | 学校 · 组织 · 学 · 生 · 参加 · 天文 · 观测 · 活动 · 。 | 学校 · 组织 · 学生 · 参加 · 天文 · 观测 · 活动 · 。 |
| 这种结构能够调节室内的空气流动。 | Zhèzhǒng jiégòu nénggòu tiáojié shìnèi de kōngqìliú dòng. | 这种 · 结构 · 能够 · 调节 · 室内 · 的 · 空气 · 流 · 动 · 。 | 这种 · 结构 · 能够 · 调节 · 室内 · 的 · 空气 · 流动 · 。 |
| 她在跳水比赛中完成了高难度动作。 | Tā zài tiàoshuǐ bǐsài zhōng wánchéng le gāonán dù dòngzuò. | 她 · 在 · 跳水 · 比赛 · 中 · 完成 · 了 · 高 · 难 · 度 · 动作 · 。 | 她 · 在 · 跳水 · 比赛 · 中 · 完成 · 了 · 高 · 难度 · 动作 · 。 |
| 铜具有良好的导电性能。 | Tóng jùyǒu liánghǎo de dǎodiànxìng néng. | 铜 · 具有 · 良好 · 的 · 导 · 电 · 性 · 能 · 。 | 铜 · 具有 · 良好 · 的 · 导 · 电 · 性能 · 。 |
| 工人挖开路面检查地下管道。 | Gōngrén wā kāilù miàn jiǎnchá dìxià guǎndào. | 工人 · 挖 · 开 · 路 · 面 · 检查 · 地下 · 管道 · 。 | 工人 · 挖 · 开 · 路面 · 检查 · 地下 · 管道 · 。 |
| 往年这时候也这么热吗？ | Wǎngnián zhèshí hòu yě zhème rè ma? | 往年 · 这 · 时 · 候 · 也 · 这么 · 热 · 吗 · ？ | 往年 · 这 · 时候 · 也 · 这么 · 热 · 吗 · ？ |
| 未经许可，外来人员不得进入。 | Wèi jīng xǔkě, wàiláirén yuán bùdé jìnrù. | 未 · 经 · 许可 · ， · 外来 · 人 · 员 · 不得 · 进入 · 。 | 未 · 经 · 许可 · ， · 外来 · 人员 · 不得 · 进入 · 。 |
| 这一发现无疑推动了相关研究。 | Zhè yīfā xiàn wúyí tuīdòng le xiāngguān yánjiū. | 这 · 一 · 发 · 现 · 无疑 · 推动 · 了 · 相关 · 研究 · 。 | 这 · 一 · 发现 · 无疑 · 推动 · 了 · 相关 · 研究 · 。 |
| 新兴产业吸引了大量年轻人才。 | Xīnxīng chǎnyè xīyǐn le dàliàng niánqīngrén cái. | 新兴 · 产业 · 吸引 · 了 · 大量 · 年轻人 · 才 · 。 | 新兴 · 产业 · 吸引 · 了 · 大量 · 年轻 · 人才 · 。 |
| 野生动物在保护区内自由活动。 | Yě shēngdòng wù zài bǎohùqū nèi zìyóuhuódòng. | 野 · 生动 · 物 · 在 · 保护 · 区 · 内 · 自由 · 活动 · 。 | 野生 · 动物 · 在 · 保护 · 区 · 内 · 自由 · 活动 · 。 |
| 工匠把银打造成精致的手镯。 | Gōngjiàng bǎ yín dǎzào chéngjīng zhì de shǒuzhuó. | 工匠 · 把 · 银 · 打造 · 成 · 精 · 致 · 的 · 手 · 镯 · 。 | 工匠 · 把 · 银 · 打造 · 成 · 精致 · 的 · 手 · 镯 · 。 |
| 最近涌现了不少新作品。 | Zuìjìn yǒngxiàn le bùshǎo xīnzuò pǐn. | 最近 · 涌现 · 了 · 不少 · 新 · 作 · 品 · 。 | 最近 · 涌现 · 了 · 不少 · 新 · 作品 · 。 |
| 你会演奏这首乐曲吗？ | Nǐ huìyǎn zòu zhè shǒu yuèqǔ ma? | 你 · 会 · 演 · 奏 · 这 · 首 · 乐曲 · 吗 · ？ | 你 · 会 · 演奏 · 这 · 首 · 乐曲 · 吗 · ？ |
| 专家对数据的可靠性提出了质疑。 | Zhuānjiā duìshù jù de kěkàoxìng tíchū le zhìyí. | 专家 · 对 · 数 · 据 · 的 · 可靠 · 性 · 提出 · 了 · 质疑 · 。 | 专家 · 对 · 数据 · 的 · 可靠 · 性 · 提出 · 了 · 质疑 · 。 |
| 不是的，他是我们的业务主管。 | Bùshi de, tā shì wǒmen de yèwù zhǔguǎn. | 不 · 是 · 的 · ， · 他 · 是 · 我们 · 的 · 业务 · 主管 · 。 | 不 · 是的 · ， · 他 · 是 · 我们 · 的 · 业务 · 主管 · 。 |
| 影片配有中英文字幕。 | Yǐngpiàn pèiyǒu zhōngyīng wén zìmù. | 影片 · 配 · 有 · 中 · 英 · 文 · 字幕 · 。 | 影片 · 配 · 有 · 中 · 英文 · 字幕 · 。 |
| 这个旧柜子太笨重，两个人也搬不动。 | Zhège jiù guìzi tài bènzhòng, liǎnggè rén yě bān bú dòng. | 这个 · 旧 · 柜子 · 太 · 笨重 · ， · 两 · 个 · 人 · 也 · 搬 · 不 · 动 · 。 | 这个 · 旧 · 柜子 · 太 · 笨重 · ， · 两 · 个人 · 也 · 搬 · 不 · 动 · 。 |
| 面粉里掺一点玉米粉，颜色更好看。 | Miànfěn lǐ chān yìdiǎn yùmǐ fěn, yánsè gènghǎo kàn. | 面粉 · 里 · 掺 · 一点 · 玉米 · 粉 · ， · 颜色 · 更 · 好 · 看 · 。 | 面粉 · 里 · 掺 · 一点 · 玉米 · 粉 · ， · 颜色 · 更 · 好看 · 。 |
| 屋子虽然小，住两个人还凑合。 | Wūzi suīrán xiǎo, zhù liǎnggè rén hái còuhe. | 屋子 · 虽然 · 小 · ， · 住 · 两 · 个 · 人 · 还 · 凑合 · 。 | 屋子 · 虽然 · 小 · ， · 住 · 两 · 个人 · 还 · 凑合 · 。 |
| 别粗心大意，出门前再查一遍。 | Bié cūxīndàyì, chū ménqián zài chá yíbiàn. | 别 · 粗心大意 · ， · 出 · 门 · 前 · 再 · 查 · 一 · 遍 · 。 | 别 · 粗心大意 · ， · 出门 · 前 · 再 · 查 · 一 · 遍 · 。 |
| 孩子们簇拥着老师走进展厅。 | Háizi men cùyōng zhe lǎoshī zǒujìn zhǎntīng. | 孩子 · 们 · 簇拥 · 着 · 老师 · 走 · 进 · 展 · 厅 · 。 | 孩子 · 们 · 簇拥 · 着 · 老师 · 走 · 进展 · 厅 · 。 |
| 长期失修正摧残着这些珍贵的壁画。 | Chángqī shīxiū zhèng cuīcán zhe zhèxiē zhēnguì de bìhuà. | 长期 · 失 · 修 · 正 · 摧残 · 着 · 这些 · 珍贵 · 的 · 壁画 · 。 | 长期 · 失 · 修正 · 摧残 · 着 · 这些 · 珍贵 · 的 · 壁画 · 。 |
| 洗手台上的肥皂快用完了。 | Xǐshǒutái shàng de féizào kuài yòng wán le. | 洗 · 手 · 台 · 上 · 的 · 肥皂 · 快 · 用 · 完 · 了 · 。 | 洗 · 手 · 台上 · 的 · 肥皂 · 快 · 用 · 完 · 了 · 。 |
| 这碗面分量足，两个人吃都够。 | Zhè wǎnmiàn fènliàng zú, liǎnggè rén chī dōu gòu. | 这 · 碗 · 面 · 分量 · 足 · ， · 两 · 个 · 人 · 吃 · 都 · 够 · 。 | 这 · 碗 · 面 · 分量 · 足 · ， · 两 · 个人 · 吃 · 都 · 够 · 。 |
| 洗衣液倒得过量，泡沫都溢出来了。 | Xǐyī yè dào de guòliàng, pàomò dōu yìchū lái le. | 洗 · 衣 · 液 · 倒 · 得 · 过量 · ， · 泡沫 · 都 · 溢 · 出 · 来 · 了 · 。 | 洗 · 衣 · 液 · 倒 · 得 · 过量 · ， · 泡沫 · 都 · 溢 · 出来 · 了 · 。 |
| 这家人相处和睦，很少红脸。 | Zhèjiā rén xiāngchǔ hémù, hěnshǎo hóngliǎn. | 这 · 家 · 人 · 相处 · 和睦 · ， · 很 · 少 · 红 · 脸 · 。 | 这 · 家人 · 相处 · 和睦 · ， · 很 · 少 · 红 · 脸 · 。 |
| 低沉的音乐烘托出离别的气氛。 | Dīchén de yīnyuè hōngtuō chū líbié de qìfēn. | 低 · 沉 · 的 · 音乐 · 烘托 · 出 · 离 · 别 · 的 · 气氛 · 。 | 低 · 沉 · 的 · 音乐 · 烘托 · 出 · 离 · 别的 · 气氛 · 。 |
| 别隔着走廊吼，走过去说吧。 | Bié gé zhe zǒuláng hǒu, zǒu guòqù shuō ba. | 别 · 隔 · 着 · 走廊 · 吼 · ， · 走 · 过 · 去 · 说 · 吧 · 。 | 别 · 隔 · 着 · 走廊 · 吼 · ， · 走过 · 去 · 说 · 吧 · 。 |
| 雪地上留下了一串狐狸的脚印。 | Xuědì shàng liúxia le yíchuàn húli de jiǎoyìn. | 雪 · 地 · 上 · 留下 · 了 · 一 · 串 · 狐狸 · 的 · 脚印 · 。 | 雪 · 地上 · 留下 · 了 · 一 · 串 · 狐狸 · 的 · 脚印 · 。 |
| 两个人合租这间屋，挺划得来。 | Liǎnggè rén hézū zhè jiān wū, tǐng huádelái. | 两 · 个 · 人 · 合 · 租 · 这 · 间 · 屋 · ， · 挺 · 划得来 · 。 | 两 · 个人 · 合 · 租 · 这 · 间 · 屋 · ， · 挺 · 划得来 · 。 |
| 演员跪下行礼，向皇上禀报消息。 | Yǎnyuán guìxià xínglǐ, xiàng huángshang bǐngbào xiāoxi. | 演员 · 跪 · 下 · 行 · 礼 · ， · 向 · 皇上 · 禀 · 报 · 消息 · 。 | 演员 · 跪 · 下行 · 礼 · ， · 向 · 皇上 · 禀 · 报 · 消息 · 。 |
| 孩子们围着火箭模型认真观察。 | Háizi men wéizhe huǒjiàn móxíng rènzhēn guānchá. | 孩子 · 们 · 围 · 着 · 火箭 · 模型 · 认真 · 观察 · 。 | 孩子 · 们 · 围 · 着火 · 箭 · 模型 · 认真 · 观察 · 。 |
| 出门前，妈妈交代我记得锁门。 | Chū ménqián, māma jiāodài wǒ jìde suǒmén. | 出 · 门 · 前 · ， · 妈妈 · 交代 · 我 · 记得 · 锁 · 门 · 。 | 出门 · 前 · ， · 妈妈 · 交代 · 我 · 记得 · 锁 · 门 · 。 |
| 语音课上，老师用口音和鼻音作对比。 | Yǔyīn kè shàng, lǎoshī yòng kǒuyīn hé bíyīn zuò duìbǐ. | 语音 · 课 · 上 · ， · 老师 · 用 · 口音 · 和 · 鼻 · 音 · 作 · 对比 · 。 | 语音 · 课 · 上 · ， · 老师 · 用 · 口音 · 和 · 鼻 · 音 · 作对 · 比 · 。 |
| 啦啦队在场边为运动员加油。 | Lālāduì zài chǎngbiān wèi yùndòngyuán jiāyóu. | 啦啦队 · 在 · 场 · 边 · 为 · 运动员 · 加油 · 。 | 啦啦队 · 在场 · 边 · 为 · 运动员 · 加油 · 。 |
| 他对自己吝啬，对朋友却很大方。 | Tā duì zìjǐ lìnsè, duì péngyou què hěndà fāng. | 他 · 对 · 自己 · 吝啬 · ， · 对 · 朋友 · 却 · 很 · 大 · 方 · 。 | 他 · 对 · 自己 · 吝啬 · ， · 对 · 朋友 · 却 · 很 · 大方 · 。 |
| 球迷在看台上为主队呐喊。 | Qiúmí zài kàn táishàng wéizhǔ duì nàhǎn. | 球迷 · 在 · 看 · 台上 · 为 · 主 · 队 · 呐喊 · 。 | 球迷 · 在 · 看台 · 上 · 为 · 主 · 队 · 呐喊 · 。 |
| 离别的歌声让她有些伤感。 | Líbié de gēshēng ràng tā yǒuxiē shānggǎn. | 离 · 别 · 的 · 歌声 · 让 · 她 · 有些 · 伤感 · 。 | 离 · 别的 · 歌声 · 让 · 她 · 有些 · 伤感 · 。 |
| 出门前，她对着镜子梳好了头发。 | Chū ménqián, tā duì zhe jìngzi shū hǎo le tóufa. | 出 · 门 · 前 · ， · 她 · 对 · 着 · 镜子 · 梳 · 好 · 了 · 头发 · 。 | 出门 · 前 · ， · 她 · 对 · 着 · 镜子 · 梳 · 好 · 了 · 头发 · 。 |
| 经过调解，两家人就围墙的高度达成一致。 | Jīngguò tiáojiě, liǎngjiā rén jiù wéiqiáng de gāodù dáchéng yízhì. | 经过 · 调解 · ， · 两 · 家 · 人 · 就 · 围墙 · 的 · 高度 · 达成 · 一致 · 。 | 经过 · 调解 · ， · 两 · 家人 · 就 · 围墙 · 的 · 高度 · 达成 · 一致 · 。 |
| 大家推选她作为代表，与场地方协商时间。 | Dàjiā tuīxuǎn tā zuòwéi dàibiǎo, yǔ chǎng dìfāng xiéshāng shíjiān. | 大家 · 推选 · 她 · 作 · 为 · 代表 · ， · 与 · 场 · 地 · 方 · 协商 · 时间 · 。 | 大家 · 推选 · 她 · 作 · 为 · 代表 · ， · 与 · 场地 · 方 · 协商 · 时间 · 。 |
| 山路上，一头毛驴驮着两袋粮食。 | Shānlù shàng, yìtóu máolǘ tuó zhe liǎngdài liángshi. | 山 · 路 · 上 · ， · 一头 · 毛 · 驴 · 驮 · 着 · 两 · 袋 · 粮食 · 。 | 山 · 路上 · ， · 一头 · 毛 · 驴 · 驮 · 着 · 两 · 袋 · 粮食 · 。 |
| 汤微凉以后再装进保温瓶，别烫着手。 | Tāng wēi liáng yǐhòu zài zhuāngjìn bǎowēnpíng, bié tàngzháo shǒu. | 汤 · 微 · 凉 · 以后 · 再 · 装 · 进 · 保 · 温 · 瓶 · ， · 别 · 烫 · 着 · 手 · 。 | 汤 · 微 · 凉 · 以后 · 再 · 装 · 进 · 保 · 温 · 瓶 · ， · 别 · 烫 · 着手 · 。 |
| 山区冬季降雨稀少，溪流水量也小。 | Shānqū dōngjì jiàngyǔ xīshǎo, xīliú shuǐliàng yě xiǎo. | 山区 · 冬 · 季 · 降 · 雨 · 稀少 · ， · 溪 · 流 · 水 · 量 · 也 · 小 · 。 | 山区 · 冬 · 季 · 降 · 雨 · 稀少 · ， · 溪 · 流水 · 量 · 也 · 小 · 。 |
| 这个姓氏很少见，登记时请再核对一下。 | Zhège xìngshì hěnshǎo jiàn, dēngjì shí qǐng zài héduì yíxià. | 这个 · 姓氏 · 很 · 少 · 见 · ， · 登记 · 时 · 请 · 再 · 核对 · 一下 · 。 | 这个 · 姓氏 · 很 · 少见 · ， · 登记 · 时 · 请 · 再 · 核对 · 一下 · 。 |
| 同一段音乐，被她演绎出了完全不同的情绪。 | Tóng yíduàn yīnyuè, bèi tā yǎnyì chū le wánquán bùtóng de qíngxù. | 同 · 一 · 段 · 音乐 · ， · 被 · 她 · 演绎 · 出 · 了 · 完全 · 不同 · 的 · 情绪 · 。 | 同一 · 段 · 音乐 · ， · 被 · 她 · 演绎 · 出 · 了 · 完全 · 不同 · 的 · 情绪 · 。 |
| 阳光照在雪地上，反射出耀眼的光。 | Yángguāng zhào zài xuědì shàng, fǎnshè chū yàoyǎn de guāng. | 阳光 · 照 · 在 · 雪 · 地 · 上 · ， · 反射 · 出 · 耀眼 · 的 · 光 · 。 | 阳光 · 照 · 在 · 雪 · 地上 · ， · 反射 · 出 · 耀眼 · 的 · 光 · 。 |
| 客人突然增加，店里两个人有些应付不过来。 | Kèrén tūrán zēngjiā, diànlǐ liǎnggè rén yǒuxiē yìngfu bú guòlái. | 客人 · 突然 · 增加 · ， · 店 · 里 · 两 · 个 · 人 · 有些 · 应付 · 不 · 过来 · 。 | 客人 · 突然 · 增加 · ， · 店 · 里 · 两 · 个人 · 有些 · 应付 · 不过 · 来 · 。 |
| 童话里的预言说，春天第一朵花会唤醒古树。 | Tónghuà lǐ de yùyán shuō, chūntiān dì yīduǒhuā huì huànxǐng gǔshù. | 童话 · 里 · 的 · 预言 · 说 · ， · 春天 · 第 · 一 · 朵 · 花 · 会 · 唤醒 · 古 · 树 · 。 | 童话 · 里 · 的 · 预言 · 说 · ， · 春天 · 第一 · 朵 · 花 · 会 · 唤醒 · 古 · 树 · 。 |
| 这家远近闻名的茶馆，开门前就有人排队。 | Zhèjiā yuǎnjìnwénmíng de cháguǎn, kāi ménqián jiù yǒurén páiduì. | 这 · 家 · 远近闻名 · 的 · 茶 · 馆 · ， · 开 · 门 · 前 · 就 · 有人 · 排队 · 。 | 这 · 家 · 远近闻名 · 的 · 茶 · 馆 · ， · 开门 · 前 · 就 · 有人 · 排队 · 。 |
| 冰雹砸在铁皮屋顶上，响得像敲鼓。 | Bīngbáo zá zài tiěpíwū dǐngshàng, xiǎng de xiàng qiāo gǔ. | 冰雹 · 砸 · 在 · 铁 · 皮 · 屋 · 顶 · 上 · ， · 响 · 得 · 像 · 敲 · 鼓 · 。 | 冰雹 · 砸 · 在 · 铁 · 皮 · 屋顶 · 上 · ， · 响 · 得 · 像 · 敲 · 鼓 · 。 |
| 肇事司机停下车，主动联系了受损商铺的店主。 | Zhàoshì sījī tíngxià chē, zhǔdòng liánxì le shòusǔn shāngpù de diànzhǔ. | 肇事 · 司机 · 停 · 下 · 车 · ， · 主动 · 联系 · 了 · 受 · 损 · 商 · 铺 · 的 · 店主 · 。 | 肇事 · 司机 · 停 · 下车 · ， · 主动 · 联系 · 了 · 受 · 损 · 商 · 铺 · 的 · 店主 · 。 |
| 这些编号都指向同一份原始文件。 | Zhèxiē biānhào dōu zhǐxiàng tóng yífèn yuánshǐ wénjiàn. | 这些 · 编号 · 都 · 指向 · 同 · 一 · 份 · 原始 · 文件 · 。 | 这些 · 编号 · 都 · 指向 · 同一 · 份 · 原始 · 文件 · 。 |
| 那场和解终结了两家人多年的争执。 | Nàchǎng héjiě zhōngjié le liǎngjiā rén duōnián de zhēngzhí. | 那 · 场 · 和解 · 终结 · 了 · 两 · 家 · 人 · 多年 · 的 · 争执 · 。 | 那 · 场 · 和解 · 终结 · 了 · 两 · 家人 · 多年 · 的 · 争执 · 。 |
| 同学们在场边挥动彩旗，为球队助威。 | Tóngxué men zài chǎngbiān huīdòng cǎiqí, wèi qiúduì zhùwēi. | 同学 · 们 · 在 · 场 · 边 · 挥 · 动 · 彩 · 旗 · ， · 为 · 球队 · 助威 · 。 | 同学 · 们 · 在场 · 边 · 挥 · 动 · 彩 · 旗 · ， · 为 · 球队 · 助威 · 。 |
| 读书会逐渐壮大，从几个人发展到几十个人。 | Dúshū huì zhújiàn zhuàngdà, cóng jǐgè rén fāzhǎn dào jǐshígè rén. | 读书 · 会 · 逐渐 · 壮大 · ， · 从 · 几 · 个 · 人 · 发展 · 到 · 几 · 十 · 个 · 人 · 。 | 读书 · 会 · 逐渐 · 壮大 · ， · 从 · 几 · 个人 · 发展 · 到 · 几 · 十 · 个人 · 。 |
| 她生在海边，祖籍却在内陆山区。 | Tā shēng zài hǎibiān, zǔjí què zài nèilù shānqū. | 她 · 生 · 在 · 海边 · ， · 祖籍 · 却 · 在 · 内 · 陆 · 山区 · 。 | 她 · 生 · 在 · 海边 · ， · 祖籍 · 却 · 在内 · 陆 · 山区 · 。 |
| 人人生来平等。 | Rénrén shēnglái píngděng. | 人人 · 生 · 来 · 平等 · 。 | 人 · 人生 · 来 · 平等 · 。 |
| 上周日您去哪儿了？ | Shàng Zhōurì nín qù nǎr le? | 上 · 周 · 日 · 您 · 去 · 哪儿 · 了 · ？ | 上周 · 日 · 您 · 去 · 哪儿 · 了 · ？ |
