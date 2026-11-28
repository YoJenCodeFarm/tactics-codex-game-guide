import type { ResonanceCrew } from '../security/schema';

export interface ResonanceTeamPreset {
  id: string;
  name: string;
  roleSummary: string;
  lineup: { pos: string; members: string[] }[];
  layer1Settings: {
    multiSync: string;
    captainSkill: string;
    ultimateSkill: string;
    holdCards: string;
    enemyCards: string;
    discardPolicy: string;
  };
  layer2Sequence: string[];
  layer2HighPressureNote: string;
  layer3Targets: { card: string; setting: string; reason: string }[];
  disabledCards: { card: string; reason: string }[];
  altVariant?: {
    toggleLabel: string;
    description: string;
    altSequence: string[];
  };
}

export const RESONANCE_EVIDENCE_PYRAMID = [
  {
    level: 'L1（最高優先）',
    type: '玩家實機截圖與介面核對',
    example: 'S1 12 人自選名單、卡塔斯「斬裂」冰系增傷截圖、「卡牌設置」五項、單卡「選擇操作」、三張《TATAKAU》衍生牌皆為 1 費',
    rule: '絕對優先；任何外部攻略與實機顯示不符時立即覆寫。',
  },
  {
    level: 'L2（結構化查證）',
    type: '現行版本結構化資料庫與原文技能表',
    example: '日服 resonance.wikiru.jp（小紅帽全技能與專武）、Bilibili WIKI、巴哈姆特 2025 卡塔斯火焰重製紀錄',
    rule: '作為倍率、費用、衍生卡全量清查與機制聯動計算依據。',
  },
  {
    level: 'L3（環境共識）',
    type: '跨服強度榜與主流配隊模板',
    example: '日服 Gamerch 2026 總評榜、Wikiru 小紅帽入門隊、蕾克低標隊骨架',
    rule: '作為保值度、主 C／輔 C 定位與組隊骨架依據。',
  },
  {
    level: 'L4（降權／排除）',
    type: '過時開服攻略與未核對臆測',
    example: '2024 年將 SR 菲妮婭當小紅帽的舊棄牌雷代碼、卡塔斯重製前舊評價',
    rule: '絕不採納為定案依據；未核對細節一律隔離至「待確認項目」。',
  },
];

export const RESONANCE_S1_TREE = [
  {
    step: '步驟 1｜剔除已持有乘員',
    target: '卡塔斯、那由他',
    verdict: '淘汰',
    detail: '那由他 0 覺醒即完全體；原版卡塔斯主 C 已被 0 覺醒聯動小紅帽取代，換碎片性價比極低。',
  },
  {
    step: '步驟 2｜診斷帳號最強核心瓶頸',
    target: '0 覺醒 SSR 森林之外·小紅帽',
    verdict: '核心基準',
    detail: '32000% 無視防禦暗傷＋【赤痕】自給最終傷＋波羅 3 倍生命代坦；唯一結構瓶頸是極度缺費，且 5 費 30 秒大招需靠高頻出牌（每張 -6 秒）週轉。',
  },
  {
    step: '步驟 3｜對比未持有 10 名候選',
    target: '星花 vs 卡洛琳／苔妮／其餘 7 名',
    verdict: '唯一首選：星花（T0）',
    detail: '星花《繁星》全牌 -1 費、《歌唱》0 費超額回 7 費、《優雅／自拍》抽牌並增傷紅卡 50%，精準對口一隊小紅帽與二隊卡塔斯火隊。卡洛琳僅限純引雷且常需 1 覺；苔妮會導致一二隊同時嚴重缺費。',
  },
];

