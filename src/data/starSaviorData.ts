import type { StarSaviorUnit } from '../security/schema';

export interface DptBenchmark {
  name: string;
  build: string;
  baseAtk: number;
  advantage: string;
  dptRatio: number;
  windowTotalRatio: number;
  verdict: string;
}

export interface CosmoGateBoss {
  name: string;
  krName: string;
  penalties: string[];
  requirements: string;
  avoidTrap: string;
  assignedTeam: string;
}

export interface StarSaviorTeamPlan {
  id: string;
  title: string;
  targetBoss: string;
  members: string[];
  speedOrder: string;
  keyCheck: string;
  turn1: string[];
  turn2: string[];
  novaBurstPriority: string;
  antiTrap?: string;
}

export const STAR_SAVIOR_DPT_BENCHMARKS: DptBenchmark[] = [
  {
    name: '陽光貓咪·微笑',
    build: '泳裝／3 火花',
    baseAtk: 3457,
    advantage: '+15% 攻、無視抗性水爆彈、0 CD 追擊（70% 攻）＋大招 325% 攻',
    dptRatio: 2.17,
    windowTotalRatio: 1.61,
    verdict: '真 SSS 對王核爆主 C，單體輸出與破韌雙頂點',
  },
  {
    name: '白珍珠·露娜',
    build: '後排攻爆流',
    baseAtk: 2590,
    advantage: '攻＋血雙係數（滿點火 +100% 傷）、回合外反擊＋100% 破防',
    dptRatio: 1.58,
    windowTotalRatio: 1.05,
    verdict: '怪離之表象 240% 搶頂分核心，計入破防收益遠超基準',
  },
  {
    name: '阿莫拉',
    build: '3 代單體標竿',
    baseAtk: 3487,
    advantage: '+15% 攻、+30% 傷、20% 穿防、S3 再動＋短 CD S2',
    dptRatio: 1.56,
    windowTotalRatio: 1.26,
    verdict: 'SSS 全環境單體輸出天花板',
  },
  {
    name: '緹莉雅',
    build: '新星 S3 再動',
    baseAtk: 3562,
    advantage: '+15% 攻、25% 穿防、碎裂、無視抗性慘劇之棘自動 S2',
    dptRatio: 1.43,
    windowTotalRatio: 1.07,
    verdict: '高防王與 AoE 王穩健主 C，無掉層風險',
  },
  {
    name: '原版微笑',
    build: '強化後／6 層矩陣',
    baseAtk: 3408,
    advantage: '+15% 攻、矩陣最高 +50% 攻、自動連擊、S3 100% 破防',
    dptRatio: 1.17,
    windowTotalRatio: 0.96,
    verdict: '強化後單體傷害已於溫迪戈實戰反超克拉麗莎',
  },
  {
    name: '開花克拉麗莎',
    build: '實戰 150 命中（基準）',
    baseAtk: 2963,
    advantage: '0% 攻被動、無穿防／破防、純單段直傷、受擊躍進歸零',
    dptRatio: 1.0,
    windowTotalRatio: 1.0,
    verdict: '廉價控條副輔：適合低配穩過，不適合競速搶頂分（AoE 跌至 0.95x）',
  },
  {
    name: '瑟萊絲',
    build: '對單體王',
    baseAtk: 3459,
    advantage: '+15% 攻、+25% 速、全體驅散＋孤立＋單發 -70% 行動條',
    dptRatio: 0.94,
    windowTotalRatio: 0.81,
    verdict: '莫古魯斯 18 階優於克拉麗莎：不怕 AoE 且不打亂坦克循環',
  },
  {
    name: '萊希',
    build: '前排攻擊坦流',
    baseAtk: 3283,
    advantage: '+15% 攻、115 速、受擊吸血＋拉條、降攻',
    dptRatio: 0.9,
    windowTotalRatio: 0.82,
    verdict: '價值在隊伍位置壓縮：搭婚紗卡蜜省純坦位，且為困難旅程神卡',
  },
  {
    name: '希爾德',
    build: '純坦配裝',
    baseAtk: 2590,
    advantage: 'S2 僅自體免疫與加防、無全隊增傷／再動',
    dptRatio: 0.17,
    windowTotalRatio: 0.17,
    verdict: '純 PVP／太陽屬性迴廊角，PVE 零核心價值',
  },
];

