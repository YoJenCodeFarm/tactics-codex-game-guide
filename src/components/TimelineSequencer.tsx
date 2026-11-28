import { useMemo, useState } from 'react';
import { calculateE7SpeedRng } from '../engines/epicSevenMath';
import type {
  EpicSevenHero,
  GameId,
  ResonanceCrew,
  StarSaviorUnit,
} from '../security/schema';
import { HorizontalBarChart, SpeedRngRangeChart } from './DataCharts';

interface Props {
  gameId: GameId;
  initialNames?: string[];
  ssRoster?: StarSaviorUnit[];
  resRoster?: ResonanceCrew[];
  e7Heroes?: EpicSevenHero[];
}

interface TurnActor {
  name: string;
  speed: number;
  skillPlan: string;
  isEnemy?: boolean;
}

interface ResCardStep {
  id: string;
  cardName: string;
  owner: string;
  cost: number;
  costGen: number;
  cdReduce: number;
}

function simulateActionOrder(actors: TurnActor[], totalTicks = 12) {
  const valid = actors.filter((a) => a.name.trim() && a.speed > 0);
  if (valid.length === 0) return [];
  const av = valid.map((a) => ({
    ...a,
    nextTime: 1000 / a.speed,
    turnNum: 0,
  }));

  const timeline: {
    seq: number;
    time: number;
    actor: string;
    isEnemy: boolean;
    turnNum: number;
    skill: string;
    novaAccum: number;
  }[] = [];

  let nova = 0;
  for (let i = 0; i < totalTicks; i += 1) {
    av.sort((a, b) => a.nextTime - b.nextTime);
    const cur = av[0];
    cur.turnNum += 1;
    if (!cur.isEnemy) nova = Math.min(4, nova + 1);
    timeline.push({
      seq: i + 1,
      time: Math.round(cur.nextTime * 10) / 10,
      actor: cur.name,
      isEnemy: Boolean(cur.isEnemy),
      turnNum: cur.turnNum,
      skill: cur.skillPlan,
      novaAccum: nova,
    });
    cur.nextTime += 1000 / cur.speed;
  }
  return timeline;
}