export const RESONANCE_TEAMS: ResonanceTeamPreset[] = [
  {
    id: 'res-team-1',
    name: '第一隊｜暗黑紅卡爆發循環隊（主力）',
    roleSummary: '以 0 覺醒小紅帽為主核，星花＋那由他雙 T0 產費過牌，3 覺 R 靜流精準抓紅卡回費，SSR 真咲擔任輔 C 強開隊長技並疊 5 層【聖冕】+50% 傷。',
    lineup: [
      { pos: '前排', members: ['森林之外·小紅帽（隊長）', '星花（S1 自選）'] },
      { pos: '中排', members: ['那由他', '靜流（R 3 覺）'] },
      { pos: '後排', members: ['真咲（爆發輔 C）'] },
    ],
    layer1Settings: {
      multiSync: '開啟',
      captainSkill: '開啟（冷卻就緒立即施放觸發波羅夾擊）',
      ultimateSkill: '關閉（防止《繁星》4 費搶在 0 費回費前卡死）',
      holdCards: '0（有牌即出，最大化縮短小紅帽大招冷卻）',
      enemyCards: '最後使用（負面自傷關改不使用／破盾任務卡改優先）',
      discardPolicy: '直接打出（停用自動整手棄牌）',
    },
    layer2Sequence: [
      '歌唱 (0費回7)',
      '那由他四張0費衍生',
      '魔術師 (0費)',
      'TATAKAE (0費)',
      '三張1費TATAKAU',
      '夥伴 (3費保波羅)',
      '教皇 (疊聖冕)',
      '皇帝 (強開隊長技)',
      '惡果／女皇',
      '優雅／自拍',
      '強行突破 (抓紅卡)',
      '震撼彈',
      '紅之慘劇 (大招)',
      '肉斷大斧 (主紅卡)',
      '繁星 (減費)',
      '無界之淵',
      '洗牌 (手牌<=5)',
      '謎 (6費溢費開)',
      '戰車／暗藝',
      '消失 (末位保命)',
    ],
    layer2HighPressureNote: '0 費回費牌明確置於 3 費《夥伴》之前（v2 關鍵修正：不搶召喚費且先產費）。遇極限高壓導致波羅頻繁瀕死時，將後排真咲切回 3 覺 R 阿爾喀娜，並可將《夥伴》調升至 1 費 TATAKAU 之前。',
    layer3Targets: [
      { card: '真咲《教皇》', setting: '以隊長作為目標釋放', reason: '實機確認切換目標會清空全部【聖冕】層數；鎖定小紅帽才能疊滿 5 層 +50% 傷並抽小紅帽技能牌。' },
      { card: '真咲《惡果》', setting: '以隊長作為目標釋放', reason: '鎖定小紅帽吃滿 +50% 技能傷與雙倍最大攻速普攻並抽 1 牌。' },
      { card: '真咲《女皇》／那由他《消失》', setting: '以血量百分比最少的友方為目標', reason: '負責單體急救與隱形保命，避免波羅陣亡連帶自盡。' },
      { card: '星花《自拍》／那由他《再構之力》《淨化之光》', setting: '直接釋放（不勾選生命值門檻）', reason: '實機確認無目標選單或僅帶血量門檻；不勾門檻才能即時開 80% 減傷與消負能回血。' },
    ],
    disabledCards: [
      { card: '靜流《強襲指令》（4 費）', reason: '高費低效益，嚴重搶奪主力紅卡費用。' },
      { card: '0 覺醒真咲《惡魔》（5 費）', reason: '0 覺醒階段費用過重拖慢牌庫循環，需 2 覺厄瑞波斯才考慮轉副輸出軸。' },
    ],
    altVariant: {
      toggleLabel: '切換高壓生存備案（後排真咲 → 3 覺 R 阿爾喀娜）',
      description: '當高難首領傷害過高導致波羅瀕死時，停用真咲，改以 3 覺阿爾喀娜《自然回聲》《靈蝶環舞》《原初之夢》穩定全隊血線，並將 3 費《夥伴》提前至 1 費 TATAKAU 之前。',
      altSequence: [
        '歌唱 (0費)',
        '那由他四張0費衍生',
        'TATAKAE (0費)',
        '夥伴 (3費提前保命)',
        '三張1費TATAKAU',
        '自然回聲／靈蝶環舞',
        '優雅／自拍',
        '強行突破',
        '震撼彈',
        '紅之慘劇',
        '肉斷大斧',
        '繁星',
        '原初之夢',
        '洗牌',
        '謎',
        '消失',
      ],
    },
  },
  {
    id: 'res-team-2',
    name: '第二隊｜卡塔斯火傷點燃隊',
    roleSummary: '卡塔斯 20000% 火焰核心＋卡萊雅《富氧大氣》點燃翻倍＋塔拉 1 費精準檢索 3 費紅卡與棄牌區回收；不為冰系「斬裂」拆散產費與點燃軸。',
    lineup: [
      { pos: '前排', members: ['卡塔斯（隊長）', '星花', '馮·里奈'] },
      { pos: '中排', members: ['塔拉（1 費紅卡檢索＋回收）'] },
      { pos: '後排', members: ['卡萊雅（點燃翻倍）'] },
    ],
    layer1Settings: {
      multiSync: '開啟',
      captainSkill: '開啟（快速推進《鏈之間》壹／貳／參階段）',
      ultimateSkill: '關閉（避免《繁星》《富氧大氣》開局卡費）',
      holdCards: '0（高速出牌推進點燃與大招）',
      enemyCards: '最後使用',
      discardPolicy: '直接打出',
    },
    layer2Sequence: [
      '能量泡泡糖 (0費回5)',
      '歌唱 (0費回7)',
      'TATAKAE (0費)',
      '三張1費TATAKAU',
      '優雅／自拍',
      '可靠夥伴 (1費抓3費紅卡)',
      '炎躍斬 (3費紅卡)',
      '鏈之間 壹／貳／參',
      '錨點傳送 (3費抓點燃)',
      '繁星 (減費)',
      '富氧大氣 (點燃翻倍)',
      '暗耀斬鋼 (共4衍生)',
      '微波 (4費單體回血)',
      '旋羽 (防誤棄排後段)',
      '反振',
    ],
    layer2HighPressureNote: '塔拉《旋羽》具丟棄最右側手牌副作用，務必排在核心紅卡之後。目前無全隊秒殺壓力故禁用 5 費《制敵扳機》全力輸出。',
    layer3Targets: [
      { card: '全員可用牌', setting: '100% 確定設【直接釋放】', reason: '經 v8 實機全量核對，火隊無須單獨指定目標。' },
    ],
    disabledCards: [
      { card: '馮·里奈《吸收》', reason: '非棄牌隊禁用以防止產生黑卡《負能》汙染手牌（連帶停產反轉／散熱）。' },
      { card: '馮·里奈《制敵扳機》（5 費）', reason: '無秒殺壓力時暫禁以拉滿輸出；遇高壓關卡即刻解禁移回第 10 順位。' },
    ],
    altVariant: {
      toggleLabel: '切換高壓防秒殺模式（解禁 5 費《制敵扳機》）',
      description: '面對高壓全體秒殺首領時，解除馮·里奈 5 費《制敵扳機》（全隊無敵 3 秒＋抽 3 牌）禁用並插入第 10 順位。',
      altSequence: [
        '能量泡泡糖 (0費)',
        '歌唱 (0費)',
        'TATAKAE (0費)',
        '三張1費TATAKAU',
        '優雅／自拍',
        '可靠夥伴 (1費)',
        '炎躍斬',
        '鏈之間',
        '錨點傳送',
        '制敵扳機 (5費全隊無敵)',
        '繁星',
        '富氧大氣',
        '暗耀斬鋼',
        '微波',
        '旋羽',
      ],
    },
  },
  {
    id: 'res-team-3',
    name: '第三隊｜菲妮婭對策棄牌引雷隊',
    roleSummary: '僅在高火抗關卡需雷傷應對時啟用；馮·里奈單前排兼製造黑卡《負能》充當《奔雷》棄牌彈藥，葉珏提供引雷落雷環境。',
    lineup: [
      { pos: '前排', members: ['馮·里奈（唯一前排＋產黑卡彈藥）'] },
      { pos: '中排', members: ['菲妮婭（隊長 1 覺）', '葉珏（1 覺）', '那由他'] },
      { pos: '後排', members: ['艾略特（2 覺治療＋得意技回收）'] },
    ],
    layer1Settings: {
      multiSync: '開啟',
      captainSkill: '必須關閉！（防止手牌僅 1~2 張時無視權重搶開《奔雷》傷害歸零）',
      ultimateSkill: '關閉（防止《電光石火》《制敵扳機》開局卡費）',
      holdCards: '半手動設【0】／純掛機設【3】',
      enemyCards: '最後使用或不使用（留作《奔雷》棄牌張數彈藥）',
      discardPolicy: '直接打出',
    },
    layer2Sequence: [
      '那由他四張0費衍生',
      '0費散熱 (衍生)',
      '制敵扳機 (墊手牌＋無敵)',
      '錦囊／致勝閃耀',
      '閃冕／滾雷',
      '艾略特治療回收組',
      '吸收／2費反轉／反振',
      '洗牌／謎',
      '電光石火 (引雷環境)',
      '奔雷 (末位清牌爆發)',
    ],
    layer2HighPressureNote: '不帶 SR 莉薇婭（後排無法替代唯一前排馮·里奈）與 SR 黛絲莉（中排三席已滿）。建議手牌滿 6 張時半手動點放《奔雷》。',
    layer3Targets: [
      { card: '菲妮婭／葉珏／那由他／馮·里奈', setting: '直接釋放', reason: '4 名主力皆已核對。' },
      { card: '艾略特（待實機確認項目）', setting: '視選單設血量最少友方／隊長或直接釋放', reason: '依顯性隔離規範標註為待實機點開確認項目。' },
    ],
    disabledCards: [
      { card: '黑卡《負能》／敵方雜牌', reason: '保留於手牌充當《奔雷》棄牌爆發倍率，勿浪費費用主動清掉。' },
    ],
  },
];

