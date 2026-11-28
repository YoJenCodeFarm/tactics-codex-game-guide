import {
  formatImprintBonus,
  getHeroImprintEntry,
  IMPRINT_GRADES,
  type ImprintGrade,
} from '../data/epicSevenImprints';
import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import { RESONANCE_SKILL_CODEX } from '../data/resonanceSkills';
import { STAR_SAVIOR_SKILL_CODEX } from '../data/starSaviorSkills';
import { sanitizeText } from '../security/sanitize';
import type { AccountState, GameId } from '../security/schema';
import { calculateE7EffEr, calculateE7SpeedRng } from './epicSevenMath';
import {
  buildRecommendedTeam,
  evaluateDynamicTeam,
  TEAM_SCENARIOS,
} from './teamRecommender';

export type AdvisorScope = 'auto' | GameId;

export interface AdvisorAnswer {
  title: string;
  gameLabel: string;
  answer: string;
  tags: string[];
  followUps: string[];
}

function normalizeName(name: string): string {
  return name.replace('（範本）', '').replace(/\s*\([A-Za-z0-9\s.'-]+\)\s*$/, '').trim();
}

function detectScope(q: string, scope: AdvisorScope): GameId | 'all' {
  if (scope !== 'auto') return scope;
  const low = q.toLowerCase();
  if (
    /星之拯救|星救|星穹|聖鎧|阿莫拉|微笑|羅莎莉亞|萊希|艾蜜莉|卡蜜|華爾滋|希爾德|克蕾雅|nova/.test(
      low
    )
  ) {
    return 'star-savior';
  }
  if (
    /雷索|小紅帽|星花|真咲|卡塔斯|波羅|靜流|蕾克|列車|自動戰鬥|三層|深度演算|斬裂|共振|s1協議/.test(
      low
    )
  ) {
    return 'resonance';
  }
  if (
    /第七史詩|七史|e7|rta|亂速|速攻|刻印|陣型|飛龍|討伐|龜裂|異界|赫爾賽蒂|harsetti|賽珂蘭特|武蔚|灰光|拉茲|海蘭蒂|貫穿套|破滅套|裝備評分|fribbels/.test(
      low
    )
  ) {
    return 'epic-seven';
  }
  return 'all';
}

function buildImprintLines(enName: string, currentGrade?: string): string {
  const imp = getHeroImprintEntry(enName);
  if (!imp) return '（此英雄尚無刻印集中數據）';
  const list = IMPRINT_GRADES.filter((g): g is Exclude<ImprintGrade, '無'> => g !== '無')
    .filter((g) => typeof imp.grades[g] === 'number')
    .map((g) => {
      const val = imp.grades[g] as number;
      const mark = currentGrade === g ? ' ★目前已達' : '';
      return `${g}: ${formatImprintBonus(imp.type, val)}${mark}`;
    });
  return `刻印集中（${imp.rarity}★ · ${imp.typeLabel}）：${list.join(' ｜ ')}`;
}

export function answerTacticsQuestion(
  rawQuestion: string,
  scope: AdvisorScope,
  account: AccountState
): AdvisorAnswer {
  const question = sanitizeText(rawQuestion, 300);
  if (!question) {
    return {
      title: '請輸入你想詢問的攻略問題',
      gameLabel: '系統提示',
      answer:
        '你可以直接輸入角色名、配隊情境、速度數字（例：「306 速打 290 速會亂速嗎」），或點選下方快捷提問晶片。',
      tags: ['離線戰術引擎'],
      followUps: ['用我現有的角色組一隊星穹 PvE', '306 速對 290 速會被亂速嗎', '赫爾賽蒂的 E~SSS 刻印是多少'],
    };
  }

  const detected = detectScope(question, scope);
  const low = question.toLowerCase();

  // 1. Speed RNG numeric query (Epic Seven)
  const spdNums = question.match(/\b([1-3]\d{2})\b/g);
  if (
    spdNums &&
    spdNums.length >= 2 &&
    (detected === 'epic-seven' || /速|超車|亂速|先手|vs|對/.test(low))
  ) {
    const a = Number(spdNums[0]);
    const b = Number(spdNums[1]);
    const fast = Math.max(a, b);
    const slow = Math.min(a, b);
    const res = calculateE7SpeedRng(fast, slow);
    return {
      title: `第七史詩 ±5% 亂速檢定：${fast} 速 vs ${slow} 速`,
      gameLabel: '第七史詩 · 數學公式',
      answer: [
        `• 檢定結論：${res.guaranteedOutspeed ? '✅ 100% 穩搶先手（不會被亂速超車）' : '⚠️ 存在亂速超車風險！'}`,
        `• 詳細判定：${res.verdict}`,
        `• 雙方等效速度區間：`,
        `  - 先手 ${fast} 速 → [${fast} ～ ${(fast / 0.95).toFixed(1)}]`,
        `  - 對手 ${slow} 速 → [${slow} ～ ${(slow / 0.95).toFixed(1)}]`,
        `• 絕對安全門檻：若對手為 ${slow} 速，你至少需要 ${res.safeMinFastSpeed} 速才能徹底消除 5% 開場亂速。`,
        `• 實戰提醒：若對面拿出赫爾賽蒂（Harsetti），全場速度會被壓制至其 90% 上限且依隨機亂速排序，需改用智武（先手必拉條）或抗暴反擊陣應對。`,
      ].join('\n'),
      tags: ['第七史詩', '±5%亂速公式', res.guaranteedOutspeed ? '安全先手' : '亂速警示'],
      followUps: ['赫爾賽蒂要怎麼反制？', '我的第七史詩英雄怎麼組 RTA 陣地隊？', '65 命中打 80 抗性會抵抗嗎？'],
    };
  }

  // 2. EFF vs ER numeric query
  const pctNums = question.match(/\b(\d{1,3})\b/g);
  if (pctNums && pctNums.length >= 2 && /命中|抗性|抵抗|eff|er/.test(low)) {
    const eff = Number(pctNums[0]);
    const er = Number(pctNums[1]);
    const res = calculateE7EffEr(eff, er, 100);
    return {
      title: `第七史詩 命中 vs 抗性檢定：${eff}% 命中 vs ${er}% 抗性`,
      gameLabel: '第七史詩 · 機率公式',
      answer: [
        `• 實際抵抗機率：${res.resistChancePct}%（${res.hitFloor ? '已觸及 15% 絕對抵抗底線' : '尚未觸底，補命中可持續壓低抵抗'}）`,
        `• 100% 觸發技能成功上 Debuff 機率：${res.landChancePct}%`,
        `• 核心公式：抵抗率 = max(15%, 目標抗性 - 攻擊方命中)`,
        `• 常見基準：飛龍討伐 80% 抗性只需 65% 命中；高難 PvE 常規 130% 命中封頂；PvP 破 200% 抗性奶媽通常需 180%+ 命中或使用「無視效果抗性」燃燒靈魂。`,
      ].join('\n'),
      tags: ['第七史詩', '命中抗性', '15%底線'],
      followUps: ['飛龍討伐用我現有角色怎麼組？', '306 速打 290 速會亂速嗎？'],
    };
  }

  // 3. Team recommendation from user's live owned roster
  const isTeamQuery = /組隊|配隊|陣容|推薦|怎麼打|怎麼組|隊伍|編隊|打誰|出戰|陣地|核爆|討伐|飛龍|龜裂|星穹|聖鎧|深度演算|自動戰鬥/.test(
    low
  );

  if (isTeamQuery) {
    const targetGame: GameId =
      detected !== 'all'
        ? detected
        : /rta|討伐|飛龍|龜裂|競技場|團戰/.test(low)
          ? 'epic-seven'
          : /小紅帽|星花|真咲|卡塔斯|深度演算|自動/.test(low)
            ? 'resonance'
            : 'star-savior';

    const wantPvp = /pvp|rta|競技場|聖鎧|團戰|gvg|防守|進攻|深度演算|競速/.test(low);
    const candidates = TEAM_SCENARIOS.filter(
      (s) => s.gameId === targetGame && (wantPvp ? s.mode === 'pvp' : s.mode === 'pve')
    );

    const matchedScenario =
      candidates.find((s) => {
        if (/飛龍|討伐/.test(low) && s.id.includes('wyvern')) return true;
        if (/異界|龜裂/.test(low) && s.id.includes('rift')) return true;
        if (/核爆|先手/.test(low) && (s.id.includes('cleave') || s.id.includes('speed'))) return true;
        if (/鎖速|赫爾賽蒂|反擊/.test(low) && s.id.includes('harsetti')) return true;
        if (/小紅帽/.test(low) && s.id.includes('redhood')) return true;
        if (/真咲/.test(low) && s.id.includes('masaki')) return true;
        if (/卡塔斯|冰/.test(low) && s.id.includes('katas')) return true;
        if (/破韌|虛空|光影/.test(low) && s.id.includes('cosmo-break')) return true;
        if (/高防|穿防|晶石/.test(low) && s.id.includes('cosmo-pen')) return true;
        if (/推關|越戰|高難/.test(low) && s.id.includes('story')) return true;
        return false;
      }) ??
      candidates[0] ??
      TEAM_SCENARIOS[0];

    const ownedNames =
      targetGame === 'star-savior'
        ? account.starSaviorRoster.map((u) => u.name)
        : targetGame === 'resonance'
          ? account.resonanceRoster.map((c) => c.name)
          : account.epicSevenHeroes.map((h) => normalizeName(h.name));

    const ownedSet = new Set(ownedNames);
    const chosenNames = buildRecommendedTeam(matchedScenario, ownedNames);
    const evalRes = evaluateDynamicTeam(
      targetGame,
      matchedScenario.mode,
      chosenNames,
      ownedSet,
      account.starSaviorRoster,
      account.resonanceRoster,
      account.epicSevenHeroes
    );

    const gameLabelMap: Record<GameId, string> = {
      'star-savior': '星之拯救者',
      resonance: '雷索納斯',
      'epic-seven': '第七史詩',
    };

    const slotLines = chosenNames.map((name, i) => {
      const slotLabel = matchedScenario.slotLabels[i] ?? `位置 ${i + 1}`;
      const isOwned = ownedSet.has(name);
      const reason = evalRes.slotReasons[i] ?? '';
      return `  ${i + 1}. 【${slotLabel}】${name}（${isOwned ? '已持有' : '未持有替代建議'}）— ${reason}`;
    });

    return {
      title: `${gameLabelMap[targetGame]} 動態配隊建議｜${matchedScenario.title}`,
      gameLabel: `${gameLabelMap[targetGame]} · ${matchedScenario.mode === 'pvp' ? 'PvP' : 'PvE'} 持有角運算`,
      answer: [
        `已即時掃描你帳號目前的 ${ownedNames.length} 名持有角色，為「${matchedScenario.title}」算出最優出戰編隊（綜合契合度 ${evalRes.synergyScore} 分）：`,
        '',
        '【推薦陣容與位置分工】',
        ...slotLines,
        '',
        '【核心執行軸線】',
        ...matchedScenario.tacticalPlan.map((x) => `• ${x}`),
        ...(evalRes.tips.length > 0
          ? ['', '【協同與優化提示】', ...evalRes.tips.map((t) => `• ${t}`)]
          : []),
        ...(evalRes.warnings.length > 0
          ? ['', '【實戰避坑與缺口提醒】', ...evalRes.warnings.map((w) => `⚠️ ${w}`)]
          : []),
        '',
        '👉 你可直接切換至對應遊戲的 PvE／PvP 分頁微調任一位置角色，並按「送入排軸器模擬」驗證實際出手順序！',
      ].join('\n'),
      tags: [gameLabelMap[targetGame], matchedScenario.mode.toUpperCase(), `契合度 ${evalRes.synergyScore}分`],
      followUps: [
        targetGame === 'epic-seven'
          ? '我的第七史詩 PvP 陣地隊怎麼組？'
          : targetGame === 'resonance'
            ? '沒有星花時小紅帽要怎麼解決缺費？'
            : '星之拯救者 PvP 聖鎧策略戰怎麼組隊？',
        '查詢赫爾賽蒂的 E~SSS 刻印與反制',
      ],
    };
  }

  // 4. Character lookup across all 556 codex entries
  const ssMatch =
    (detected === 'all' || detected === 'star-savior')
      ? STAR_SAVIOR_SKILL_CODEX.find(
          (u) =>
            low.includes(u.name.toLowerCase()) ||
            low.includes(normalizeName(u.name).toLowerCase())
        )
      : undefined;

  if (ssMatch) {
    const owned = account.starSaviorRoster.find(
      (u) => normalizeName(u.name) === normalizeName(ssMatch.name)
    );
    return {
      title: `星之拯救者角色檔案｜${ssMatch.name}`,
      gameLabel: '星之拯救者 · 技能圖鑑',
      answer: [
        `• 持有狀態：${owned ? `✅ 已持有（${owned.stars}★｜裝備：${owned.gearSet}｜星辰檔案：${owned.starArchive}）` : '⬜ 尚未持有（已收錄完整機制與評估）'}`,
        `• 基本定位：${ssMatch.element}屬性 · ${ssMatch.role} ｜ PvE ${ssMatch.tierPvE} / PvP ${ssMatch.tierPvP}`,
        `• 核心被動（${ssMatch.passive.name}）：${ssMatch.passive.detail}`,
        `• S3 終結技（${ssMatch.s3.name}）：${ssMatch.s3.detail}`,
        `• Nova Burst 決策：${ssMatch.novaBurst}`,
        `• 阿爾卡納／裝備建議：${ssMatch.arcanaOrGear}`,
        `• PvE 價值：${ssMatch.pveMechanics}`,
        `• PvP 定位（分流）：${ssMatch.pvpMechanics}`,
        ...(ssMatch.trapWarning ? [`• ⚠️ 防坑警示：${ssMatch.trapWarning}`] : []),
      ].join('\n'),
      tags: ['星之拯救者', ssMatch.element, ssMatch.role, `PvE ${ssMatch.tierPvE}`],
      followUps: ['用我現有的星救角色組一隊星穹 PvE', '用我現有的星救角色組一隊聖鎧 PvP'],
    };
  }

  const resMatch =
    (detected === 'all' || detected === 'resonance')
      ? RESONANCE_SKILL_CODEX.find(
          (c) =>
            low.includes(c.name.toLowerCase()) ||
            low.includes(normalizeName(c.name).toLowerCase())
        )
      : undefined;

  if (resMatch) {
    const owned = account.resonanceRoster.find(
      (c) => normalizeName(c.name) === normalizeName(resMatch.name)
    );
    const cardSummary = resMatch.cards
      .map((k) => `  - ${k.slot}《${k.name}》（${k.color} · ${k.cost}）：${k.effect}`)
      .join('\n');
    return {
      title: `雷索納斯乘員檔案｜${resMatch.name}`,
      gameLabel: '雷索納斯 · 乘員圖鑑',
      answer: [
        `• 持有狀態：${owned ? `✅ 已持有（Lv.${owned.level} · 共振 ${owned.resonance} · ${owned.awakening} 覺｜武：${owned.weapon}）` : '⬜ 尚未持有'}`,
        `• 稀有度與站位：${resMatch.rarity} · ${resMatch.position} ｜ 標籤：${resMatch.tags.join('、')}`,
        `• 隊長技觸發：${resMatch.captainTrigger}`,
        `• 技能卡牌明細：\n${cardSummary}`,
        `• 關鍵共振／覺醒：${resMatch.keyResonance} ／ ${resMatch.keyAwakening}`,
        `• 自動戰鬥三層規則：${resMatch.autoBattleRule}`,
        ...(resMatch.trapWarning ? [`• ⚠️ 版本勘誤：${resMatch.trapWarning}`] : []),
      ].join('\n'),
      tags: ['雷索納斯', resMatch.rarity, resMatch.position],
      followUps: ['用我現有乘員組小紅帽紅卡隊', '雷索納斯沒有星花怎麼緩解卡費？'],
    };
  }

  const e7Match =
    (detected === 'all' || detected === 'epic-seven')
      ? EPIC_SEVEN_SKILL_CODEX.find(
          (h) =>
            low.includes(h.name.toLowerCase()) ||
            (h.enName.length >= 3 && low.includes(h.enName.toLowerCase()))
        )
      : undefined;

  if (e7Match) {
    const owned = account.epicSevenHeroes.find(
      (h) => normalizeName(h.name) === normalizeName(e7Match.name)
    );
    const impLine = buildImprintLines(e7Match.enName, owned?.imprint);
    return {
      title: `第七史詩英雄檔案｜${e7Match.name} (${e7Match.enName})`,
      gameLabel: '第七史詩 · 英雄與 E~SSS 刻印圖鑑',
      answer: [
        `• 持有狀態：${owned ? `✅ 已持有（刻印 ${owned.imprint}｜${owned.sets}｜速 ${owned.spd} / 攻 ${owned.atk} / 血 ${owned.hp} / 爆傷 ${owned.critDmg}%）` : '⬜ 尚未持有（已收錄完整技能、刻印與反制）'}`,
        `• 基本屬性：${e7Match.element} · ${e7Match.heroClass} ｜ PvE ${e7Match.pveTier} / PvP ${e7Match.pvpTier}`,
        `• ${impLine}`,
        `• S2：${e7Match.s2.name} — ${e7Match.s2.detail}`,
        `• S3：${e7Match.s3.name} — ${e7Match.s3.detail}`,
        `• 2026 Fribbels 主流配裝：${e7Match.fribbels2026Build}`,
        `• 專武／神器推薦：${e7Match.eeOrArtifact}`,
        `• PvE 定位：${e7Match.pveMechanics}`,
        `• PvP 定位：${e7Match.pvpMechanics}`,
        `• 反制與避坑要點：${e7Match.counterTip}`,
      ].join('\n'),
      tags: ['第七史詩', e7Match.element, e7Match.heroClass, 'E~SSS刻印'],
      followUps: ['用我現有的七史英雄組 RTA 陣地隊', '306 速打 290 速會被亂速嗎？'],
    };
  }

  // 5. General mechanics & meta FAQ fallback
  if (/刻印|陣型|sss|imprint/.test(low)) {
    return {
      title: '第七史詩 E ～ SSS 記憶刻印說明與速查',
      gameLabel: '第七史詩 · 刻印系統',
      answer: [
        '本程式已透過官方 Fribbels 資料庫完整收錄 393 位英雄的真實 E ～ SSS 記憶刻印集中數據：',
        '• 5★ 英雄起跳為 B 階（B / A / S / SS / SSS，共 5 階），例如攻擊%/生命% 通常最高 +18%～+27%、暴率最高 +16.8%～+18%。',
        '• 4★ 英雄起跳為 C 階（C / B / A / S / SS / SSS，共 6 階）。',
        '• 3★ 英雄起跳為 D 階（D / C / B / A / S / SS / SSS，共 7 階）。',
        '• 你可以直接在這裡問「赫爾賽蒂的刻印」、「武蔚的刻印」或到【裝備庫與配裝器】即時切換 B～SSS 預覽對最終面板的加成！',
      ].join('\n'),
      tags: ['第七史詩', 'E~SSS刻印', '393位全覆蓋'],
      followUps: ['查詢赫爾賽蒂的 E~SSS 刻印與反制', '查詢賽珂蘭特的配裝與刻印'],
    };
  }

  if (/缺費|卡費|星花/.test(low)) {
    return {
      title: '雷索納斯費用循環與無星花過渡方案',
      gameLabel: '雷索納斯 · 卡牌循環',
      answer: [
        '• 核心原理：小紅帽隊長技基礎冷卻 30 秒，每打 1 張牌減 6 秒（純靠出牌 5 張即歸零）。',
        '• 最優解：S1 協議優先兌換【星花】，開啟《繁星》讓手牌全體 -1 費並提供紅卡增傷。',
        '• 未持有星花過渡：前中排改用「甘雅＋靜流＋苔妮／伊洛娜」補 0 費回費與藍卡過牌，並在自動戰鬥第二層【權重排序】把所有 0 費回費卡拉到最左上角，並禁用 3 費以上低效消耗卡。',
      ].join('\n'),
      tags: ['雷索納斯', '費用循環', '自動戰鬥'],
      followUps: ['用我現有乘員組小紅帽紅卡隊', '幫我看卡塔斯冰系斬裂怎麼配隊'],
    };
  }

  if (/稀釋|公式|破滅套|速度套|配裝/.test(low)) {
    return {
      title: '跨遊戲配裝與乘區核心原則速查',
      gameLabel: '全遊戲 · 配裝公式',
      answer: [
        '1. 《星之拯救者》：增傷% 與暴傷共享同一加法乘區，容易稀釋；高防星穹首領面前優先堆疊「基礎攻擊力、破防、穿防、回合外追擊」。',
        '2. 《雷索納斯》：0 覺醒自洽優先，詞條鎖定「回費／抽牌／隊長技減 CD」勝過單純面板攻。',
        '3. 《第七史詩》：210 速以下暴擊輸出優先【破滅套】（多約 0.6 組兩件套價值）；230 速以上節奏角或搶一速核爆角優先【速度套】。防禦 1,500 起跳、超過 2,000 後轉堆生命。',
        '👉 前往各遊戲的獨立【裝備庫與配裝器】分頁，可直接試裝並觀看六維雷達圖變化！',
      ].join('\n'),
      tags: ['配裝心法', '乘區公式'],
      followUps: ['星救高防王怎麼配隊？', '第七史詩 306 速打 290 速會亂速嗎？'],
    };
  }

  // Fallback with live account summary + copy-to-Antigravity tip
  return {
    title: '戰術顧問已收到問題（建議細化角色名或一鍵複製提問包）',
    gameLabel: '全遊戲 · 戰術顧問',
    answer: [
      `目前帳號已載入：星之拯救者 ${account.starSaviorRoster.length} 名 SSR、雷索納斯 ${account.resonanceRoster.length} 名乘員、第七史詩 ${account.epicSevenHeroes.length} 位英雄與 ${account.epicSevenGear.length} 件裝備。`,
      '',
      `針對你的問題「${question}」，離線引擎支援直接解析：`,
      '• 任一角色名查詢（556 名全圖鑑技能、配裝、反制與 E~SSS 刻印）',
      '• 「用我現有角色組 PvE / PvP 隊伍」（動態讀取你目前持有角）',
      '• 數學試算（例如「306 速打 290 速會亂速嗎」、「65 命中打 80 抗性」）',
      '',
      '💡 若需要更複雜的跨版本深度分析、手動調軸微調或新改動討論，請點擊下方【一鍵複製完整帳號提問包】，直接貼給我（Antigravity）就能帶著你的全部練度秒回！',
    ].join('\n'),
    tags: ['帳號即時連動', '556名圖鑑'],
    followUps: [
      '用我現有的星救角色組一隊星穹 PvE',
      '用我現有的七史英雄組 PvP 陣地隊',
      '查詢赫爾賽蒂的 E~SSS 刻印與反制',
    ],
  };
}

export function buildAntigravityPrompt(
  question: string,
  scope: AdvisorScope,
  account: AccountState
): string {
  const cleanQ = sanitizeText(question, 400) || '請依我目前的帳號角色與裝備，給我最新版本的 PvE / PvP 配隊與養成建議。';
  const lines: string[] = [
    '【星軌攻略中樞 v1.2 帳號上下文提問包】',
    `提問內容：${cleanQ}`,
    '',
  ];

  const includeStar = scope === 'auto' || scope === 'star-savior';
  const includeRes = scope === 'auto' || scope === 'resonance';
  const includeE7 = scope === 'auto' || scope === 'epic-seven';

  if (includeStar) {
    const topStar = account.starSaviorRoster
      .slice(0, 20)
      .map((u) => `${u.name}(${u.stars}★/PvE ${u.tierPvE}/PvP ${u.tierPvP}/${u.gearSet})`)
      .join('、');
    lines.push(`■ 星之拯救者持有 (${account.starSaviorRoster.length}名)：${topStar || '尚無資料'}`);
  }

  if (includeRes) {
    const topRes = account.resonanceRoster
      .slice(0, 20)
      .map((c) => `${c.name}(${c.rarity}/Lv.${c.level}/共${c.resonance}/${c.awakening}覺)`)
      .join('、');
    lines.push(`■ 雷索納斯持有 (${account.resonanceRoster.length}名)：${topRes || '尚無資料'}`);
  }

  if (includeE7) {
    const topE7 = account.epicSevenHeroes
      .slice(0, 20)
      .map(
        (h) =>
          `${h.name}[${h.focus}/刻印${h.imprint}/速${h.spd}/攻${h.atk}/血${h.hp}/爆傷${h.critDmg}%/${h.sets}]`
      )
      .join('、');
    lines.push(
      `■ 第七史詩持有 (${account.epicSevenHeroes.length}位，裝備庫 ${account.epicSevenGear.length} 件)：${topE7 || '尚無資料'}`
    );
  }

  lines.push(
    '',
    '請以「我已持有的角色」為主軸提供可靈活替換的 PvE / PvP 配隊、配速排軸與裝備調整方向（繁體中文）。'
  );

  return lines.join('\n');
}