export const COSMO_GATE_S8_BOSSES: CosmoGateBoss[] = [
  {
    name: '莫古魯斯',
    krName: '모굴루스',
    penalties: [
      '6 階：打擊無護盾目標傷害 +20%',
      '15 階：普攻打擊無護盾目標觸發「全體連鎖傷害」',
      '18 階：攻擊 100% 無視效果抵抗驅散 1 個增益',
    ],
    requirements: '高覆蓋全隊護盾手（艾黛）＋快速破韌打斷節奏（偏愛魔女＋吉萊）＋防亂軸控速（瑟萊絲）',
    avoidTrap: '禁用開花克拉麗莎：過度削條會讓前排艾黛護盾冷卻與王出手軸錯位，且全體連鎖 AoE 會直接清空躍進層數。',
    assignedTeam: '一隊｜秩序破韌固傷軸',
  },
  {
    name: '巴斯克維爾的怪獸',
    krName: '바스커빌의 괴수',
    penalties: [
      '6 階：首領速度 +30%',
      '15 階：打擊對象 100% 掛 2 回合流血',
      '18 階：攻擊者身上增益 <= 1 個時，首領受到傷害 -30%',
    ],
    requirements: '多增益常駐覆蓋（自帶多 Buff 主 C 或群拐）＋高頻爆發破韌與單體壓回合輸出（M 教授＋泳裝微笑＋阿莫拉＋婚紗卡蜜）',
    avoidTrap: '禁單 Buff 裸打：必須保證主 C 出手瞬間身上至少維持 >= 2 個增益，否則硬吃 30% 獨立減傷。',
    assignedTeam: '二隊｜全帳頂點 DPR 協攻核爆軸',
  },
  {
    name: '怪離之表象',
    krName: '괴리의 표상',
    penalties: [
      '6 階：首領身上每 1 個減益使首領增傷 +10%（最高 10 層）',
      '15 階：首領打擊對象大招冷卻 +1 回合',
      '18 階：首領每次受擊行動條 +5%',
    ],
    requirements: '高 DPT 單發爆發＋精準核心減益（僅掛破防／降攻不塞雜毛 Debuff）＋反擊壓回合（後排攻爆水著露娜＋萊希／艾蜜莉＋兔女郎夏爾／緹莉雅＋星光華爾滋）',
    avoidTrap: '禁低 DPT 多段刮痧與雜毛減益：頻繁低傷只會幫王無限拉條，掛滿無效減益會讓王傷害翻倍直接秒團。',
    assignedTeam: '三隊｜後排破防反擊爆發軸',
  },
];