export const RESONANCE_DERIVATIVE_AUDIT = [
  { crew: '星花', cards: '《歌唱》(0費)、三張《TATAKAU》衍生(皆1費)、《自拍》(黃卡)', status: '已全量納表（v6/v8 核對）' },
  { crew: '那由他', cards: '《破構之雷》《再構之力》《淨化之光》《立構之炎》(皆0費)、黑卡《負能》(《謎》衍生)', status: '已全量納表（v8 核對）' },
  { crew: '真咲', cards: '《惡果》(1費)、《暗藝》(2費)、《無界之淵》(4費)', status: '已全量納表（v7/v8 核對）' },
  { crew: '卡塔斯', cards: '《鏈之間·壹／貳／參》(階段進階)、《暗耀斬鋼》(共振4之5費衍生)', status: '已全量納表（v6 核對）' },
  { crew: '馮·里奈', cards: '《散熱》(0費)、《反轉》(2費)、黑卡《負能》', status: '二隊隨禁吸收停產／三隊全編入' },
  { crew: '其餘 6 名主力（小紅帽／靜流／卡萊雅／塔拉／菲妮婭／葉珏）', cards: '無額外獨立衍生手牌', status: '全量清查確認完畢' },
];

export const RESONANCE_UNVERIFIED_ITEMS = [
  '備選乘員單卡選單：第三隊後排「R 艾略特」治療／回收卡、以及第一隊高壓備案「R 阿爾喀娜《靈蝶環舞》」尚未實機點開確認是否具目標指定選單。',
  '前排備選「SR 晃（1 覺醒）」細部費用：尚未核對其具體技能名稱與單張費用，日後替換馮·里奈時需確認是否有 4 費以上純防禦卡需禁用。',
  '聯動首日後續實測：2026/11/17 首發「蕾克低標隊」詳細出牌軸與小紅帽畢業裝備詞條明細，待各大百科補齊後透過版本中心匯入更新。',
];