export function TimelineSequencer({
  gameId,
  initialNames,
  ssRoster = [],
  resRoster: _resRoster = [],
  e7Heroes = [],
}: Props) {
  // --- Star Savior Speed Axis Sequencer ---
  const [ssActors, setSsActors] = useState<TurnActor[]>(() => {
    const names = initialNames && initialNames.length >= 4
      ? initialNames.slice(0, 4)
      : ['M 教授', '阿莫拉', '陽光貓咪·微笑', '永恆承諾·卡蜜'];
    const defaultSpeeds = [138, 124, 112, 108];
    const defaultSkills = ['S1 黑白論理(夾擊)', 'S3 夜開之花→再動 S2', 'S3 滿火花核爆', 'S1 Nova 補血 / S3 充能'];
    return [
      ...names.map((n, i) => {
        const found = ssRoster.find((u) => u.name === n);
        return {
          name: n,
          speed: found?.spd || defaultSpeeds[i] || 110,
          skillPlan: defaultSkills[i] || 'S3 → S2',
        };
      }),
      { name: '星穹首領 Boss', speed: 118, skillPlan: '全體爆發／懲罰檢定', isEnemy: true },
    ];
  });

  // --- Resonance Card Cycle & Cost Sequencer ---
  const [resSteps, setResSteps] = useState<ResCardStep[]>([
    { id: 'c1', cardName: '《歌唱》0費產費', owner: '星花', cost: 0, costGen: 7, cdReduce: 6 },
    { id: 'c2', cardName: '《繁星》全牌-1費', owner: '星花', cost: 1, costGen: 0, cdReduce: 6 },
    { id: 'c3', cardName: '0費衍生過牌', owner: '那由他', cost: 0, costGen: 0, cdReduce: 6 },
    { id: 'c4', cardName: '抓紅卡＋回費', owner: '靜流', cost: 1, costGen: 2, cdReduce: 6 },
    { id: 'c5', cardName: '《肉斷大斧》疊赤痕', owner: '森林之外·小紅帽', cost: 1, costGen: 0, cdReduce: 6 },
    { id: 'c6', cardName: '《紅之慘劇》隊長大招', owner: '森林之外·小紅帽', cost: 4, costGen: 0, cdReduce: 0 },
    { id: 'c7', cardName: '《教皇》疊聖冕', owner: '真咲', cost: 2, costGen: 0, cdReduce: 6 },
    { id: 'c8', cardName: '《夥伴》保波羅', owner: '森林之外·小紅帽', cost: 2, costGen: 0, cdReduce: 6 },
  ]);
  const [resStartCost, setResStartCost] = useState(5);

  // --- Epic Seven CR & ±5% Speed RNG Sequencer ---
  const [e7Actors, setE7Actors] = useState<TurnActor[]>(() => {
    const names = initialNames && initialNames.length >= 4
      ? initialNames.slice(0, 4)
      : e7Heroes.slice(0, 4).map((h) => h.name.replace('（範本）', ''));
    const fallback = ['塔瑪林爾', '布里克', '賽珂蘭特', '幻影的泰妮布里雅'];
    const speeds = [285, 255, 225, 195];
    const skills = ['S3 先手啟動／驅散', 'S3 破防＋拉條', 'S2→S3 斬殺核爆', 'S3 補刀控場'];
    return [
      ...[0, 1, 2, 3].map((i) => {
        const n = names[i] || fallback[i];
        const found = e7Heroes.find((h) => h.name.replace('（範本）', '') === n);
        return { name: n, speed: found?.spd || speeds[i], skillPlan: skills[i] };
      }),
      { name: '敵方一速先手', speed: 295, skillPlan: '先手控場／核爆', isEnemy: true },
    ];
  });
  const [harsettiLock, setHarsettiLock] = useState(false);
  const [harsettiSpeed, setHarsettiSpeed] = useState(118);

  // --- Star Savior Timeline ---
  const ssTimeline = useMemo(() => simulateActionOrder(ssActors, 12), [ssActors]);

  // --- Resonance Cost Curve Simulation ---
  const resSim = useMemo(() => {
    let cost = resStartCost;
    let cdRemaining = 30;
    let ultTriggers = 0;
    const rows: Array<
      ResCardStep & {
        idx: number;
        beforeCost: number;
        afterCost: number;
        stalled: boolean;
        cdRemaining: number;
      }
    > = [];
    for (let idx = 0; idx < resSteps.length; idx += 1) {
      const st = resSteps[idx];
      const beforeCost = cost;
      const stalled = cost < st.cost;
      cost = Math.min(12, Math.max(0, cost - st.cost) + st.costGen + 1.2); // +1.2 natural regen per ~1.8s
      cdRemaining = Math.max(0, cdRemaining - st.cdReduce);
      if (st.cardName.includes('大招') || cdRemaining === 0) {
        if (cdRemaining === 0) ultTriggers += 1;
        cdRemaining = 30;
      }
      rows.push({
        idx: idx + 1,
        ...st,
        beforeCost: Math.round(beforeCost * 10) / 10,
        afterCost: Math.round(cost * 10) / 10,
        stalled,
        cdRemaining,
      });
    }
    return { rows, ultTriggers, stalledCount: rows.filter((r) => r.stalled).length };
  }, [resSteps, resStartCost]);

  // --- Epic Seven Effective Speed & RNG ---
  const e7EffectiveActors = useMemo(() => {
    const cap = Math.floor(harsettiSpeed * 0.9);
    return e7Actors.map((a) => ({
      ...a,
      effectiveSpeed:
        harsettiLock && !a.name.includes('赫爾賽蒂')
          ? Math.min(a.speed, cap)
          : a.speed,
    }));
  }, [e7Actors, harsettiLock, harsettiSpeed]);

  const e7Sorted = useMemo(
    () => [...e7EffectiveActors].sort((a, b) => b.effectiveSpeed - a.effectiveSpeed),
    [e7EffectiveActors]
  );

  const e7PairChecks = useMemo(() => {
    const checks: { fast: string; slow: string; safe: boolean; verdict: string }[] = [];
    for (let i = 0; i < e7Sorted.length - 1; i += 1) {
      const fast = e7Sorted[i];
      const slow = e7Sorted[i + 1];
      const rng = calculateE7SpeedRng(fast.effectiveSpeed, slow.effectiveSpeed);
      checks.push({
        fast: `${fast.isEnemy ? '敵·' : ''}${fast.name} (${fast.effectiveSpeed})`,
        slow: `${slow.isEnemy ? '敵·' : ''}${slow.name} (${slow.effectiveSpeed})`,
        safe: rng.guaranteedOutspeed,
        verdict: rng.verdict,
      });
    }
    return checks;
  }, [e7Sorted]);

  if (gameId === 'star-savior') {
    const updateActor = (idx: number, patch: Partial<TurnActor>) => {
      setSsActors((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
    };
    return (
      <section className="card" aria-label="星之拯救者實戰速度排軸器">
        <div className="card-header">
          <div>
            <h2 className="card-title">星之拯救者｜4 人配速與 12 行動回合排軸器</h2>
            <p className="card-desc">
              輸入我方 4 名角色與 Boss 速度，即時模擬精確出手順序（1000 ÷ SPD）、每回合技能施放與 Nova Burst 能量累積節點。
            </p>
          </div>
          <span className="badge badge-accent">實戰排軸模擬器</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>位置</th>
                <th>角色／首領</th>
                <th>面板速度</th>
                <th>技能施放軸線規劃</th>
              </tr>
            </thead>
            <tbody>
              {ssActors.map((a, idx) => (
                <tr key={idx}>
                  <td>
                    <span className={`badge ${a.isEnemy ? 'badge-danger' : 'badge-accent'}`}>
                      {a.isEnemy ? 'Boss' : `隊員 ${idx + 1}`}
                    </span>
                  </td>
                  <td>
                    <input
                      aria-label={`排軸角色 ${idx + 1}`}
                      className="input"
                      value={a.name}
                      onChange={(e) => updateActor(idx, { name: e.target.value })}
                    />
                  </td>
                  <td style={{ width: '110px' }}>
                    <input
                      aria-label={`${a.name} 速度`}
                      className="input mono"
                      type="number"
                      min={50}
                      max={300}
                      value={a.speed}
                      onChange={(e) => updateActor(idx, { speed: Number(e.target.value) || 80 })}
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`${a.name} 技能軸`}
                      className="input"
                      value={a.skillPlan}
                      onChange={(e) => updateActor(idx, { skillPlan: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <HorizontalBarChart
            title="隊伍與 Boss 速度梯階對照圖"
            data={[...ssActors]
              .sort((a, b) => b.speed - a.speed)
              .map((a) => ({
                label: a.name,
                value: a.speed,
                displayValue: `${a.speed} 速`,
                accent: a.isEnemy ? 'danger' : 'primary',
              }))}
          />

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>序</th>
                  <th>時間軸</th>
                  <th>行動單位</th>
                  <th>排定動作</th>
                  <th>Nova</th>
                </tr>
              </thead>
              <tbody>
                {ssTimeline.map((row) => (
                  <tr key={row.seq}>
                    <td className="mono">#{row.seq}</td>
                    <td className="mono">{row.time} AV</td>
                    <td>
                      <strong style={{ color: row.isEnemy ? 'var(--status-danger)' : 'var(--text-primary)' }}>
                        {row.actor}
                      </strong>{' '}
                      <span className="muted-note" style={{ fontSize: '11px' }}>
                        (第 {row.turnNum} 動)
                      </span>
                    </td>
                    <td style={{ fontSize: '12px' }}>{row.skill}</td>
                    <td className="mono">
                      <span className={`badge ${row.novaAccum >= 4 ? 'badge-gold' : 'badge-neutral'}`}>
                        {row.novaAccum}/4
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  if (gameId === 'resonance') {
    const moveStep = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= resSteps.length) return;
      setResSteps((prev) => {
        const copy = [...prev];
        const tmp = copy[idx];
        copy[idx] = copy[target];
        copy[target] = tmp;
        return copy;
      });
    };

    return (
      <section className="card" aria-label="雷索納斯即時卡牌費用排軸器">
        <div className="card-header">
          <div>
            <h2 className="card-title">雷索納斯｜自動戰鬥出牌權重與費用時間軸排軸器</h2>
            <p className="card-desc">
              透過上下按鈕即時調整「第二層權重排序」，模擬每一手出牌後的費用結餘、是否卡費與隊長技冷卻歸零節點（驗證 0 費回費放 3 費《夥伴》之前）。
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span className={`badge ${resSim.stalledCount === 0 ? 'badge-ok' : 'badge-danger'}`}>
              {resSim.stalledCount === 0 ? '零卡費順暢循環 ✓' : `偵測到 ${resSim.stalledCount} 處卡費瓶頸！`}
            </span>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              初始費用：
              <input
                type="number"
                className="input mono"
                style={{ width: '68px', display: 'inline-block', marginLeft: '6px', minHeight: '32px' }}
                min={0}
                max={12}
                value={resStartCost}
                onChange={(e) => setResStartCost(Number(e.target.value) || 0)}
              />
            </label>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>權重</th>
                  <th>卡牌（乘員）</th>
                  <th>耗費／回費</th>
                  <th>調整順序</th>
                </tr>
              </thead>
              <tbody>
                {resSim.rows.map((r, idx) => (
                  <tr key={r.id}>
                    <td className="mono">#{r.idx}</td>
                    <td>
                      <strong>{r.cardName}</strong>
                      <div className="muted-note" style={{ fontSize: '11px' }}>
                        {r.owner} {r.stalled ? '｜⚠ 費用不足卡手' : `｜出牌後剩 ${r.afterCost} 費`}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: '12px' }}>
                      -{r.cost} / +{r.costGen}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button type="button" className="btn btn-sm" onClick={() => moveStep(idx, -1)}>
                          ↑
                        </button>
                        <button type="button" className="btn btn-sm" onClick={() => moveStep(idx, 1)}>
                          ↓
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <HorizontalBarChart
            title="出牌序列費用結餘曲線圖（每張牌出牌後剩餘費用）"
            subtitle="數值越高代表循環越寬裕；紅色警示條代表該順序將導致高費卡手"
            maxValue={12}
            data={resSim.rows.map((r) => ({
              label: `#${r.idx} ${r.cardName}`,
              value: r.afterCost,
              displayValue: r.stalled ? `卡費 (${r.beforeCost}<${r.cost})` : `${r.afterCost} 費`,
              accent: r.stalled ? 'danger' : r.afterCost >= 5 ? 'ok' : 'primary',
            }))}
          />
        </div>
      </section>
    );
  }

  // --- Epic Seven CR & ±5% Speed RNG Timeline Sequencer ---
  const updateE7Actor = (idx: number, patch: Partial<TurnActor>) => {
    setE7Actors((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  };

  return (
    <section className="card" aria-label="第七史詩速攻值與亂速排軸器">
      <div className="card-header">
        <div>
          <h2 className="card-title">第七史詩｜4 人配速、±5% 開場亂速視覺排軸器</h2>
          <p className="card-desc">
            同時排定我方 4 人與敵方先手速度，支援「赫爾賽蒂 90% 鎖速」實戰開關，透過亂速區間圖一眼檢查是否會被超車插隊。
          </p>
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={harsettiLock}
            onChange={(e) => setHarsettiLock(e.target.checked)}
          />
          <span>啟用「赫爾賽蒂」PvP 90% 鎖速</span>
          {harsettiLock && (
            <input
              aria-label="赫爾賽蒂速度"
              type="number"
              className="input mono"
              style={{ width: '74px', minHeight: '32px' }}
              value={harsettiSpeed}
              onChange={(e) => setHarsettiSpeed(Number(e.target.value) || 100)}
            />
          )}
        </label>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>陣營</th>
              <th>英雄名稱</th>
              <th>面板速度</th>
              <th>實戰有效速</th>
              <th>Turn 1 技能連招軸</th>
            </tr>
          </thead>
          <tbody>
            {e7EffectiveActors.map((a, idx) => (
              <tr key={idx}>
                <td>
                  <span className={`badge ${a.isEnemy ? 'badge-danger' : 'badge-accent'}`}>
                    {a.isEnemy ? '敵方' : `我方 ${idx + 1}`}
                  </span>
                </td>
                <td>
                  <input
                    aria-label={`排軸英雄 ${idx + 1}`}
                    className="input"
                    value={a.name}
                    onChange={(e) => updateE7Actor(idx, { name: e.target.value })}
                  />
                </td>
                <td style={{ width: '110px' }}>
                  <input
                    aria-label={`${a.name} 面板速度`}
                    className="input mono"
                    type="number"
                    min={80}
                    max={360}
                    value={a.speed}
                    onChange={(e) => updateE7Actor(idx, { speed: Number(e.target.value) || 100 })}
                  />
                </td>
                <td className="mono" style={{ fontWeight: 700, color: 'var(--accent-active)' }}>
                  {a.effectiveSpeed} 速
                </td>
                <td>
                  <input
                    aria-label={`${a.name} 連招軸`}
                    className="input"
                    value={a.skillPlan}
                    onChange={(e) => updateE7Actor(idx, { skillPlan: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SpeedRngRangeChart
        title="開場 ±5% 亂速區間重疊視覺圖（愈右愈快）"
        units={e7Sorted.map((u) => ({ name: u.name, speed: u.effectiveSpeed, isEnemy: u.isEnemy }))}
      />

      <div className="grid-2">
        {e7PairChecks.map((c) => (
          <div key={`${c.fast}-${c.slow}`} className={`callout ${c.safe ? 'callout-ok' : 'callout-danger'}`} style={{ margin: 0 }}>
            <strong>
              {c.fast} vs {c.slow}
            </strong>
            <span style={{ fontSize: '12px' }}>{c.verdict}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
