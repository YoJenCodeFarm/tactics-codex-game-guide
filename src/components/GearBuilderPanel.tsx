import { useMemo, useState } from 'react';
import {
  computeImprintDelta,
  formatImprintBonus,
  getHeroImprintEntry,
  IMPRINT_GRADES,
  type ImprintGrade,
} from '../data/epicSevenImprints';
import { EPIC_SEVEN_SKILL_CODEX } from '../data/epicSevenSkills';
import { calculateE7GearScore } from '../engines/epicSevenMath';
import type {
  EpicSevenGearPiece,
  EpicSevenHero,
  GameId,
  ResonanceCrew,
  StarSaviorUnit,
} from '../security/schema';
import { HorizontalBarChart, StatRadarChart } from './DataCharts';

interface Props {
  gameId: GameId;
  ssRoster?: StarSaviorUnit[];
  resRoster?: ResonanceCrew[];
  e7Heroes?: EpicSevenHero[];
  e7Gear?: EpicSevenGearPiece[];
  onUpdateStarSavior?: (id: string, patch: Partial<StarSaviorUnit>) => void;
  onUpdateResonance?: (id: string, patch: Partial<ResonanceCrew>) => void;
  onUpdateEpicSevenHero?: (id: string, patch: Partial<EpicSevenHero>) => void;
  onNotify: (msg: string) => void;
}

const E7_FOUR_SETS: { name: string; spdPct?: number; atkPct?: number; cdmg?: number; note: string }[] = [
  { name: '速度套', spdPct: 25, note: '基礎速度 +25%（先手與泛用首選）' },
  { name: '破滅套', cdmg: 40, note: '暴擊傷害 +40%（210 速以下輸出收益最高）' },
  { name: '攻擊套', atkPct: 45, note: '攻擊力 +45%（不可暴擊／固傷／高攻流）' },
  { name: '反擊套', note: '受擊 30% 反擊（深淵優芬妮／海蘭蒂／赫爾賽蒂）' },
  { name: '吸血套', note: '造成傷害 20% 吸血（單刷續航核心）' },
  { name: '傷口套', note: '削減敵方最大生命上限（陣地解肉）' },
  { name: '守護套', note: '開局全隊 12% 生命護盾（防核爆騎士）' },
];

const E7_TWO_SETS: { name: string; cr?: number; hpPct?: number; defPct?: number; eff?: number; er?: number; note: string }[] = [
  { name: '免疫套', note: '開局 1T 免疫弱化（PvP 必備）' },
  { name: '貫穿套', note: '單體攻擊無視 15% 防禦' },
  { name: '暴擊套', cr: 12, note: '暴擊率 +12%' },
  { name: '生命套', hpPct: 20, note: '最大生命 +20%' },
  { name: '防禦套', defPct: 20, note: '防禦力 +20%' },
  { name: '命中套', eff: 20, note: '效果命中 +20%' },
  { name: '抗性套', er: 20, note: '效果抗性 +20%' },
  { name: '激流套', hpPct: -10, note: '全傷害 +10%、生命 -10%' },
];

const E7_SLOTS: EpicSevenGearPiece['slot'][] = ['武器', '頭盔', '鎧甲', '項鍊', '戒指', '鞋子'];

