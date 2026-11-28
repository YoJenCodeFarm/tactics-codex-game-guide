import { useState } from 'react';
import {
  answerTacticsQuestion,
  buildAntigravityPrompt,
  type AdvisorAnswer,
  type AdvisorScope,
} from '../engines/tacticsAdvisor';
import type { AccountState } from '../security/schema';
import { MessageAskIcon } from './Icons';

interface ChatTurn {
  id: string;
  role: 'user' | 'bot';
  text: string;
  meta?: AdvisorAnswer;
}

interface Props {
  account: AccountState;
  onNotify: (msg: string) => void;
}

const QUICK_PROMPTS: { label: string; scope: AdvisorScope; query: string }[] = [
  {
    label: '星救｜用我現有角色組星穹 PvE',
    scope: 'star-savior',
    query: '用我現有的角色推薦星穹破韌 PvE 隊伍',
  },
  {
    label: '星救｜聖鎧 PvP 推薦陣容',
    scope: 'star-savior',
    query: '用我現有的角色組聖鎧 PvP 先手隊',
  },
  {
    label: '雷索｜小紅帽紅卡隊＆缺費診斷',
    scope: 'resonance',
    query: '用我現有乘員推薦小紅帽紅卡高週轉隊',
  },
  {
    label: '七史｜飛龍／異界 PvE 持有角配隊',
    scope: 'epic-seven',
    query: '用我現有的第七史詩英雄組飛龍討伐 PvE 隊',
  },
  {
    label: '七史｜RTA 陣地 PvP 推薦',
    scope: 'epic-seven',
    query: '用我現有的第七史詩英雄組 RTA 陣地 PvP 隊',
  },
  {
    label: '七史｜306 速打 290 速會亂速嗎？',
    scope: 'epic-seven',
    query: '306 速打 290 速會不會被亂速超車？',
  },
  {
    label: '七史｜查詢赫爾賽蒂 E~SSS 刻印與反制',
    scope: 'epic-seven',
    query: '查詢赫爾賽蒂的 E~SSS 刻印與反制方式',
  },
  {
    label: '跨遊戲｜破滅套 vs 速度套與乘區稀釋',
    scope: 'auto',
    query: '三款遊戲配裝與乘區稀釋原則是什麼？',
  },
];

export function AskAdvisorView({ account, onNotify }: Props) {
  const [scope, setScope] = useState<AdvisorScope>('auto');
  const [draft, setDraft] = useState('');
  const [lastQuestion, setLastQuestion] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>(() => [
    {
      id: 'welcome',
      role: 'bot',
      text: [
        `歡迎來到「戰術詢問室」！我已即時同步你目前的帳號狀態（星救 ${account.starSaviorRoster.length} 名 SSR、雷索 ${account.resonanceRoster.length} 名乘員、七史 ${account.epicSevenHeroes.length} 位英雄與 ${account.epicSevenGear.length} 件裝備）。`,
        '',
        '你可以直接問我：',
        '1. 「用我現有角色組星穹 PvE／聖鎧 PvP／飛龍討伐／RTA 陣地隊」',
        '2. 查詢 556 名角色任一位的技能、配裝、反制與第七史詩 E～SSS 刻印數據',
        '3. 數值試算（例：「306 速打 290 速會亂速嗎」、「65 命中打 80 抗性」）',
        '4. 需要更深度的客製化排軸或新版本討論時，可一鍵複製【完整帳號提問包】直接貼給 Antigravity 對話視窗！',
      ].join('\n'),
    },
  ]);

  const submitQuestion = (q: string, overrideScope?: AdvisorScope) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const effectiveScope = overrideScope ?? scope;
    const result = answerTacticsQuestion(trimmed, effectiveScope, account);
    const now = Date.now();
    setLastQuestion(trimmed);
    setMessages((prev) => [
      ...prev,
      { id: `u-${now}`, role: 'user', text: trimmed },
      { id: `b-${now}`, role: 'bot', text: result.answer, meta: result },
    ]);
    setDraft('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(draft);
  };

  const handleCopyForAntigravity = async () => {
    const promptText = buildAntigravityPrompt(draft.trim() || lastQuestion, scope, account);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(promptText);
        onNotify('已複製「完整帳號上下文提問包」！可直接貼給 Antigravity 深度詢問。');
        return;
      }
    } catch {
      // Fallback below
    }
    setDraft(promptText);
    onNotify('已將提問包填入輸入框，請全選複製並貼給 Antigravity。');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageAskIcon size={18} />
              互動戰術詢問室（即時讀取你的持有角色＋556 名全圖鑑）
            </h2>
            <p className="card-desc">
              離線內建公式與配隊演算法可即時回答配隊、技能、刻印與亂速計算；若要向 Antigravity 進行更深度的客製諮詢，可隨時點右上角一鍵打包你的最新角色庫提問。
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void handleCopyForAntigravity()}
            >
              一鍵複製提問包（貼給 Antigravity）
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setMessages((prev) => prev.slice(0, 1));
                onNotify('已清空對話紀錄');
              }}
            >
              清空對話
            </button>
          </div>
        </div>

        <div className="codex-filter-bar">
          <div className="codex-filter-group">
            <span className="codex-filter-label">提問範圍</span>
            {(
              [
                { id: 'auto', label: '自動判斷（三款遊戲）' },
                { id: 'star-savior', label: '星之拯救者' },
                { id: 'resonance', label: '雷索納斯' },
                { id: 'epic-seven', label: '第七史詩' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`chip ${scope === opt.id ? 'active' : ''}`}
                onClick={() => setScope(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="codex-filter-group">
            <span className="codex-filter-label">快捷提問</span>
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="chip"
                onClick={() => submitQuestion(item.query, item.scope)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="chat-thread" role="log" aria-live="polite" aria-label="戰術問答對話紀錄">
          {messages.map((turn) => (
            <div
              key={turn.id}
              className={`chat-bubble ${
                turn.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-bot'
              }`}
            >
              {turn.meta && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '8px',
                    paddingBottom: '6px',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <strong style={{ fontSize: '14px', color: 'var(--accent-active)' }}>
                    {turn.meta.title}
                  </strong>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {turn.meta.tags.map((t) => (
                      <span key={t} className="badge badge-neutral">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>{turn.text}</div>

              {turn.meta && turn.meta.followUps.length > 0 && (
                <div
                  className="chip-row"
                  style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}
                >
                  {turn.meta.followUps.map((fu) => (
                    <button
                      key={fu}
                      type="button"
                      className="chip"
                      onClick={() => submitQuestion(fu)}
                    >
                      追問：{fu}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={handleFormSubmit}
          style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <input
            type="text"
            className="input"
            style={{ flex: '1 1 320px' }}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="輸入問題，例如：用我現有角色組 RTA 陣地隊 / 查詢赫爾賽蒂刻印 / 306 速打 290 速"
            aria-label="輸入要詢問的攻略問題"
          />
          <button type="submit" className="btn btn-primary">
            送出詢問
          </button>
        </form>
      </section>
    </div>
  );
}