export const INITIAL_RESONANCE_ROSTER: ResonanceCrew[] = [
  // SSR (4)
  { id: 'res-masaki', name: '真咲', rarity: 'SSR', position: '後排', level: 37, resonance: 4, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '回費／大招循環詞條優先', teamRole: '一隊爆發輔 C（教皇＋皇帝＋惡果）' },
  { id: 'res-katas', name: '卡塔斯', rarity: 'SSR', position: '前排', level: 33, resonance: 1, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '紅卡增傷／火傷詞條（目標共4開暗耀斬鋼）', teamRole: '二隊火傷點燃隊長' },
  { id: 'res-redhood', name: '森林之外·小紅帽', rarity: 'SSR', position: '前排', level: 1, resonance: 0, awakening: 0, weapon: '專武《漆黑之刃》（目標）', armor: '未配置', accessory: '未配置', affixNote: '0覺即完全體，優先拉升共振 1~5 與紅卡／暗傷詞條', teamRole: '一隊核心主 C 兼前排波羅坦傷' },
  { id: 'res-nayuta', name: '那由他', rarity: 'SSR', position: '中排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '0覺即完全體，過牌與起始費用詞條', teamRole: '一隊／三隊 T0 0費過牌引擎' },
  // SR (12)
  { id: 'res-yejue', name: '葉珏', rarity: 'SR', position: '中排', level: 1, resonance: 0, awakening: 1, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '引雷增傷詞條', teamRole: '三隊引雷環境核心' },
  { id: 'res-livia', name: '莉薇婭', rarity: 'SR', position: '後排', level: 29, resonance: 0, awakening: 1, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '前期過渡（三隊因站位被馮·里奈與艾略特淘汰）', teamRole: '過渡備用' },
  { id: 'res-fenia', name: '菲妮婭', rarity: 'SR', position: '中排', level: 1, resonance: 0, awakening: 1, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '雷傷／棄牌詞條（勿與聯動小紅帽混淆）', teamRole: '三隊高火抗對策棄牌引雷隊長' },
  { id: 'res-huang', name: '晃', rarity: 'SR', position: '前排', level: 29, resonance: 0, awakening: 1, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '待核對單張技能費用', teamRole: '二隊前排備選坦' },
  { id: 'res-kaleya', name: '卡萊雅', rarity: 'SR', position: '後排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '點燃增傷／回費詞條', teamRole: '二隊《富氧大氣》點燃翻倍核心' },
  { id: 'res-von', name: '馮·里奈', rarity: 'SR', position: '前排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '坦度／防禦詞條', teamRole: '二隊無敵前排／三隊唯一前排兼黑卡產線' },
  { id: 'res-nami', name: '奈彌', rarity: 'SR', position: '中排', level: 1, resonance: 0, awakening: 2, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '斬裂破盾對策', teamRole: '特殊高頻斬裂破盾備援' },
  { id: 'res-il', name: '伊爾', rarity: 'SR', position: '中排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-cecil', name: '塞西爾', rarity: 'SR', position: '後排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '精神傷害對策', teamRole: '深度演算高免傷對策替補' },
  { id: 'res-ganya', name: '甘雅', rarity: 'SR', position: '中排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-desiree', name: '黛絲莉', rarity: 'SR', position: '中排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '三隊中排已飽和故未入隊', teamRole: '備選乘員' },
  { id: 'res-achiba', name: '阿知波', rarity: 'SR', position: '前排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  // R (13)
  { id: 'res-shizuru', name: '靜流', rarity: 'R', position: '中排', level: 1, resonance: 0, awakening: 3, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '關鍵低星機能卡！共振抽紅卡回費＋1覺隊長技回1費', teamRole: '一隊核心紅卡檢索與牌庫壓縮' },
  { id: 'res-arkana', name: '阿爾喀娜', rarity: 'R', position: '後排', level: 1, resonance: 0, awakening: 3, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '治療量詞條', teamRole: '一隊極限高壓治療備案' },
  { id: 'res-elliot', name: '艾略特', rarity: 'R', position: '後排', level: 1, resonance: 0, awakening: 2, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '治療與得意技回收', teamRole: '三隊後排治療與得意技回收' },
  { id: 'res-tara', name: '塔拉', rarity: 'R', position: '中排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '優先共振 1 讓《旋羽》優先撈紅卡', teamRole: '二隊 1 費抓 3 費紅卡＋棄牌回收' },
  { id: 'res-leihuo', name: '雷火', rarity: 'R', position: '前排', level: 1, resonance: 0, awakening: 3, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-rachel', name: '瑞秋', rarity: 'R', position: '後排', level: 1, resonance: 0, awakening: 3, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-fran', name: '弗蘭', rarity: 'R', position: '中排', level: 1, resonance: 0, awakening: 3, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-jerboa', name: '跳鼠', rarity: 'R', position: '中排', level: 1, resonance: 0, awakening: 3, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-karen', name: '卡蓮', rarity: 'R', position: '後排', level: 1, resonance: 0, awakening: 3, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-shanlan', name: '山嵐', rarity: 'R', position: '前排', level: 1, resonance: 0, awakening: 2, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-shizong', name: '獅鬃', rarity: 'R', position: '前排', level: 1, resonance: 0, awakening: 2, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-julian', name: '朱利安', rarity: 'R', position: '中排', level: 1, resonance: 0, awakening: 2, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
  { id: 'res-galor', name: '伽羅爾', rarity: 'R', position: '前排', level: 1, resonance: 0, awakening: 0, weapon: '未配置', armor: '未配置', accessory: '未配置', affixNote: '倉庫待命', teamRole: '備選乘員' },
];