export const STAR_SAVIOR_TEAMS: StarSaviorTeamPlan[] = [
  {
    id: 'team-1',
    title: '一隊｜秩序破韌固傷軸',
    targetBoss: '莫古魯斯（18 階／240% 最優）',
    members: ['艾黛（前排）', '偏愛的魔女·亞瑟菈', '吉萊', '瑟萊絲'],
    speedOrder: '艾黛（搶先於王） > 瑟萊絲 > 吉萊 > 偏愛的魔女',
    keyCheck: '不佔用 M 教授、婚紗卡蜜、星光華爾滋任何一人；艾黛必須搶在王首動前鋪全隊護盾。',
    turn1: [
      '艾黛開全隊盾，直接廢除莫古魯斯 6／15 階無盾連鎖。',
      '瑟萊絲視王是否有 Buff 交 S2（驅散＋孤立）或普攻留大招控條。',
      '吉萊開 S3（大招）：自掛 2T 碎裂，賦予碎裂隊友「序曲」＋拉條 20%＋掛王減速。',
      '偏愛魔女開 S3（大招）：全體攻擊＋自掛 3T 碎裂＋拉條＋2 層洞察（觸發吉萊被動全體碎裂加速）。',
    ],
    turn2: [
      '吉萊交 S2（不完全的斷末魔）：將「序曲」升級為「狂想曲」。',
      '偏愛魔女在碎裂狀態交 S2（殘影斬擊）：對王額外 +5 破韌（差 1~2 點即破韌時投入 Nova Burst）。',
      '破韌連鎖：魔女獲額外回合 ＋ 吉萊自動追擊 S2（升級終曲） → 魔女再打已破韌王觸發 180% 攻固傷並立刻重設 S2 冷卻！',
    ],
    novaBurstPriority: '偏愛魔女 S2（確保壓線破韌觸發再動） > 偏愛魔女普攻（+2 固定破韌） > 吉萊普攻（續碎裂）',
  },
  {
    id: 'team-2',
    title: '二隊｜全帳頂點 DPR 協攻核爆軸',
    targetBoss: '巴斯克維爾的怪獸（壓回合核心）',
    members: ['阿莫拉（前排，最高攻）', '永恆承諾·卡蜜', 'M 教授', '陽光貓咪·微笑'],
    speedOrder: 'M 教授 > 永恆承諾·卡蜜 > 阿莫拉 > 陽光貓咪·微笑',
    keyCheck: '必須調整裝備讓阿莫拉（或泳裝微笑）成為全隊面板攻擊力最高者，確保 M 教授 S2 精準鎖定「樣本行為分析」並夾擊。',
    turn1: [
      'M 教授交 S2：賦予最高攻主 C「樣本行為分析（+10% 傷）」並夾擊 → 雙重觸發水爆彈，幫微笑疊火花並替自己拉條疊惡寒。',
      '婚紗卡蜜開 40% 分傷＋護盾保護前排阿莫拉，補齊 >= 2 個增益對策 18 階減傷檢定。',
      '阿莫拉開 S3（夜開之花＋額外回合）→ 立刻接 S2（貫穿之星）降 CD 並自拉條 15%，兩動連觸兩次微笑追擊並推滿 M 教授 5 層惡寒發動「惡性循環」追擊。',
      '陽光貓咪·微笑檢查火花：滿 3 火花且破韌／易傷窗口直接開 S3 打出 115% + 70%×3 = 325% 攻核爆。',
    ],
    turn2: [
      '維持水爆彈追擊與阿莫拉短 CD S2 循環；若前排生存吃緊或需打月屬優勢，可將阿莫拉換為霏（吸血流）或與三隊萊希互換。',
    ],
    novaBurstPriority: '阿莫拉 S2（+20% 自拉條＋補破韌） > 陽光貓咪·微笑 S3（斬殺期補破韌） > M 教授惡性循環窗口前補破韌（吃滿 +30% 破韌傷）',
  },
  {
    id: 'team-3',
    title: '三隊｜後排破防反擊爆發軸',
    targetBoss: '怪離之表象（240% 搶頂分引擎）',
    members: ['萊希（前排，或艾蜜莉）', '星光華爾滋·亞瑟菈', '白珍珠·露娜（後排攻爆）', '兔女郎·夏爾／緹莉雅'],
    speedOrder: '兔女郎·夏爾（或賽拉） > 星光華爾滋 > 萊希 > 緹莉雅 > 白珍珠·露娜',
    keyCheck: '白珍珠·露娜必綁原版露娜阿爾卡納補追傷，以攻爆詞條站後排。',
    antiTrap: '白珍珠·露娜嚴禁隨意開 S3 嘲諷！她的反擊＋100% 破防觸發條件是「隊友」受暴擊，嘲諷吸仇恨會卡死引擎！',
    turn1: [
      '開局自動生效：水著露娜賦予全隊 3T 50% 爆傷抗性，讓前排吃暴擊不死並穩定觸發反擊＋100% 2T 破防。',
      '兔女郎·夏爾開全隊 2T 加攻；若改上緹莉雅，則普攻疊「慘劇之棘」（無視抗性免疫）。',
      '星光華爾滋留 S3 至 Boss 第一波爆發後反手全體抬血、解 2 減益並拉條 15%。',
      '萊希站前排承傷吸血自拉條，僅掛關鍵降攻，避免多餘雜毛 Debuff 觸發 6 階增傷。',
    ],
    turn2: [
      '確認王身上已有露娜反擊掛上的「破防」後，緹莉雅交 Nova Burst ＋ S3 掛碎裂獲額外回合 → 接普攻疊滿 3 層慘劇之棘 → 自動觸發 25% 穿防 S2，單回合三連斬殺且極少觸發王受擊拉條。',
    ],
    novaBurstPriority: '緹莉雅 S3（必給額外回合，質變節點） > 星光華爾滋普攻（緊急解全隊 1 減益＋補破韌）',
  },
];

