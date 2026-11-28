import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import { RESONANCE_SKILL_CODEX } from '../data/resonanceSkills';
import { STAR_SAVIOR_SKILL_CODEX } from '../data/starSaviorSkills';
import type {
  EpicSevenHero,
  GameId,
  ResonanceCrew,
  StarSaviorUnit,
} from '../security/schema';

export type BattleMode = 'pve' | 'pvp';

export interface TeamScenario {
  id: string;
  gameId: GameId;
  mode: BattleMode;
  title: string;
  subtitle: string;
  slotCount: number;
  slotLabels: string[];
  preferredNames: string[][]; // Priority-ordered candidate list per slot
  tacticalPlan: string[];
}

export interface EvaluatedTeamResult {
  synergyScore: number; // 0 - 100
  coverageAxes: { label: string; value: number; rawText: string }[];
  slotReasons: string[];
  warnings: string[];
  tips: string[];
}

export const TEAM_SCENARIOS: TeamScenario[] = [
  // --- Star Savior PvE ---
  {
    id: 'ss-pve-mogurus',
    gameId: 'star-savior',
    mode: 'pve',
    title: '星穹 S8 一隊｜莫古魯斯（無盾懲罰＋高韌性）',
    subtitle: '以你已持有角色優先排組「全程護盾＋碎裂破韌再動」斬殺陣',
    slotCount: 4,
    slotLabels: ['碎裂增傷發動機', '破韌連鎖固傷主 C', '先手守護護盾坦', '驅散控條／破防副手'],
    preferredNames: [
      ['吉萊', '賽拉', '兔女郎·夏爾'],
      ['偏愛的魔女·亞瑟菈', '阿莫拉', '陽光貓咪·微笑', '緹莉雅'],
      ['艾黛', '艾蜜莉', '永恆承諾·卡蜜'],
      ['瑟萊絲', '羅莎莉亞', '原版微笑', '星光華爾滋·亞瑟菈'],
    ],
    tacticalPlan: [
      '配速鐵律：先手護盾坦（艾黛）與碎裂拐（吉萊）務必快於 Boss 與主 C。',
      'Turn 1：艾黛開局守護盾接 S2/S3 覆蓋全程，吉萊開 S3 掛碎裂＋序曲，魔女開 S3 進碎裂，瑟萊絲留驅散清 Boss 增益。',
      'Turn 2：魔女開 S2（+5 破韌＋壓線 Nova Burst）觸發被動再動＋重設 S2，配合吉萊破韌自動追擊收割。',
    ],
  },
  {
    id: 'ss-pve-olympus',
    gameId: 'star-savior',
    mode: 'pve',
    title: '星穹 S8 二隊｜奧林匹斯（單體高防核爆）',
    subtitle: '以你已持有角色優先排組「M 教授協攻＋水爆彈 0 CD 追擊＋婚紗卡蜜分傷」',
    slotCount: 4,
    slotLabels: ['協攻發動機（全隊一速）', '單體核心主 C（最高攻）', '穿防再動副核', '單體分傷生存拐'],
    preferredNames: [
      ['M 教授', '賽拉', '貴族公主·芙蕾'],
      ['陽光貓咪·微笑', '阿莫拉', '偏愛的魔女·亞瑟菈', '緹莉雅'],
      ['阿莫拉', '兔女郎·夏爾', '原版微笑', '凌'],
      ['永恆承諾·卡蜜', '星光華爾滋·亞瑟菈', '艾蜜莉', '艾黛'],
    ],
    tacticalPlan: [
      '配速鐵律：M 教授全隊一速起手 S1「黑白論理」綁定全隊最高攻主 C；婚紗卡蜜「愛的誓約」亦自動鎖定最高攻隊友分傷 40%。',
      'Turn 1：M 教授 S1 拉主 C 夾擊 → 泳裝微笑靠 0 CD S2 追擊疊滿 3 層火花 → 阿莫拉 S3 進夜開之花＋再動 S2 雙動疊冷卻。',
      'Turn 2：滿火花泳裝微笑開 S3 轟出 325% 攻核爆，婚紗卡蜜 S3 幫月屬 M 教授充能 +3 冷卻。',
    ],
  },
  {
    id: 'ss-pve-aberration',
    gameId: 'star-savior',
    mode: 'pve',
    title: '星穹 S8 三隊｜怪離之表象（反暴擊破防陣）',
    subtitle: '以你已持有角色優先排組「後排露娜反擊破防＋緹莉雅高穿防＋華爾滋群解」',
    slotCount: 4,
    slotLabels: ['全隊加攻副核', '後排反擊破防副 C', '高穿防收割主 C', '群解協攻奶輔／前排坦'],
    preferredNames: [
      ['兔女郎·夏爾', '羅莎莉亞', '賽拉'],
      ['白珍珠·露娜', '羅莎莉亞', '萊希'],
      ['緹莉雅', '盛放祝福·艾芬黛爾', '羅莎莉亞', '阿莫拉'],
      ['星光華爾滋·亞瑟菈', '永恆承諾·卡蜜', '萊希', '艾蜜莉'],
    ],
    tacticalPlan: [
      '站位核心：白珍珠·露娜務必站後排且【禁止隨意開 S3 嘲諷】，讓前排吃暴擊觸發她 100% 2T 破防＋滿點火 +100% 傷反擊！',
      'Turn 1：兔女郎·夏爾 S2 全隊加攻再動 → 緹莉雅 S3（Nova Burst 獲額外回合）→ S1 直接引爆自動 S2 三連斬。',
      'Turn 2：星光華爾滋留 S3 至 Boss 首波爆發後反手群解 2 弱化＋拉條 15% 接力收尾。',
    ],
  },
  // --- Star Savior PvP ---
  {
    id: 'ss-pvp-cleave',
    gameId: 'star-savior',
    mode: 'pvp',
    title: '聖鎧策略戰｜先手搶速核爆進攻隊',
    subtitle: '與 PvE 嚴格分流：優先賽拉一速 +50% 上級加攻拉條＋高速群傷／孤立破陣',
    slotCount: 4,
    slotLabels: ['極速先手拉條拐', '驅散孤立控場手', '秩序／混沌群核主 C', '先手保命／收尾副核'],
    preferredNames: [
      ['賽拉', '星光華爾滋·亞瑟菈', '瑟萊絲'],
      ['瑟萊絲', '羅莎莉亞', '卡奈莉亞'],
      ['偏愛的魔女·亞瑟菈', '卡奈莉亞', '羅莎莉亞', '阿莫拉'],
      ['永恆承諾·卡蜜', '白珍珠·露娜', '緹莉雅', '希爾德'],
    ],
    tacticalPlan: [
      '進攻軸：賽拉穿極速套開局 S2（投入 Nova Burst 達 +50% 拉條＋50% 上級加攻）直接拉起高攻主 C。',
      '破先制防禦：遇敵方希爾德防守隊時，優先派瑟萊絲 S2 掛「孤立（先制防禦 -50%）」或緹莉雅專斬防禦職。',
      '收割補刀：若一波未清場，靠婚紗卡蜜分傷或白珍珠露娜防反收尾。',
    ],
  },
  {
    id: 'ss-pvp-defense',
    gameId: 'star-savior',
    mode: 'pvp',
    title: '聖鎧策略戰｜反核爆鐵桶防守陣',
    subtitle: '充分發揮你已持有的白珍珠·露娜＋婚紗卡蜜＋希爾德 PvP 防守統治力',
    slotCount: 4,
    slotLabels: ['反暴擊核心坦', '單保分傷人權奶', '先制防禦惡霸坦', '殘局反殺／群解核心'],
    preferredNames: [
      ['白珍珠·露娜', '艾黛', '艾蜜莉'],
      ['永恆承諾·卡蜜', '星光華爾滋·亞瑟菈'],
      ['希爾德', '艾蜜莉', '艾黛'],
      ['星光華爾滋·亞瑟菈', '偏愛的魔女·亞瑟菈', '卡奈莉亞', '緹莉雅'],
    ],
    tacticalPlan: [
      '防核爆雙重鎖：白珍珠·露娜開局全隊 50% 爆傷抗性＋希爾德 50% 先制防禦，直接廢掉對手單體暴擊核爆。',
      '反擊聯動：對手群攻暴擊打到隊友時，觸發露娜 S2 反擊破防嘲諷，同時婚紗卡蜜替最高攻分傷 40% 並雙拉條抬血。',
      '殘局翻盤：星光華爾滋 100% 協攻回血＋S3 雙驅散拉條，拖入長線幾乎立於不敗。',
    ],
  },

  // --- Resonance Solstice PvE ---
  {
    id: 'res-pve-redhood',
    gameId: 'resonance',
    mode: 'pve',
    title: '高難一隊｜小紅帽 32,000% 暗傷核爆隊',
    subtitle: '以你已持有乘員動態編排「小紅帽＋真咲＋那由他＋靜流＋過牌／回費」',
    slotCount: 5,
    slotLabels: ['隊長主核（前排代坦）', '爆發輔 C（皇帝／教皇）', 'T0 過牌引擎', '抓紅卡＋回費機能', '回費減費核心／高壓奶'],
    preferredNames: [
      ['森林之外·小紅帽', '卡塔斯', '菲妮婭'],
      ['真咲', '卡萊雅', '塔拉'],
      ['那由他', '靜流', '星花'],
      ['靜流', '瑞秋', '獅鬃', '阿爾喀娜'],
      ['星花', '阿爾喀娜', '馮·里奈', '瑞秋', '塔拉'],
    ],
    tacticalPlan: [
      '第一層設置：開「隊長技無視權重立即施放」、關「得意技優先」防 5 費大招與 3 費《夥伴》卡死手牌！',
      '出牌循環：0 費過牌／產費卡（那由他衍生、靜流、星花《歌唱》）永遠排在 3 費《夥伴》之前，每出 5 張牌直接歸零小紅帽 30 秒大招冷卻。',
      '操作底線：務必保住召喚物「波羅」存活；高壓關卡若未帶星花，可將第 5 格切換為「阿爾喀娜」抬血保波羅。',
    ],
  },
  {
    id: 'res-pve-burn',
    gameId: 'resonance',
    mode: 'pve',
    title: '高難二隊｜卡塔斯點燃火傷爆發隊',
    subtitle: '以你已持有乘員動態編排「卡塔斯＋卡萊雅火傷翻倍＋塔拉檢索＋無敵前排」',
    slotCount: 5,
    slotLabels: ['火傷隊長主 C', '點燃翻倍增傷核', '抓 3 費紅卡引擎', '無敵前排承傷坦', '回費／打斷／治療位'],
    preferredNames: [
      ['卡塔斯', '森林之外·小紅帽'],
      ['卡萊雅', '真咲', '夏洛蒂'],
      ['塔拉', '靜流', '那由他'],
      ['馮·里奈', '晃', '苔妮'],
      ['獅鬃', '瑞秋', '阿爾喀娜', '艾略特', '星花'],
    ],
    tacticalPlan: [
      '爆發軸：卡萊雅開《富氧大氣》讓 15~18 秒內全火傷翻倍 → 塔拉 1 費精準檢索卡塔斯 3 費紅卡 → 卡塔斯開 0 費《能量泡泡糖》回 5 費無縫砸出 20,000% 大招。',
      '前排保護：馮·里奈全隊 3 秒無敵硬吃 Boss 全屏爆發，黑卡交由棄牌邏輯或高權重過牌清理。',
    ],
  },
  {
    id: 'res-pve-lightning',
    gameId: 'resonance',
    mode: 'pve',
    title: '高難三隊｜高火抗引雷棄牌隊',
    subtitle: '面對高火抗首領時自動切換「菲妮婭＋葉珏＋黛絲莉＋艾略特＋無敵坦」',
    slotCount: 5,
    slotLabels: ['棄牌引雷隊長', '引雷雙倍環境核', '高頻彈射引雷副 C', '回收得意技治療位', '唯一前排坦／對策位'],
    preferredNames: [
      ['菲妮婭', '妮蔻拉', '卡洛琳'],
      ['葉珏', '卡洛琳', '妮蔻拉'],
      ['黛絲莉', '奈彌', '塞西爾'],
      ['艾略特', '阿爾喀娜', '蘇恩'],
      ['馮·里奈', '獅鬃', '跳鼠', '晃'],
    ],
    tacticalPlan: [
      '引雷循環：葉珏鋪開引雷雙倍場地 → 菲妮婭《錦囊》0 費回費兼棄牌抽 2 → 黛絲莉 1 費彈射瘋狂觸發落雷。',
      '特殊對策：若進「深度演算高免傷關卡」，直接將第 3 格換成「塞西爾（精神傷）」或「奈彌（高頻斬裂破盾）」！',
    ],
  },
  // --- Resonance Speedrun / Deep Calc (PvP Tab) ---
  {
    id: 'res-pvp-deepcalc',
    gameId: 'resonance',
    mode: 'pvp',
    title: '深度演算／高難競速｜破免傷與極速週轉隊',
    subtitle: '台服無即時 PvP 競技場：專針對深度演算高免傷與限時競速壓秒編排',
    slotCount: 5,
    slotLabels: ['破免傷／真傷核心', '極限過牌加速核', '0 費產費／打斷引擎', '爆發增傷拐', '緊急保命／破盾備援'],
    preferredNames: [
      ['森林之外·小紅帽', '塞西爾', '卡塔斯'],
      ['那由他', '星花', '靜流'],
      ['瑞秋', '獅鬃', '跳鼠'],
      ['真咲', '卡萊雅', '葉珏'],
      ['奈彌', '馮·里奈', '阿爾喀娜'],
    ],
    tacticalPlan: [
      '高物理／元素免傷關卡：優先啟用「小紅帽（無視防禦暗傷）」或「塞西爾（精神傷害）」穿透防壁。',
      '極限壓秒技巧：塞入最多 0 費牌（那由他衍生、瑞秋能量豆、獅鬃《家虎》、跳鼠逆風）把 10 秒出牌頻率拉到 8 張以上。',
    ],
  },

  // --- Epic Seven PvE ---
  {
    id: 'e7-pve-wyvern',
    gameId: 'epic-seven',
    mode: 'pve',
    title: '討伐地獄／飛龍速刷隊（純寒氣／高穩定）',
    subtitle: '依你英雄池自動編排「布里克／武蔚＋賽珂蘭特」穩定 2+ 弱化破防龍隊',
    slotCount: 4,
    slotLabels: ['前排破防主坦', '飛龍斬殺主 C（白日夢小丑）', '全隊拉條副破防（需純水）', '輔助破防／增傷補位'],
    preferredNames: [
      ['布里克', '冒險家拉斯', '克勞烏', '安潔莉卡'],
      ['賽珂蘭特', '斐妮', '卡琳', '蘭蒂'],
      ['武蔚', '海邊的維爾蘿娜', '弗里奧斯', '露露卡'],
      ['塔瑪林爾', '伊賽麗亞', '卡琳', '海邊的維爾蘿娜', '布里克'],
    ],
    tacticalPlan: [
      '面板硬檢定：討伐破防手命中 ≥ 65%（飛龍抗性 80% 減去 65% 剛好觸及 15% 絕對抵抗底線），輸出手配「白日夢小丑＋暴率 85%（屬性克制補 15%）」。',
      '武蔚鐵律：若編入 3★ 神卡「武蔚」，隊伍 4 人必須全為寒氣（水）屬性才會觸發 S2 全隊 +10% 拉條！',
      '進王軸：先手破防（布里克 S3 內建 +50% 命中或武蔚 S3）→ 賽珂蘭特 S2→S3 疊 3+ 弱化貫穿 60%+ 防禦一刀秒王。',
    ],
  },
  {
    id: 'e7-pve-rift',
    gameId: 'epic-seven',
    mode: 'pve',
    title: '龜裂／遠征／深淵攻堅隊',
    subtitle: '依你英雄池組建「塔瑪林爾偶像拉條＋破防夾攻＋斐妮／暗法長線收割」',
    slotCount: 4,
    slotLabels: ['前排夾攻免疫坦', '偶像拉條全能治療', '長線輸出主 C', '破防／重設冷卻副輔'],
    preferredNames: [
      ['布里克', '冒險家拉斯', '天穹伊莉娜芙', '龍王的新娘賽娜'],
      ['塔瑪林爾', '協調者卡威利', '斐妮'],
      ['斐妮', '幻影的泰妮布里雅', '賽珂蘭特', '海軍上校蘭蒂'],
      ['伊賽麗亞', '布里克', '執行官維德瑞', '武蔚'],
    ],
    tacticalPlan: [
      '木飛偶像經典連招：伊賽麗亞配速快於塔瑪林爾（速差 ≥ 15 防亂速），Turn 1 伊賽麗亞 S2 重設塔瑪林爾冷卻 → 塔瑪林爾立刻變身開 S3→S2 全隊 +50% 拉條加攻！',
      '斐妮龜裂門檻：被動自帶 +30% 暴率，面板只需 70% 暴率＋171~173 速＋20k HP，長線靠自傷口疊滿雙攻速直接單刷／雙帶通關。',
    ],
  },
  // --- Epic Seven PvP ---
  {
    id: 'e7-pvp-standard',
    gameId: 'epic-seven',
    mode: 'pvp',
    title: 'RTA 世界競技場／團戰｜標準陣地反打隊',
    subtitle: '依你已持有英雄靈活組建「解控免疫＋減傷騎士＋反擊／防穿防核」',
    slotCount: 4,
    slotLabels: ['全場控場／限速／一速', '減傷／反穿防前排騎士', '群解淨化支援位', '殘局反打／收割主 C'],
    preferredNames: [
      ['赫爾賽蒂', '新月露娜', '奇歐', '海幽靈波利蒂絲', '支配者莉莉亞斯'],
      ['天穹伊莉娜芙', '龍王的新娘賽娜', '貝利安', '冒險家拉斯'],
      ['協調者卡威利', '死亡探究者雷伊', '塔瑪林爾'],
      ['深淵的優芬妮', '海軍上校蘭蒂', '幻影的泰妮布里雅', '灰光森林的伊賽麗亞', '執行官維德瑞'],
    ],
    tacticalPlan: [
      'BP 應對原則：遇敵方高穿防核爆（如激流／貫穿斬殺），優先鎖「天穹伊莉娜芙（全隊穿防傷害減半）」或「龍王的新娘賽娜（後排低血自動淨化厚盾）」！',
      '反制赫爾賽蒂：敵方搶赫爾賽蒂鎖速時，立刻換入「奇歐（開局必搶一速）」或「反擊慢速肉核（深淵優芬妮／海蘭蒂）」。',
      '靈魂壓制：面對雙古書燒魂核爆隊，直接把第 2 格切為「貝利安（全場禁魂）」徹底封鎖對手連招。',
    ],
  },
  {
    id: 'e7-pvp-cleave',
    gameId: 'epic-seven',
    mode: 'pvp',
    title: '競技場／RTA｜高速先手核爆隊（Cleave）',
    subtitle: '以你已持有高速先手＋破防驅散＋收尾爆發角組建一波流（附亂速檢核）',
    slotCount: 4,
    slotLabels: ['300+ 搶一速啟動器', '二速全驅散／破防／封印', '核心全體爆發主 C', '古書／禁復活／追擊補刀'],
    preferredNames: [
      ['奇歐', '海幽靈波利蒂絲', '支配者莉莉亞斯', '新月露娜'],
      ['新月露娜', '灰光森林的伊賽麗亞', '波利蒂絲', '赫爾賽蒂'],
      ['執行官維德瑞', '幻影的泰妮布里雅', '賽珂蘭特', '海軍上校蘭蒂'],
      ['灰光森林的伊賽麗亞', '波利蒂絲', '赫爾賽蒂', '深淵的優芬妮'],
    ],
    tacticalPlan: [
      '亂速安全門檻：二速與一速之間若有拉條銜接，務必到「實戰排軸器」檢核 ±5% 亂速條確保不會被敵方二速插隊！',
      '反復活＆反閃避：遇敵方暗帝／光瑞兒／閃避流，務必編入「灰光森林的伊賽麗亞（全場禁止復活＋+65% 命中）」配古書燒魂無視抗性全破防。',
    ],
  },
];