export function GearBuilderPanel({
  gameId,
  ssRoster = [],
  resRoster = [],
  e7Heroes = [],
  e7Gear = [],
  onUpdateStarSavior,
  onUpdateResonance,
  onUpdateEpicSevenHero,
  onNotify,
}: Props) {
  // --- Star Savior Builder State ---
  const [ssId, setSsId] = useState(() => ssRoster[0]?.id ?? '');
  const [ssSet, setSsSet] = useState('破滅＋暴率套');
  const [ssArchive, setSsArchive] = useState('星辰檔案 S+（攻爆／破韌）');
  const [ssBonusAtk, setSsBonusAtk] = useState(420);
  const [ssBonusSpd, setSsBonusSpd] = useState(18);
  const [ssBonusCr, setSsBonusCr] = useState(12);
  const [ssBonusCd, setSsBonusCd] = useState(45);

  // --- Resonance Builder State ---
  const [resId, setResId] = useState(() => resRoster[0]?.id ?? '');
  const [resWeapon, setResWeapon] = useState('內臟採集器 MK0 / 專武');
  const [resArmor, setResArmor] = useState('模擬星辰護甲（生命減傷）');
  const [resAccessory, setResAccessory] = useState('世界線之盒（回費／過牌）');
  const [resAffix, setResAffix] = useState('優先：開局產費 ＋ 紅卡增傷 ＋ 攻擊%');

  // --- Epic Seven Builder State ---
  const [e7HeroId, setE7HeroId] = useState(() => e7Heroes[0]?.id ?? '');
  const [e7FourSet, setE7FourSet] = useState('速度套');
  const [e7TwoSet, setE7TwoSet] = useState('免疫套');
  const [e7Imprint, setE7Imprint] = useState<ImprintGrade>('SSS');
  const [e7SlotGearIds, setE7SlotGearIds] = useState<Partial<Record<EpicSevenGearPiece['slot'], string>>>({});
  const [e7BaseSpdSim, setE7BaseSpdSim] = useState(115);

  const selectedSS = useMemo(() => ssRoster.find((u) => u.id === ssId) ?? ssRoster[0], [ssRoster, ssId]);
  const selectedRes = useMemo(() => resRoster.find((c) => c.id === resId) ?? resRoster[0], [resRoster, resId]);
  const selectedE7 = useMemo(() => e7Heroes.find((h) => h.id === e7HeroId) ?? e7Heroes[0], [e7Heroes, e7HeroId]);

  const gearScoreBars = useMemo(() => {
    const counts = { top: 0, strong: 0, solid: 0, fodder: 0 };
    for (const g of e7Gear) {
      const es = calculateE7GearScore(g).equipmentScoreEst;
      if (es >= 95) counts.top += 1;
      else if (es >= 85) counts.strong += 1;
      else if (es >= 75) counts.solid += 1;
      else counts.fodder += 1;
    }
    return [
      { label: '頂級神裝 (ES ≥ 95)', value: counts.top, displayValue: `${counts.top} 件`, accent: 'primary' as const },
      { label: '高階實戰裝 (ES 85–94)', value: counts.strong, displayValue: `${counts.strong} 件`, accent: 'ok' as const },
      { label: '過關可用裝 (ES 75–84)', value: counts.solid, displayValue: `${counts.solid} 件`, accent: 'info' as const },
      { label: '待強化／重鑄 (< 75)', value: counts.fodder, displayValue: `${counts.fodder} 件`, accent: 'warn' as const },
    ];
  }, [e7Gear]);

  // --- Star Savior Gear Builder View ---
  if (gameId === 'star-savior' && selectedSS) {
    const finalAtk = selectedSS.atk + ssBonusAtk;
    const finalSpd = selectedSS.spd + ssBonusSpd;
    const finalCr = Math.min(100, selectedSS.critRate + ssBonusCr);
    const finalCd = selectedSS.critDmg + ssBonusCd;

    return (
      <section className="card" aria-label="星之拯救者互動配裝器">
        <div className="card-header">
          <div>
            <h2 className="card-title">星之拯救者｜星辰檔案與裝備詞條配裝器</h2>
            <p className="card-desc">
              獨立於角色列表之外進行試裝模擬；選擇角色、套裝組合與副詞條增量，即時檢視六角能力圖並一鍵寫回角色庫。
            </p>
          </div>
          <span className="badge badge-accent">獨立配裝工作台</span>
        </div>

        <div className="grid-4">
          <div className="field">
            <label htmlFor="gb-ss-unit">選擇配裝角色</label>
            <select
              id="gb-ss-unit"
              className="select"
              value={selectedSS.id}
              onChange={(e) => {
                const next = ssRoster.find((u) => u.id === e.target.value);
                setSsId(e.target.value);
                if (next) {
                  setSsSet(next.gearSet);
                  setSsArchive(next.starArchive);
                }
              }}
            >
              {ssRoster.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}（{u.stars}★ · PvE {u.tierPvE}）
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gb-ss-set">主套裝方案</label>
            <select id="gb-ss-set" className="select" value={ssSet} onChange={(e) => setSsSet(e.target.value)}>
              <option value="破滅＋暴率套">破滅＋暴率套（高防王輸出）</option>
              <option value="極致攻擊＋速度套">極致攻擊＋速度套（魔女連鎖固傷）</option>
              <option value="極速＋命中套">極速＋命中套（先手拐／控條）</option>
              <option value="生命＋速度／障壁套">生命＋速度／障壁套（婚紗卡蜜／華爾滋）</option>
              <option value="極致防禦＋速度套">極致防禦＋速度套（艾黛護盾坦）</option>
            </select>
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="gb-ss-arch">星辰檔案配置備註</label>
            <input
              id="gb-ss-arch"
              className="input"
              value={ssArchive}
              onChange={(e) => setSsArchive(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="gb-ss-atk">裝備額外攻擊力 (+{ssBonusAtk})</label>
            <input id="gb-ss-atk" type="range" min={0} max={1800} step={20} value={ssBonusAtk} onChange={(e) => setSsBonusAtk(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="gb-ss-spd">裝備額外速度 (+{ssBonusSpd})</label>
            <input id="gb-ss-spd" type="range" min={0} max={80} step={1} value={ssBonusSpd} onChange={(e) => setSsBonusSpd(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="gb-ss-cr">裝備額外暴率 (+{ssBonusCr}%)</label>
            <input id="gb-ss-cr" type="range" min={0} max={60} step={1} value={ssBonusCr} onChange={(e) => setSsBonusCr(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="gb-ss-cd">裝備額外暴傷 (+{ssBonusCd}%)</label>
            <input id="gb-ss-cd" type="range" min={0} max={120} step={5} value={ssBonusCd} onChange={(e) => setSsBonusCd(Number(e.target.value))} />
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <StatRadarChart
            title={`${selectedSS.name} 試裝面板能力雷達圖`}
            axes={[
              { label: '攻擊力', value: Math.min(100, (finalAtk / 5000) * 100), rawText: `${finalAtk}` },
              { label: '速度', value: Math.min(100, (finalSpd / 180) * 100), rawText: `${finalSpd}` },
              { label: '暴擊率', value: finalCr, rawText: `${finalCr}%` },
              { label: '暴擊傷害', value: Math.min(100, ((finalCd - 120) / 220) * 100), rawText: `${finalCd}%` },
              { label: '突破星數', value: Math.min(100, ((selectedSS.stars + 1) / 4) * 100), rawText: `${selectedSS.stars}★` },
            ]}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="grid-2">
              <div className="stat-box">
                <span className="stat-label">試裝最終攻擊 / 速度</span>
                <span className="stat-value mono">{finalAtk} / {finalSpd}</span>
              </div>
              <div className="stat-box">
                <span className="stat-label">試裝最終暴率 / 暴傷</span>
                <span className="stat-value mono">{finalCr}% / {finalCd}%</span>
              </div>
            </div>
            {selectedSS.name === '偏愛的魔女·亞瑟菈' && finalCd > 240 && (
              <div className="callout callout-warn" style={{ margin: 0 }}>
                <strong>配裝防坑提醒：</strong> 偏愛的魔女核心為 180% 攻「連鎖固定傷害」（不吃暴傷），建議將多餘暴傷詞條改換成「攻擊力％與速度」！
              </div>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onUpdateStarSavior?.(selectedSS.id, {
                  gearSet: ssSet,
                  starArchive: ssArchive,
                  atk: finalAtk,
                  spd: finalSpd,
                  critRate: finalCr,
                  critDmg: finalCd,
                });
                onNotify(`已將配裝結果寫回「${selectedSS.name}」的個人檔案！`);
              }}
            >
              確認套用配裝至「{selectedSS.name}」
            </button>
          </div>
        </div>
      </section>
    );
  }

  // --- Resonance Gear Builder View ---
  if (gameId === 'resonance' && selectedRes) {
    const costScore = /世界線|懷錶|回費|產費|空間切線/.test(`${resWeapon} ${resAccessory} ${resAffix}`) ? 92 : 55;
    const dmgScore = /內臟|紅卡|暗傷|火傷|雷傷|攻擊/.test(`${resWeapon} ${resAffix}`) ? 90 : 60;
    const surviveScore = /護甲|生命|無敵|防禦|減傷/.test(`${resArmor} ${resAffix}`) ? 88 : 58;
    const resScore = Math.min(100, 35 + selectedRes.resonance * 13);
    const awkScore = Math.min(100, 45 + selectedRes.awakening * 11);

    return (
      <section className="card" aria-label="雷索納斯乘員裝備與詞條配裝器">
        <div className="card-header">
          <div>
            <h2 className="card-title">雷索納斯｜三格裝備（武器／防具／掛件）與詞條配裝器</h2>
            <p className="card-desc">
              將乘員角色列表與裝備詞條配置徹底分離；即時評估產費、輸出與前排坦度配比，一鍵儲存寫回乘員庫。
            </p>
          </div>
          <span className="badge badge-accent">獨立配裝工作台</span>
        </div>

        <div className="grid-4">
          <div className="field">
            <label htmlFor="gb-res-crew">選擇配裝乘員</label>
            <select
              id="gb-res-crew"
              className="select"
              value={selectedRes.id}
              onChange={(e) => {
                const next = resRoster.find((c) => c.id === e.target.value);
                setResId(e.target.value);
                if (next) {
                  setResWeapon(next.weapon);
                  setResArmor(next.armor);
                  setResAccessory(next.accessory);
                  setResAffix(next.affixNote || '回費＋過牌＋主屬傷詞條');
                }
              }}
            >
              {resRoster.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}（{c.rarity} · {c.position} · 共{c.resonance}/覺{c.awakening}）
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gb-res-w">武器配置</label>
            <input id="gb-res-w" className="input" value={resWeapon} onChange={(e) => setResWeapon(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="gb-res-a">防具配置</label>
            <input id="gb-res-a" className="input" value={resArmor} onChange={(e) => setResArmor(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="gb-res-acc">掛件／裝飾配置</label>
            <input id="gb-res-acc" className="input" value={resAccessory} onChange={(e) => setResAccessory(e.target.value)} />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="gb-res-affix">詞條洗鍊目標（如：開局回費／紅卡增傷／暗傷／生命護盾）</label>
            <input id="gb-res-affix" className="input" value={resAffix} onChange={(e) => setResAffix(e.target.value)} />
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <StatRadarChart
            title={`${selectedRes.name} 裝備詞條契合度雷達圖`}
            axes={[
              { label: '產費循環', value: costScore, rawText: `${costScore}` },
              { label: '核心輸出', value: dmgScore, rawText: `${dmgScore}` },
              { label: '生存抗壓', value: surviveScore, rawText: `${surviveScore}` },
              { label: '共振進度', value: resScore, rawText: `共 ${selectedRes.resonance}` },
              { label: '覺醒進度', value: awkScore, rawText: `覺 ${selectedRes.awakening}` },
            ]}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="callout callout-info" style={{ margin: 0 }}>
              <strong>裝備配裝建議：</strong>
              <span>核心掛件優先配置「世界線之盒／空間切線／回費詞條」確保高費牌庫永動；主 C 武器優先內臟採集器 MK0 或紅卡／屬傷詞條。</span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onUpdateResonance?.(selectedRes.id, {
                  weapon: resWeapon,
                  armor: resArmor,
                  accessory: resAccessory,
                  affixNote: resAffix,
                });
                onNotify(`已儲存「${selectedRes.name}」的武器／防具／掛件與詞條配置！`);
              }}
            >
              確認寫回「{selectedRes.name}」裝備欄
            </button>
          </div>
        </div>
      </section>
    );
  }

  // --- Epic Seven 6-Piece + E~SSS Imprint Gear Optimizer ---
  const heroCleanName = selectedE7 ? selectedE7.name.replace('（範本）', '').trim() : '';
  const codexHero = EPIC_SEVEN_SKILL_CODEX.find((h) => h.name === heroCleanName);
  const imprintEntry = codexHero ? getHeroImprintEntry(codexHero.enName) : null;
  const imprintDelta = codexHero
    ? computeImprintDelta(codexHero.enName, e7Imprint)
    : computeImprintDelta('', '無');

  const fourSetCfg = E7_FOUR_SETS.find((s) => s.name === e7FourSet) ?? E7_FOUR_SETS[0];
  const twoSetCfg = E7_TWO_SETS.find((s) => s.name === e7TwoSet) ?? E7_TWO_SETS[0];

  const chosenPieces = E7_SLOTS.map((slot) =>
    e7Gear.find((g) => g.id === e7SlotGearIds[slot])
  ).filter((g): g is EpicSevenGearPiece => Boolean(g));

  const gearSum = chosenPieces.reduce(
    (acc, g) => ({
      atkPct: acc.atkPct + g.atkPct,
      hpPct: acc.hpPct + g.hpPct,
      defPct: acc.defPct + g.defPct,
      spd: acc.spd + g.spd,
      cr: acc.cr + g.critRate,
      cd: acc.cd + g.critDmg,
      eff: acc.eff + g.eff,
      er: acc.er + g.er,
      esTotal: acc.esTotal + calculateE7GearScore(g).equipmentScoreEst,
    }),
    { atkPct: 0, hpPct: 0, defPct: 0, spd: 0, cr: 0, cd: 0, eff: 0, er: 0, esTotal: 0 }
  );

  // Compute simulated final stats (Base + Set Bonus + E~SSS Imprint + Equipped Pieces)
  const baseAtk = selectedE7 ? Math.max(900, Math.round(selectedE7.atk * 0.34)) : 1150;
  const baseHp = selectedE7 ? Math.max(4800, Math.round(selectedE7.hp * 0.48)) : 6000;
  const baseDef = selectedE7 ? Math.max(550, Math.round(selectedE7.def * 0.56)) : 650;

  const totalAtkPct = (fourSetCfg.atkPct ?? 0) + imprintDelta.atkPct + gearSum.atkPct + 60;
  const totalHpPct = (twoSetCfg.hpPct ?? 0) + imprintDelta.hpPct + gearSum.hpPct + 50;
  const totalDefPct = (twoSetCfg.defPct ?? 0) + imprintDelta.defPct + gearSum.defPct + 30;
  const finalAtk = Math.round(baseAtk * (1 + totalAtkPct / 100) + 525 + imprintDelta.flatAtk);
  const finalHp = Math.round(baseHp * (1 + totalHpPct / 100) + 2835 + imprintDelta.flatHp);
  const finalDef = Math.round(baseDef * (1 + totalDefPct / 100) + 310 + imprintDelta.flatDef);
  const setSpdBonus = Math.round(e7BaseSpdSim * ((fourSetCfg.spdPct ?? 0) / 100));
  const finalSpd = e7BaseSpdSim + setSpdBonus + 45 + gearSum.spd + imprintDelta.spd;
  const finalCr = Math.min(100, Math.round(15 + (twoSetCfg.cr ?? 0) + imprintDelta.critRate + gearSum.cr + 35));
  const finalCd = Math.min(350, Math.round(150 + (fourSetCfg.cdmg ?? 0) + gearSum.cd + 55));
  const finalEff = Math.round((twoSetCfg.eff ?? 0) + imprintDelta.eff + gearSum.eff);
  const finalEr = Math.round((twoSetCfg.er ?? 0) + imprintDelta.er + gearSum.er);
  const avgEs = chosenPieces.length > 0 ? Math.round((gearSum.esTotal / chosenPieces.length) * 10) / 10 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card" aria-label="第七史詩六件套與 E~SSS 刻印配裝器">
        <div className="card-header">
          <div>
            <h2 className="card-title">第七史詩｜六件套 ＋ 記憶刻印（E～SSS）自由配裝器</h2>
            <p className="card-desc">
              獨立於英雄池之外的專屬配裝工作台：自由組合 4+2 套裝、選取 E～SSS 記憶刻印加成，並從個人裝備庫挑選 6 個部位即時試算最終面板。
            </p>
          </div>
          <span className="badge badge-accent">含 393 英雄 E～SSS 刻印引擎</span>
        </div>

        <div className="grid-4">
          <div className="field">
            <label htmlFor="gb-e7-hero">選擇配裝英雄</label>
            <select
              id="gb-e7-hero"
              className="select"
              value={selectedE7?.id ?? ''}
              onChange={(e) => {
                const next = e7Heroes.find((h) => h.id === e.target.value);
                setE7HeroId(e.target.value);
                if (next && IMPRINT_GRADES.includes(next.imprint as ImprintGrade)) {
                  setE7Imprint(next.imprint as ImprintGrade);
                }
              }}
            >
              {e7Heroes.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}（刻印 {h.imprint} · 速 {h.spd}）
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gb-e7-imprint">記憶刻印階級（E ～ SSS）</label>
            <select
              id="gb-e7-imprint"
              className="select"
              value={e7Imprint}
              onChange={(e) => setE7Imprint(e.target.value as ImprintGrade)}
            >
              {IMPRINT_GRADES.map((gr) => {
                const val = imprintEntry?.grades[gr as Exclude<ImprintGrade, '無'>];
                return (
                  <option key={gr} value={gr}>
                    {gr}
                    {val !== undefined && imprintEntry
                      ? ` (${imprintEntry.typeLabel} ${formatImprintBonus(imprintEntry.type, val)})`
                      : ''}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gb-e7-set4">四件套效果</label>
            <select id="gb-e7-set4" className="select" value={e7FourSet} onChange={(e) => setE7FourSet(e.target.value)}>
              {E7_FOUR_SETS.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}（{s.note}）
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gb-e7-set2">二件套效果</label>
            <select id="gb-e7-set2" className="select" value={e7TwoSet} onChange={(e) => setE7TwoSet(e.target.value)}>
              {E7_TWO_SETS.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}（{s.note}）
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="callout callout-info" style={{ margin: 0 }}>
          <strong>刻印集中生效試算（{heroCleanName || '英雄'}）：</strong>
          <span>
            {imprintDelta.summary} ｜ 套裝組合：{e7FourSet}（{fourSetCfg.note}）＋ {e7TwoSet}（{twoSetCfg.note}）
          </span>
        </div>

        <div className="grid-3">
          {E7_SLOTS.map((slot) => {
            const slotPieces = e7Gear.filter((g) => g.slot === slot);
            return (
              <div key={slot} className="field">
                <label htmlFor={`gb-slot-${slot}`}>{slot}（裝備庫可選 {slotPieces.length} 件）</label>
                <select
                  id={`gb-slot-${slot}`}
                  className="select"
                  value={e7SlotGearIds[slot] ?? ''}
                  onChange={(e) =>
                    setE7SlotGearIds((prev) => ({ ...prev, [slot]: e.target.value }))
                  }
                >
                  <option value="">（使用標準推估副詞條）</option>
                  {slotPieces.map((p) => {
                    const es = calculateE7GearScore(p).equipmentScoreEst;
                    return (
                      <option key={p.id} value={p.id}>
                        {p.setName} +{p.enhance} · ES {es}（速{p.spd}/暴{p.critRate}/傷{p.critDmg}）
                      </option>
                    );
                  })}
                </select>
              </div>
            );
          })}
        </div>

        <div className="field" style={{ maxWidth: '360px' }}>
          <label htmlFor="gb-e7-bspd">英雄基礎白值速度調整（目前 {e7BaseSpdSim}，速度套 +{setSpdBonus}）</label>
          <input
            id="gb-e7-bspd"
            type="range"
            min={90}
            max={130}
            value={e7BaseSpdSim}
            onChange={(e) => setE7BaseSpdSim(Number(e.target.value))}
          />
        </div>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <StatRadarChart
            title={`${heroCleanName || '英雄'} 最終配裝六維雷達圖`}
            axes={[
              { label: '攻擊力', value: Math.min(100, (finalAtk / 4600) * 100), rawText: `${finalAtk}` },
              { label: '生命值', value: Math.min(100, (finalHp / 28000) * 100), rawText: `${finalHp}` },
              { label: '防禦力', value: Math.min(100, (finalDef / 2000) * 100), rawText: `${finalDef}` },
              { label: '速度', value: Math.min(100, (finalSpd / 310) * 100), rawText: `${finalSpd}` },
              { label: '暴傷', value: Math.min(100, ((finalCd - 150) / 200) * 100), rawText: `${finalCd}%` },
              { label: '命/抗', value: Math.min(100, ((finalEff + finalEr) / 220) * 100), rawText: `${finalEff}/${finalEr}` },
            ]}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="grid-2">
              <div className="stat-box">
                <span className="stat-label">最終 攻 / 血 / 防</span>
                <span className="stat-value mono" style={{ fontSize: '16px' }}>
                  {finalAtk} / {finalHp} / {finalDef}
                </span>
              </div>
              <div className="stat-box">
                <span className="stat-label">最終 速 / 暴率 / 暴傷</span>
                <span className="stat-value mono" style={{ fontSize: '16px', color: 'var(--accent-active)' }}>
                  {finalSpd} / {finalCr}% / {finalCd}%
                </span>
              </div>
              <div className="stat-box">
                <span className="stat-label">效果命中 / 效果抗性</span>
                <span className="stat-value mono" style={{ fontSize: '16px' }}>
                  {finalEff}% / {finalEr}%
                </span>
              </div>
              <div className="stat-box">
                <span className="stat-label">已裝裝備平均 ES</span>
                <span className="stat-value mono" style={{ fontSize: '16px' }}>
                  {avgEs > 0 ? `ES ${avgEs}` : `${chosenPieces.length}/6 件`}
                </span>
              </div>
            </div>

            {selectedE7 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onUpdateEpicSevenHero?.(selectedE7.id, {
                    imprint: e7Imprint,
                    sets: `${e7FourSet.replace('套', '')} + ${e7TwoSet.replace('套', '')}`,
                    atk: finalAtk,
                    hp: finalHp,
                    def: finalDef,
                    spd: finalSpd,
                    critRate: finalCr,
                    critDmg: finalCd,
                    eff: finalEff,
                    er: finalEr,
                  });
                  onNotify(`已將配裝與 ${e7Imprint} 刻印面板寫回英雄「${selectedE7.name}」！`);
                }}
              >
                確認套用此配裝與 {e7Imprint} 刻印至「{selectedE7.name}」
              </button>
            )}
          </div>
        </div>
      </section>

      <HorizontalBarChart
        title="我的第七史詩裝備庫品質分布（ES 評分統計圖表）"
        subtitle={`目前裝備庫共 ${e7Gear.length} 件，依預估遊戲內裝備分數（ES）自動分級統計`}
        data={gearScoreBars}
      />
    </div>
  );
}