export const STAR_SAVIOR_PVP_META = [
  {
    archetype: '抗暴反擊陣地隊（聖鎧策略戰 SSS）',
    coreUnits: ['白珍珠·露娜', '希爾德', '星光華爾滋·亞瑟菈', '永恆承諾·卡蜜'],
    winCondition: '利用水著露娜開局全隊 3T 50% 爆傷抗性廢除對手核爆一擊線，隊友吃暴擊立刻觸發露娜高額反擊＋100% 破防；希爾德在 PVP 中憑藉 S2 自體免疫與高防挑釁完美穩住前排（與 PVE 零就業截然不同）。',
    counterTip: '對面擺出露娜反擊隊時，優先使用固傷／無視暴擊機制（偏愛魔女破韌固傷）或賽拉單點強殺露娜本體。',
  },
  {
    archetype: '賽拉先手單核核爆隊（RTA 搶一速）',
    coreUnits: ['賽拉', '阿莫拉／卡奈莉亞', '瑟萊絲', '艾蜜莉'],
    winCondition: '瑟萊絲憑藉 +25% 速搶先手全體驅散＋孤立＋單體 -70% 退條，賽拉 S2 賦予主 C 2T「上級攻擊力增加（+50% 攻）」＋拉條並自身再動，直接穿死對面核心拐。',
    counterTip: '全服（韓／日／亞）合併後聖鎧策略戰一速門檻大幅提高，若速度拼不過務必轉為抗暴反擊防守陣。',
  },
  {
    archetype: '混沌群傷壓制隊（競技場清場）',
    coreUnits: ['卡奈莉亞', '羅莎莉亞', '貴族公主·芙蕾', '永恆承諾·卡蜜'],
    winCondition: '芙蕾全體加爆率＋專武無視抗性全體破防，接羅莎莉亞與卡奈莉亞混沌群傷一波收割。卡奈莉亞在單體星穹上限不如阿莫拉，但 PVP 多目標壓制力極高。',
    counterTip: '注意避開帶艾黛高厚盾或水著露娜防爆反擊的防守陣。',
  },
];

export const STAR_SAVIOR_SOURCE_RULES = [
  {
    tier: 'T1（絕對基準）',
    sources: '官方 NOA 戰鬥公式公告、韓服 NamuWiki（實裝文本與 Lv.200 白值）、韓服 Arca.live（星穹 18 階／240% 通關軸）',
    usage: '決定技能真實運作邏輯、基礎白值、乘區歸屬與競速配隊骨架。',
  },
  {
    tier: 'T2（交叉驗證）',
    sources: '日服 AppMedia、KamiGame、Kazena（韓服配隊整理）、巴哈姆特實測資料',
    usage: '交叉驗證日韓環境共識，補齊星穹各階段詞條與阿爾卡納配置。',
  },
  {
    tier: 'T3（預設棄用）',
    sources: '英文 YouTube 評測、農場型 Tier List 站、開服舊文',
    usage: '僅作關鍵詞索引；凡與 T1 存在結構性衝突（如誤稱希爾德 S2 全隊免疫）一律剔除。',
  },
];