export function buildRecommendedTeam(
  scenario: TeamScenario,
  ownedNames: string[]
): string[] {
  const ownedSet = new Set(ownedNames.map((n) => n.replace('（範本）', '').trim()));
  const used = new Set<string>();
  const picked: string[] = [];

  for (let i = 0; i < scenario.slotCount; i += 1) {
    const candidates = scenario.preferredNames[i] ?? [];
    let chosen: string | null = null;

    // 1. Prefer highest-priority owned candidate not yet used
    for (const cand of candidates) {
      if (ownedSet.has(cand) && !used.has(cand)) {
        chosen = cand;
        break;
      }
    }
    // 2. Fallback to any other owned character not yet used
    if (!chosen) {
      for (const owned of ownedSet) {
        if (!used.has(owned)) {
          chosen = owned;
          break;
        }
      }
    }
    // 3. Final fallback to top ideal candidate (marked unowned in UI)
    if (!chosen) {
      chosen = candidates.find((c) => !used.has(c)) ?? candidates[0] ?? '待選擇';
    }
    used.add(chosen);
    picked.push(chosen);
  }
  return picked;
}

export function evaluateDynamicTeam(
  gameId: GameId,
  mode: BattleMode,
  selectedNames: string[],
  ownedSet: Set<string>,
  ssRoster?: StarSaviorUnit[],
  resRoster?: ResonanceCrew[],
  e7Heroes?: EpicSevenHero[]
): EvaluatedTeamResult {
  const warnings: string[] = [];
  const tips: string[] = [];
  const slotReasons: string[] = [];

  const uniqueNames = new Set(selectedNames.filter(Boolean));
  if (uniqueNames.size < selectedNames.length) {
    warnings.push('隊伍中存在重複角色，實戰無法同時上場，請將重複欄位更換為其他角色。');
  }

  const unownedSelected = selectedNames.filter((n) => !ownedSet.has(n));
  if (unownedSelected.length > 0) {
    tips.push(`目前試排包含未持有角色（${unownedSelected.join('、')}），可作為後續抽卡／自選目標評估。`);
  }

  if (gameId === 'star-savior') {
    let dps = 25;
    let breakPower = 20;
    let sustain = 15;
    let utility = 20;
    let pvpCtrl = 20;
    const names = new Set(selectedNames);

    for (const name of selectedNames) {
      const codex = STAR_SAVIOR_SKILL_CODEX.find((u) => u.name === name);
      const owned = ssRoster?.find((u) => u.name === name);
      if (!codex) {
        slotReasons.push('自訂／待補齊角色');
        continue;
      }
      const tier = mode === 'pve' ? codex.tierPvE : codex.tierPvP;
      const tierBoost = tier === 'SSS' ? 28 : tier === 'SS' ? 20 : tier === 'S' ? 13 : 6;
      const text = `${codex.role} ${codex.passive.detail} ${codex.s2.detail} ${codex.s3.detail} ${codex.pveMechanics}`;

      if (/突擊|刺客|遊俠|法師/.test(codex.role)) dps += tierBoost;
      if (/破韌|碎裂|協攻|夾擊|追擊/.test(text)) breakPower += tierBoost;
      if (/支援|防禦|護盾|回血|分傷|治療/.test(text)) sustain += tierBoost + 8;
      if (/加攻|破防|拉條|穿防|驅散/.test(text)) utility += tierBoost;
      if (/孤立|先制防禦|反擊|減速|暈眩|嘲諷|額外回合/.test(text) || codex.tierPvP === 'SSS') {
        pvpCtrl += tierBoost;
      }

      const starTag = owned ? `（已持有 ${owned.stars}★）` : '（未持有試排）';
      slotReasons.push(
        `${codex.element}·${codex.role.split('（')[0]}｜${mode.toUpperCase()} ${tier}${starTag}：${(mode === 'pve' ? codex.pveMechanics : codex.pvpMechanics).slice(0, 62)}`
      );
    }

    // Specific Star Savior anti-trap rules
    if (names.has('艾蜜莉') && names.has('萊希')) {
      warnings.push('反協同警示：艾蜜莉與萊希同隊時，艾蜜莉會搶走受擊導致萊希無法觸發受擊吸血與自拉條！建議換成婚紗卡蜜或星光華爾滋。');
    }
    if (names.has('希爾德') && mode === 'pve') {
      warnings.push('PvE 避坑警示：希爾德 S2 僅自身免疫且 PvE DPT 僅 0.17×，推關／星穹建議改換艾黛、艾蜜莉或永恆承諾·卡蜜。');
    }
    if (names.has('偏愛的魔女·亞瑟菈') && !names.has('吉萊') && mode === 'pve') {
      tips.push('協同建議：偏愛的魔女搭配「吉萊」可額外吃滿 +30% 破韌增傷與破韌自動追擊，若已持有吉萊強烈建議同隊。');
    }
    if (names.has('白珍珠·露娜') && mode === 'pve') {
      tips.push('操作鐵律：白珍珠·露娜在 PvE 務必放後排並關閉／避免亂開 S3 嘲諷，讓前排挨暴擊觸發她 100% 破防反擊。');
    }
    if (sustain < 40) {
      warnings.push('隊伍缺少護盾或治療生存位，高難越戰容易減員，建議編入永恆承諾·卡蜜、艾黛或星光華爾滋·亞瑟菈。');
    }

    const axes = [
      { label: '核心輸出', value: Math.min(100, dps), rawText: `${Math.min(100, dps)}` },
      { label: '破韌協攻', value: Math.min(100, breakPower), rawText: `${Math.min(100, breakPower)}` },
      { label: '生存護盾', value: Math.min(100, sustain), rawText: `${Math.min(100, sustain)}` },
      { label: '增傷破防', value: Math.min(100, utility), rawText: `${Math.min(100, utility)}` },
      { label: '控條反制', value: Math.min(100, pvpCtrl), rawText: `${Math.min(100, pvpCtrl)}` },
    ];
    const score = Math.round(axes.reduce((a, b) => a + b.value, 0) / axes.length - warnings.length * 8);
    return { synergyScore: Math.max(25, Math.min(100, score)), coverageAxes: axes, slotReasons, warnings, tips };
  }

  if (gameId === 'resonance') {
    let burst = 20;
    let costGen = 15;
    let draw = 15;
    let sustain = 15;
    let elemSynergy = 25;
    const names = new Set(selectedNames);
    let frontCount = 0;

    for (const name of selectedNames) {
      const codex = RESONANCE_SKILL_CODEX.find((c) => c.name === name);
      const owned = resRoster?.find((c) => c.name === name);
      if (!codex) {
        slotReasons.push('自訂／待補齊乘員');
        continue;
      }
      if (codex.position === '前排') frontCount += 1;
      const blob = `${codex.tags.join(' ')} ${codex.cards.map((k) => k.effect).join(' ')} ${codex.keyResonance}`;
      if (/暗傷|爆發|紅卡|點燃|引雷|斬裂|32,000%|20,000%/.test(blob)) burst += 22;
      if (/回費|產費|減費|-1 費|能量/.test(blob)) costGen += 24;
      if (/抽牌|過牌|檢索|抓紅卡|衍生/.test(blob)) draw += 22;
      if (/無敵|治療|護盾|代坦|波羅|回血/.test(blob)) sustain += 24;
      if (codex.rarity === 'SSR') elemSynergy += 14;
      else elemSynergy += 9;

      const ownMeta = owned ? `（已持有 Lv.${owned.level} 共${owned.resonance}/覺${owned.awakening}）` : '（未持有試排）';
      slotReasons.push(
        `${codex.rarity}·${codex.position}${ownMeta}｜${codex.tags.slice(0, 3).join('／')}｜${codex.autoBattleRule.slice(0, 52)}`
      );
    }

    if (frontCount === 0) {
      warnings.push('隊伍缺少「前排」乘員，後排核心容易直接吃滿首領普攻暴斃！建議至少放 1 名（小紅帽／卡塔斯／馮·里奈／星花）。');
    }
    if (costGen < 40) {
      warnings.push('產費／減費引擎偏弱，高費大招（如 5 費紅之慘劇）極易卡費，建議補入星花、靜流、瑞秋或獅鬃。');
    }
    if (names.has('森林之外·小紅帽') && !names.has('星花') && !names.has('靜流') && !names.has('瑞秋')) {
      warnings.push('小紅帽結構底線提醒：缺少減費或產費手會拖慢大招週轉，強烈建議搭配星花（S1 自選首選）或靜流！');
    }
    if (names.has('卡塔斯') && names.has('卡萊雅')) {
      tips.push('火隊黃金連動已觸發：卡萊雅《富氧大氣》可使卡塔斯爆發期火傷直接翻倍！');
    }

    const axes = [
      { label: '核心爆發', value: Math.min(100, burst), rawText: `${Math.min(100, burst)}` },
      { label: '費用循環', value: Math.min(100, costGen), rawText: `${Math.min(100, costGen)}` },
      { label: '過牌檢索', value: Math.min(100, draw), rawText: `${Math.min(100, draw)}` },
      { label: '前排生存', value: Math.min(100, sustain), rawText: `${Math.min(100, sustain)}` },
      { label: '體系契合', value: Math.min(100, elemSynergy), rawText: `${Math.min(100, elemSynergy)}` },
    ];
    const score = Math.round(axes.reduce((a, b) => a + b.value, 0) / axes.length - warnings.length * 9);
    return { synergyScore: Math.max(25, Math.min(100, score)), coverageAxes: axes, slotReasons, warnings, tips };
  }

  // --- Epic Seven ---
  let dmg = 20;
  let speedCtrl = 20;
  let defBreak = 15;
  let mitigation = 15;
  let cleanse = 15;
  const names = new Set(selectedNames);
  const selectedElements: string[] = [];

  for (const name of selectedNames) {
    const codex = EPIC_SEVEN_SKILL_CODEX.find((h) => h.name === name);
    const owned = e7Heroes?.find((h) => h.name.replace('（範本）', '') === name);
    if (!codex) {
      slotReasons.push('自訂英雄');
      continue;
    }
    selectedElements.push(codex.element);
    const blob = `${codex.heroClass} ${codex.s1.detail} ${codex.s2.detail} ${codex.s3.detail} ${codex.pveMechanics} ${codex.pvpMechanics}`;
    const tier = mode === 'pve' ? codex.pveTier : codex.pvpTier;
    const boost = tier === 'SS' ? 28 : tier === 'S' ? 22 : tier === 'A' ? 15 : 10;

    if (/穿防|貫穿|暴傷|爆發|核爆|小丑|傷口/.test(blob)) dmg += boost;
    if (/拉條|退條|鎖速|限速|搶一速|速度/.test(blob)) speedCtrl += boost;
    if (/破防|防禦力下降|驅散|封印|弱化/.test(blob)) defBreak += boost + 6;
    if (/騎士|護盾|減傷|分傷|穿防.*減半|抗暴|禁魂/.test(blob)) mitigation += boost + 6;
    if (/淨化|治療|免疫|精靈師|解除.*弱化/.test(blob)) cleanse += boost + 6;

    const ownMeta = owned ? `（已納編｜速 ${owned.spd}｜刻印 ${owned.imprint}）` : '（未納編試排）';
    slotReasons.push(
      `${codex.element}·${codex.heroClass}｜${mode.toUpperCase()} ${tier}${ownMeta}：${(mode === 'pve' ? codex.pveMechanics : codex.pvpMechanics).slice(0, 62)}`
    );
  }

  if (names.has('武蔚') && selectedElements.some((el) => el !== '寒氣')) {
    warnings.push('武蔚機制警示：目前隊伍混入了非寒氣（水）屬性英雄，將無法觸發武蔚 S2 全隊 +10% 拉條！');
  }
  if (names.has('灰光森林的伊賽麗亞') && (names.has('執行官維德瑞') || names.has('斐妮'))) {
    warnings.push('反協同警示：灰光森林的伊賽麗亞被動「全場禁止復活」對我方也生效，會直接廢掉暗帝／斐妮的復活免死！');
  }
  if (names.has('赫爾賽蒂') && mode === 'pve') {
    warnings.push('PvE 避坑警示：赫爾賽蒂 S2 鎖速被動「僅在 PvP 生效」，PvE 副本建議換成布里克、斐妮或塔瑪林爾。');
  }
  if (names.has('塔瑪林爾') && names.has('伊賽麗亞')) {
    tips.push('木飛偶像經典軸已就緒：確保伊賽麗亞速度大於塔瑪林爾 ≥ 15 速即可 Turn 1 直接變身拉條！');
  }

  const axes = [
    { label: '斬殺輸出', value: Math.min(100, dmg), rawText: `${Math.min(100, dmg)}` },
    { label: '速攻控場', value: Math.min(100, speedCtrl), rawText: `${Math.min(100, speedCtrl)}` },
    { label: '破防驅散', value: Math.min(100, defBreak), rawText: `${Math.min(100, defBreak)}` },
    { label: '減傷抗壓', value: Math.min(100, mitigation), rawText: `${Math.min(100, mitigation)}` },
    { label: '淨化續航', value: Math.min(100, cleanse), rawText: `${Math.min(100, cleanse)}` },
  ];
  const score = Math.round(axes.reduce((a, b) => a + b.value, 0) / axes.length - warnings.length * 8);
  return { synergyScore: Math.max(25, Math.min(100, score)), coverageAxes: axes, slotReasons, warnings, tips };
}
