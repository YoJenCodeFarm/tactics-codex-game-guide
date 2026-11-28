import type { GameScheduleConfig } from '../engines/scheduleEngine';

export const GAME_SCHEDULES: GameScheduleConfig[] = [
  {
    gameId: 'star-savior',
    gameName: '星之拯救者（Star Savior）',
    serverLabel: '韓／日／亞合併服',
    currentVersion: 'v2.4 一週年（星穹稜鏡 S8）',
    lastVerifiedDate: '2026-11-26',
    cadenceLabel: '每週四 09:00~14:00 (UTC+8 / UTC+9 10:00) 定期維護',
    maintenanceDayOfWeek: 4,
    maintenanceUtcHour: 1,
    intervalDays: 7,
    anchorMaintenanceDate: '2026-11-26',
    balancePatchNote: '星穹傳送門賽季約每 2 週輪替，一週年 v2.4 後以官方 NOA 公式公告與 NamuWiki 實裝文本為 T1 基準。',
    officialLinks: [
      { label: '官方繁中公告（StarSavior）', url: 'https://starsavior.com/tw/news', tier: 'T1' },
      { label: '巴哈姆特《星之救援者》哈啦板', url: 'https://forum.gamer.com.tw/B.php?bsn=81995', tier: 'T2' },
    ],
    recentChangelog: [
      {
        date: '2026-11-26',
        title: '11/26 (四) 例行維護與星穹稜鏡賽季 8 校準',
        impact: '確認偏愛魔女＋吉萊破韌軸與水著露娜後排攻爆反擊軸持續領跑 240% 頂分。',
      },
      {
        date: '2026-11-12',
        title: 'v2.4 一週年與官方 NOA 戰鬥公式基準公告',
        impact: '實裝偏愛魔女·亞瑟菈與吉萊，鎖定防禦獨立減傷與增傷／爆傷同池加法稀釋鐵律。',
      },
      {
        date: '2026-10-22',
        title: '韓／日／亞伺服器合併與賽拉實裝',
        impact: '聖鎧策略戰進入跨區全服競爭，賽拉 +50% 上級加攻成為 PVP 與單核軸核心。',
      },
    ],
  },
  {
    gameId: 'resonance',
    gameName: '雷索納斯（Resonance Solstice）',
    serverLabel: '台服（HaoPlay）',
    currentVersion: 'v8 定案｜BLACK SOULSⅡ 聯動',
    lastVerifiedDate: '2026-11-17',
    cadenceLabel: '雙週四／大型聯動更新（台服活動週期約 14 天）',
    maintenanceDayOfWeek: 4,
    maintenanceUtcHour: 2,
    intervalDays: 14,
    anchorMaintenanceDate: '2026-11-17',
    balancePatchNote: '台服每月常隨版本同步乘員平衡改動（如 2025 卡塔斯火焰重製），須以實機「卡牌設置／選擇操作」截圖 L1 優先覆寫舊文。',
    officialLinks: [
      { label: '日服維基 resonance.wikiru.jp', url: 'https://resonance.wikiru.jp/', tier: 'L2' },
      { label: 'Bilibili 雷索納斯 WIKI', url: 'https://wiki.biligame.com/resonance/', tier: 'L2' },
      { label: '台灣巴哈姆特《雷索納斯》哈啦板', url: 'https://forum.gamer.com.tw/B.php?bsn=73254', tier: 'L2' },
    ],
    recentChangelog: [
      {
        date: '2026-11-17',
        title: '《BLACK SOULSⅡ》聯動「箱庭內外」首日上線（v8 牌序定案）',
        impact: 'SSR「森林之外·小紅帽」實裝，確立 S1 自選唯一首選星花，並完成三隊三層自動戰鬥與衍生牌清查。',
      },
      {
        date: '2025-11-30',
        title: '台服乘員平衡改動與自訂權重介面定型',
        impact: '全面停用早期五色代碼邏輯，改採「卡牌設置＋權重排序＋單卡選擇操作」三層架構。',
      },
    ],
  },
  {
    gameId: 'epic-seven',
    gameName: '第七史詩（Epic Seven）',
    serverLabel: '亞服／國際服同步',
    currentVersion: '2026 秋季 RTA · 異界裝備環境',
    lastVerifiedDate: '2026-11-19',
    cadenceLabel: '每 3 週週四 11:00~17:00 (UTC+8) 例行維護｜每 8 週英雄平衡改動',
    maintenanceDayOfWeek: 4,
    maintenanceUtcHour: 3,
    intervalDays: 21,
    anchorMaintenanceDate: '2026-11-19',
    balancePatchNote: '英雄平衡預告於實裝前 2 週的週五發布；每次改動後需立即重新驗證 RTA BP 順位與神器觸發條件。',
    officialLinks: [
      { label: 'STOVE 第七史詩繁中官方公告', url: 'https://page.onstove.com/epicseven/tw', tier: 'T1' },
      { label: 'E7Calc 2.0 傷害與亂速計算站', url: 'https://e7calc.xyz/', tier: 'T1' },
      { label: '巴哈姆特《第七史詩》哈啦板', url: 'https://forum.gamer.com.tw/B.php?bsn=34880', tier: 'T2' },
    ],
    recentChangelog: [
      {
        date: '2026-11-19',
        title: '秋季 RTA 賽季末衝刺與 11 月例行維護',
        impact: '確認赫爾賽蒂環境下的低速高分裝與破滅套主流定位，同步異界之隙光譜核心體力優先序。',
      },
      {
        date: '2026-10-29',
        title: '10/29 (四) 維護與平衡調整校準',
        impact: '更新討伐中級／上級／地獄級／討伐異界與奧格武器庫、星座試煉 PVE 規劃。',
      },
    ],
  },
];