export const INITIAL_STAR_SAVIOR_ROSTER: StarSaviorUnit[] = [
  // SSS (6)
  { id: 'ss-amora', name: '阿莫拉', tag: 'COSMIC', element: '秩序', role: '突擊', tierPvE: 'SSS', tierPvP: 'SS', stars: 0, maxed: false, starArchive: '優先拉滿檔案', gearSet: '攻爆＋穿防散件', atk: 3487, spd: 122, critRate: 92, critDmg: 255, investTier: '第一梯隊（立即拉滿）', coreNote: '20% 穿防、S3 夜開之花＋再動；0★ 上限已碾壓 3★ MAX 克拉麗莎。' },
  { id: 'ss-profm', name: 'M 教授', tag: '印記 1', element: '月', role: '遊俠', tierPvE: 'SSS', tierPvP: 'S', stars: 3, maxed: false, starArchive: '主力檔案已成形', gearSet: '高速協攻套', atk: 3320, spd: 142, critRate: 85, critDmg: 225, investTier: '已成形主力', coreNote: '協攻發動機；S2 綁最高攻夾擊，滿 5 層惡寒追擊（破韌 +30% 傷），勿強綁偏愛魔女。' },
  { id: 'ss-witch', name: '偏愛的魔女·亞瑟菈', tag: 'COSMIC / SHIFTER', element: '秩序', role: '刺客', tierPvE: 'SSS', tierPvP: 'SS', stars: 2, maxed: false, starArchive: '第二梯隊拉滿', gearSet: '攻爆破韌套', atk: 3410, spd: 118, critRate: 90, critDmg: 245, investTier: '第二梯隊（一隊核心）', coreNote: '碎裂下 S2 對王額外 +5 破韌，己方回合破韌再動並觸發 180% 攻固傷重設 S2。' },
  { id: 'ss-smile-swim', name: '陽光貓咪·微笑', tag: 'ANOTHER', element: '星', role: '突擊', tierPvE: 'SSS', tierPvP: 'S', stars: 3, maxed: false, starArchive: '最高優先頂配', gearSet: '頂級雙暴套＋躍進卡', atk: 3457, spd: 116, critRate: 95, critDmg: 270, investTier: '第一梯隊（立即拉滿）', coreNote: '全帳 DPT 2.17x 第一人；無視抗性水爆彈＋0 CD 追擊＋大招 325% 攻核爆。' },
  { id: 'ss-charl-bunny', name: '兔女郎·夏爾', tag: 'ANOTHER', element: '太陽', role: '突擊', tierPvE: 'SSS', tierPvP: 'S', stars: 1, maxed: false, starArchive: '第二梯隊養成', gearSet: '高速輔助輸出套', atk: 3260, spd: 138, critRate: 80, critDmg: 210, investTier: '第二梯隊（三隊群拐）', coreNote: '頂級輸出型團隊拐；全隊 2T 加攻＋高覆蓋增益，雙段普攻聯動協攻。' },
  { id: 'ss-camille-bride', name: '永恆承諾·卡蜜', tag: 'ANOTHER', element: '月', role: '支援', tierPvE: 'SSS', tierPvP: 'SSS', stars: 0, maxed: false, starArchive: '優先拉滿生存檔', gearSet: '高速血防套', atk: 2450, spd: 136, critRate: 25, critDmg: 150, investTier: '第一梯隊（立即拉滿）', coreNote: '第一生存拐；0★ 機制即完整，40% 分傷＋受擊盾＋拉條，讓主 C 站前排省坦位。' },
  // SS (9)
  { id: 'ss-asera-waltz', name: '星光華爾滋·亞瑟菈', tag: 'COSMIC / ANOTHER', element: '秩序', role: '支援', tierPvE: 'SS', tierPvP: 'SSS', stars: 3, maxed: false, starArchive: '主力檔案已成形', gearSet: '高速抵抗治療套', atk: 2520, spd: 135, critRate: 20, critDmg: 150, investTier: '已成形主力', coreNote: '頂級通用奶輔；洞察疊協攻、普攻自動奶、大招全體解 2 減益＋拉條 15%。' },
  { id: 'ss-gile', name: '吉萊', tag: 'COSMIC', element: '混沌', role: '法師', tierPvE: 'SS', tierPvP: 'S', stars: 0, maxed: false, starArchive: '第二梯隊拉滿', gearSet: '高速輔助套', atk: 3050, spd: 128, critRate: 70, critDmg: 195, investTier: '第二梯隊（一隊引擎）', coreNote: '偏愛魔女專屬破韌副輔；激動提升全隊破韌傷 +30%，大招序曲＋20% 拉條，破韌自動追擊 S2。' },
  { id: 'ss-aide', name: '艾黛', tag: '常駐', element: '星', role: '防禦', tierPvE: 'SS', tierPvP: 'S', stars: 3, maxed: false, starArchive: '主力防禦檔', gearSet: '高速厚盾套（快過王）', atk: 2410, spd: 145, critRate: 15, critDmg: 150, investTier: '已成形主力', coreNote: '長線全隊護盾特化坦；莫古魯斯 6／15 階無盾連鎖的唯一最穩解。' },
  { id: 'ss-emily', name: '艾蜜莉', tag: '常駐', element: '月', role: '防禦', tierPvE: 'SS', tierPvP: 'SS', stars: 2, maxed: false, starArchive: '備用坦檔', gearSet: '速度血防套', atk: 2490, spd: 132, critRate: 20, critDmg: 150, investTier: '已成形替補', coreNote: '再動機能型坦克；前排承傷同時賦予主 C 額外行動節奏，通用度遠高於希爾德。' },
  { id: 'ss-luna-pearl', name: '白珍珠·露娜', tag: 'ANOTHER', element: '太陽', role: '防禦', tierPvE: 'SS', tierPvP: 'SSS', stars: 1, maxed: false, starArchive: '第二梯隊攻爆檔', gearSet: '後排攻爆套＋原版露娜卡', atk: 2590, spd: 112, critRate: 90, critDmg: 250, investTier: '第二梯隊（頂分＆PVP）', coreNote: 'PVP SSS＋星穹怪離 240% 核心；開局 3T 50% 爆傷抗性，後排靠隊友受暴擊觸發反擊＋100% 破防。' },
  { id: 'ss-tilia', name: '緹莉雅', tag: '常駐', element: '太陽', role: '刺客', tierPvE: 'SS', tierPvP: 'S', stars: 0, maxed: false, starArchive: '第二梯隊養成', gearSet: '高攻雙暴套', atk: 3562, spd: 118, critRate: 90, critDmg: 240, investTier: '第二梯隊（三隊收割）', coreNote: '25% 穿防主 C；慘劇之棘無視抗性自動觸發 S2，新星大招給額外回合。' },
  { id: 'ss-rosalia', name: '羅莎莉亞', tag: 'COSMIC', element: '混沌', role: '遊俠', tierPvE: 'SS', tierPvP: 'SS', stars: 0, maxed: false, starArchive: '第三梯隊養成', gearSet: '群傷攻爆套', atk: 3340, spd: 124, critRate: 88, critDmg: 230, investTier: '第三梯隊（速刷破防）', coreNote: '頂級群體破防＋清雜大核；日常速刷與多目標環境首選。' },
  { id: 'ss-efendel', name: '盛放祝福·艾芬黛爾', tag: 'ANOTHER', element: '太陽', role: '法師', tierPvE: 'SS', tierPvP: 'A', stars: 1, maxed: false, starArchive: '對策檔', gearSet: '攻爆對策套', atk: 3280, spd: 120, critRate: 85, critDmg: 220, investTier: '對策替補', coreNote: '厚盾首領特攻手；對護盾目標 +150% 傷害兼推條。' },
  { id: 'ss-sera', name: '賽拉', tag: 'COSMIC', element: '秩序', role: '刺客', tierPvE: 'SS', tierPvP: 'SSS', stars: 3, maxed: false, starArchive: '第三梯隊／PVP 主力', gearSet: '極速輔助爆發套', atk: 3390, spd: 148, critRate: 85, critDmg: 220, investTier: '第三梯隊（PVP神角）', coreNote: 'S2 賦予 2T 上級加攻（+50% 攻）＋拉條＋自身再動，PVP 與單核衝分神角。' },
  // S (8)
  { id: 'ss-celes', name: '瑟萊絲', tag: '常駐', element: '月', role: '刺客', tierPvE: 'S', tierPvP: 'SS', stars: 0, maxed: false, starArchive: '第三梯隊養成', gearSet: '極速命中套', atk: 3459, spd: 146, critRate: 75, critDmg: 195, investTier: '第三梯隊（一隊控條）', coreNote: '+25% 速、全體驅散＋孤立＋單發 -70% 行動條；莫古魯斯 18 階優於克拉麗莎。' },
  { id: 'ss-leicy', name: '萊希', tag: 'COSMIC', element: '混沌', role: '遊俠', tierPvE: 'S', tierPvP: 'S', stars: 0, maxed: false, starArchive: '第三梯隊／旅程神卡', gearSet: '攻擊吸血前排套', atk: 3283, spd: 132, critRate: 82, critDmg: 215, investTier: '第三梯隊（旅程＆攻擊坦）', coreNote: '困難旅程單刷神卡；搭婚紗卡蜜站前排省坦位，並可與水著露娜疊雙降攻。' },
  { id: 'ss-fei', name: '霏', tag: '常駐', element: '月', role: '突擊', tierPvE: 'S', tierPvP: 'S', stars: 1, maxed: false, starArchive: '替補檔', gearSet: '前排吸血攻爆套', atk: 3290, spd: 120, critRate: 85, critDmg: 220, investTier: '替補按需', coreNote: '前排吸血流高頻輸出，與 M 教授相性極佳，可替補二隊阿莫拉。' },
  { id: 'ss-ling', name: '凌', tag: '常駐', element: '星', role: '刺客', tierPvE: 'S', tierPvP: 'S', stars: 2, maxed: false, starArchive: '躍進輔助檔', gearSet: '速度輔助套', atk: 3180, spd: 134, critRate: 80, critDmg: 205, investTier: '替補按需', coreNote: '全隊躍進補給手，可輔助泳裝微笑解決躍進斷檔。' },
  { id: 'ss-frey-noble', name: '貴族公主·芙蕾', tag: 'ANOTHER', element: '月', role: '法師', tierPvE: 'S', tierPvP: 'SS', stars: 1, maxed: false, starArchive: '月隊副輔檔', gearSet: '高速輔攻套', atk: 3120, spd: 136, critRate: 80, critDmg: 200, investTier: '替補按需', coreNote: '全體加爆率＋再動，專武大招全體無視抗性破防，月屬隊與 PVP 群爆優秀副輔。' },
  { id: 'ss-smile-og', name: '原版微笑', tag: '強化後', element: '星', role: '遊俠', tierPvE: 'S', tierPvP: 'A', stars: 1, maxed: false, starArchive: '備用星屬 C', gearSet: '攻爆套', atk: 3408, spd: 118, critRate: 85, critDmg: 225, investTier: '替補按需', coreNote: '強化後 6 層矩陣 +50% 攻＋100% 破防，單體 DPT 1.17x 反超克拉麗莎。' },
  { id: 'ss-clarissa', name: '開花克拉麗莎', tag: 'SSR MAX', element: '星', role: '遊俠', tierPvE: 'S', tierPvP: 'A', stars: 3, maxed: true, starArchive: '現有 MAX 維持即可', gearSet: '150 命中控條套', atk: 2963, spd: 130, critRate: 70, critDmg: 190, investTier: '停止再傾注頂裝', coreNote: '降級為「無 AoE 單體王專用控條工具人」，不再佔用競速主力頂裝。' },
  { id: 'ss-canelia', name: '卡奈莉亞', tag: 'COSMIC', element: '混沌', role: '法師', tierPvE: 'S', tierPvP: 'SS', stars: 3, maxed: false, starArchive: 'PVP／多目標檔', gearSet: '群傷攻爆套', atk: 3360, spd: 126, critRate: 88, critDmg: 235, investTier: 'PVP 優先', coreNote: '混沌群傷法師，偏 PVP 競技場與多目標推圖，單體星穹上限低於 SSS 核。' },
  // A (4)
  { id: 'ss-hilde', name: '希爾德', tag: 'Lv.1 待機', element: '太陽', role: '防禦', tierPvE: 'A', tierPvP: 'SS', stars: 2, maxed: false, starArchive: 'PVE 停練（PVP 專用）', gearSet: '高防抗性坦套', atk: 2590, spd: 112, critRate: 15, critDmg: 150, investTier: '停止投入 PVE 資源', coreNote: '勘誤定論：S2 僅自體免疫與加防，PVE 除太陽迴廊外無就業，專注 PVP 即可。' },
  { id: 'ss-frey-og', name: '原版芙蕾', tag: '常駐', element: '星', role: '支援', tierPvE: 'A', tierPvP: 'A', stars: 2, maxed: false, starArchive: '板凳', gearSet: '血量盾奶套', atk: 2380, spd: 120, critRate: 15, critDmg: 150, investTier: '暫停投入', coreNote: '純血盾奶輔，功能性全面被星光華爾滋、婚紗卡蜜與艾黛覆蓋。' },
  { id: 'ss-scarlet', name: '絲卡蕾', tag: 'ANOTHER', element: '太陽', role: '遊俠', tierPvE: 'A', tierPvP: 'A', stars: 2, maxed: false, starArchive: '板凳', gearSet: '燃燒輸出套', atk: 3150, spd: 122, critRate: 80, critDmg: 205, investTier: '暫停投入', coreNote: '燃燒體系受限於怪離減益懲罰與高防王係數，優先度低於緹莉雅／兔女郎夏爾。' },
  { id: 'ss-bell', name: '貝爾·莉絲', tag: '常駐', element: '星', role: '遊俠', tierPvE: 'A', tierPvP: 'A', stars: 0, maxed: false, starArchive: '板凳', gearSet: '輸出過渡套', atk: 3040, spd: 120, critRate: 75, critDmg: 195, investTier: '暫停投入', coreNote: '星屬遊俠競爭激烈，輸出與功能全面被泳裝微笑與強化原版微笑覆蓋。' },
];
