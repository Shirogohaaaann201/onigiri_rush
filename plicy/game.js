/* =========================================================
 * 『おにぎり、発車します！』PLiCy経営版 ゲーム本体
 * 広告なし・オンライン通信なし・localStorage自動保存
 * 現在1〜3週目（基本営業／2個セット／海苔なし）を完全実装
 * 4週目以降は config.js / 拡張ポイントから順次追加可能
 * ========================================================= */
(() => {
  'use strict';

  const CONFIG = window.MGMT_CONFIG;
  const SoundFX = window.SoundFX;

  /* =========================================================
   * ユーティリティ
   * ========================================================= */
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function formatYen(n) {
    const val = Math.round(Number(n) || 0);
    return `${val.toLocaleString('ja-JP')}円`;
  }

  function formatSignedYen(n) {
    const val = Math.round(Number(n) || 0);
    if (val > 0) return `+${val.toLocaleString('ja-JP')}円`;
    if (val < 0) return `${val.toLocaleString('ja-JP')}円`;
    return '0円';
  }

  function formatSignedNum(n) {
    const val = Math.round(Number(n) || 0);
    if (val > 0) return `+${val}`;
    return String(val);
  }

  /* =========================================================
   * セーブデータ管理（localStorage）
   * ========================================================= */
  function createDefaultUpgrades() {
    const map = {};
    for (const u of CONFIG.UPGRADES) {
      map[u.id] = 0;
    }
    return map;
  }

  function createDefaultSave() {
    return {
      version: CONFIG.SAVE_VERSION,
      week: 1,
      day: 1,
      phase: 'morning', // morning | night | weekend
      cash: CONFIG.INITIAL_CASH,
      debt: CONFIG.INITIAL_DEBT,
      reputation: CONFIG.REPUTATION.initial,
      weekSales: 0,
      weekServed: 0,
      weekExpired: 0,
      totalSales: 0,
      totalServed: 0,
      totalExpired: 0,
      totalDays: 0,
      totalWaste: 0,
      cleared: false,
      clearedAtWeek: null,
      upgrades: createDefaultUpgrades(),
      settings: {
        excludedIngredient: null,
        backwaterOn: false,
      },
      seenTutorials: {
        week1: false,
        week2: false,
        week3: false,
        noriOffGuide: false,
      },
      lastDayReport: null,
      lastWeekReport: null,
    };
  }

  function sanitizeSave(raw) {
    const base = createDefaultSave();
    if (!raw || typeof raw !== 'object') return base;
    base.week = Math.max(1, Math.floor(Number(raw.week) || 1));
    base.day = clamp(Math.floor(Number(raw.day) || 1), 1, CONFIG.DAYS_PER_WEEK);
    base.phase = ['morning', 'night', 'weekend'].includes(raw.phase) ? raw.phase : 'morning';
    base.cash = Math.max(0, Math.floor(Number(raw.cash) || 0));
    base.debt = Math.max(0, Math.floor(Number.isFinite(Number(raw.debt)) ? Number(raw.debt) : CONFIG.INITIAL_DEBT));
    base.reputation = clamp(Math.floor(Number(raw.reputation) || 0), CONFIG.REPUTATION.min, CONFIG.REPUTATION.max);
    base.weekSales = Math.max(0, Math.floor(Number(raw.weekSales) || 0));
    base.weekServed = Math.max(0, Math.floor(Number(raw.weekServed) || 0));
    base.weekExpired = Math.max(0, Math.floor(Number(raw.weekExpired) || 0));
    base.totalSales = Math.max(0, Math.floor(Number(raw.totalSales) || 0));
    base.totalServed = Math.max(0, Math.floor(Number(raw.totalServed) || 0));
    base.totalExpired = Math.max(0, Math.floor(Number(raw.totalExpired) || 0));
    base.totalDays = Math.max(0, Math.floor(Number(raw.totalDays) || 0));
    base.totalWaste = Math.max(0, Math.floor(Number(raw.totalWaste) || 0));
    base.cleared = Boolean(raw.cleared);
    base.clearedAtWeek = raw.clearedAtWeek ? Math.max(1, Math.floor(Number(raw.clearedAtWeek))) : null;

    if (raw.upgrades && typeof raw.upgrades === 'object') {
      for (const u of CONFIG.UPGRADES) {
        const val = Math.floor(Number(raw.upgrades[u.id]) || 0);
        base.upgrades[u.id] = clamp(val, 0, u.prices.length);
      }
    }
    if (raw.settings && typeof raw.settings === 'object') {
      const ex = raw.settings.excludedIngredient;
      base.settings.excludedIngredient = (ex && CONFIG.INGREDIENTS[ex]) ? ex : null;
      base.settings.backwaterOn = Boolean(raw.settings.backwaterOn) && base.upgrades.backwater > 0;
    }
    if (raw.seenTutorials && typeof raw.seenTutorials === 'object') {
      base.seenTutorials.week1 = Boolean(raw.seenTutorials.week1);
      base.seenTutorials.week2 = Boolean(raw.seenTutorials.week2);
      base.seenTutorials.week3 = Boolean(raw.seenTutorials.week3);
      base.seenTutorials.noriOffGuide = Boolean(raw.seenTutorials.noriOffGuide);
    }
    if (raw.lastDayReport && typeof raw.lastDayReport === 'object') {
      base.lastDayReport = raw.lastDayReport;
    }
    if (raw.lastWeekReport && typeof raw.lastWeekReport === 'object') {
      base.lastWeekReport = raw.lastWeekReport;
    }
    if (base.phase === 'night' && !base.lastDayReport) base.phase = 'morning';
    if (base.phase === 'weekend' && !base.lastWeekReport) base.phase = 'morning';
    return base;
  }

  function loadSaveFromStorage() {
    try {
      const raw = window.localStorage.getItem(CONFIG.SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return sanitizeSave(parsed);
    } catch {
      return null;
    }
  }

  function persistSave() {
    if (!saveData) return;
    try {
      window.localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(saveData));
    } catch {
      // ストレージ無効環境でも進行を止めない
    }
    pulseSaveChip(dom.morningSaveChip);
    pulseSaveChip(dom.nightSaveChip);
  }

  function deleteSave() {
    try {
      window.localStorage.removeItem(CONFIG.SAVE_KEY);
    } catch {
      // ignore
    }
    saveData = null;
  }

  function pulseSaveChip(el) {
    if (!el) return;
    el.classList.remove('is-pulse');
    void el.offsetWidth;
    el.classList.add('is-pulse');
  }

  /* =========================================================
   * 経営パラメータ取得ヘルパー
   * ========================================================= */
  let saveData = loadSaveFromStorage();

  function getUpgradeDef(id) {
    return CONFIG.UPGRADES.find((u) => u.id === id) || null;
  }

  function getUpgradeLevel(id) {
    if (!saveData) return 0;
    return saveData.upgrades[id] || 0;
  }

  function getWeekTarget(week) {
    const idx = Math.min(CONFIG.WEEKLY_TARGETS.length - 1, Math.max(0, week - 1));
    return CONFIG.WEEKLY_TARGETS[idx];
  }

  function getWeekFeature(week = saveData ? saveData.week : 1) {
    const effectiveWeek = Math.min(CONFIG.IMPLEMENTED_UPTO_WEEK, Math.max(1, week));
    return CONFIG.WEEK_FEATURES[effectiveWeek] || CONFIG.WEEK_FEATURES[1];
  }

  function isDoubleEnabled() {
    return saveData ? saveData.week >= 2 : false;
  }

  function isNoriOffEnabled() {
    return saveData ? saveData.week >= 3 : false;
  }

  function getRepTier(rep = saveData ? saveData.reputation : 0) {
    const val = clamp(rep, CONFIG.REPUTATION.min, CONFIG.REPUTATION.max);
    for (const tier of CONFIG.REPUTATION.tiers) {
      if (val >= tier.min && val <= tier.max) return tier;
    }
    return CONFIG.REPUTATION.tiers[0];
  }

  function getNextRepTier(rep = saveData ? saveData.reputation : 0) {
    for (const tier of CONFIG.REPUTATION.tiers) {
      if (rep < tier.min) return tier;
    }
    return null;
  }

  function getBenchCount() {
    const extra = getUpgradeLevel('extra_bench') > 0 ? 1 : 0;
    const backwater = (getUpgradeLevel('backwater') > 0 && saveData?.settings?.backwaterOn) ? 1 : 0;
    return clamp(CONFIG.WORKBENCH.baseCount + extra - backwater, 2, CONFIG.WORKBENCH.maxCount);
  }

  function getRiceCookTime() {
    const lv = clamp(getUpgradeLevel('rice_speed'), 0, CONFIG.RICE.cookTimeByLevel.length - 1);
    return CONFIG.RICE.cookTimeByLevel[lv];
  }

  function getPatienceBonus() {
    const lv = clamp(getUpgradeLevel('patience'), 0, CONFIG.PATIENCE_BONUS_BY_LEVEL.length - 1);
    return CONFIG.PATIENCE_BONUS_BY_LEVEL[lv];
  }

  function getFreshWindow() {
    return getUpgradeLevel('warm_case') > 0
      ? CONFIG.SALES.warmCaseFreshWindow
      : CONFIG.SALES.defaultFreshWindow;
  }

  function getComboConfig() {
    const lv = clamp(getUpgradeLevel('combo_up'), 0, CONFIG.SALES.comboByLevel.length - 1);
    return CONFIG.SALES.comboByLevel[lv];
  }

  function getComboMultiplier(comboCount) {
    const cfg = getComboConfig();
    const steps = Math.floor(comboCount / cfg.stepEvery);
    const mult = 1 + steps * cfg.stepSize;
    return Math.min(cfg.maxMult, Math.round(mult * 10) / 10);
  }

  function hasStaffNori() {
    return getUpgradeLevel('staff_nori') > 0;
  }

  function hasPrepQueue() {
    return getUpgradeLevel('prep_queue') > 0;
  }

  function isBackwaterOn() {
    return getUpgradeLevel('backwater') > 0 && Boolean(saveData?.settings?.backwaterOn);
  }

  function getDailySupplyCost() {
    return CONFIG.COSTS.dailySupply;
  }

  function getDailyStaffCost() {
    return hasStaffNori() ? CONFIG.COSTS.staffDailyWage : 0;
  }

  function getDailyFixedCost() {
    return getDailySupplyCost() + getDailyStaffCost();
  }

  function isIngredientUnlocked(id) {
    const cfg = CONFIG.INGREDIENTS[id];
    if (!cfg) return false;
    if (cfg.implemented === false) return false;
    if (cfg.alwaysAvailable) return true;
    return cfg.unlockUpgrade ? getUpgradeLevel(cfg.unlockUpgrade) > 0 : false;
  }

  function getUnlockedIngredients() {
    return CONFIG.INGREDIENT_ORDER.filter((id) => isIngredientUnlocked(id));
  }

  function isIngredientExcluded(id) {
    if (!id || !CONFIG.INGREDIENTS[id]) return false;
    if (getUpgradeLevel('menu_filter') <= 0) return false;
    if (saveData?.settings?.excludedIngredient !== id) return false;
    // 最低3種類は必ず残す安全装置
    const unlocked = getUnlockedIngredients();
    return unlocked.length > CONFIG.MIN_ACTIVE_INGREDIENTS;
  }

  function getEffectiveIngredientPrice(id) {
    const cfg = CONFIG.INGREDIENTS[id];
    return cfg ? cfg.price : 300;
  }

  /* =========================================================
   * 営業ランタイム状態
   * ========================================================= */
  const gameState = {
    screen: 'start', // start | morning | countdown | playing | pause | ending | night | weekend | clear
    elapsed: 0,
    remaining: CONFIG.BUSINESS_DURATION,
    lastTimestamp: null,
    rafId: null,
    warned30: false,
    warned10: false,
    isFirstDayGuide: false,
    didPrepOnce: false,
    spawnedTotal: 0,
    nextCustomerId: 1,
    mood: 'normal',
    moodTimer: 0,
    phaseTimer: 0,
    countdownStep: 3,
    trainState: 'waiting',
    trainLivery: 'keihin',
    activeBenchCount: 3,
    nightTab: 'report',
    confirmCallback: null,
    clearAfterNight: false,
  };

  let customers = [null, null, null];
  let leavingCustomers = [null, null, null];
  let slotSpawnTimers = [0, 0, 0];
  let workbenches = createInitialWorkbenches();
  let riceState = createInitialRice();
  let prepState = createInitialPrep();

  const dayState = {
    sales: 0,
    servedCount: 0,
    customersServed: 0,
    expiredCount: 0,
    wasteCount: 0,
    wasteCost: 0,
    combo: 0,
    maxCombo: 0,
    missReasons: [],
    noriOffServedOnce: false,
  };

  function createInitialWorkbenches() {
    return Array.from({ length: CONFIG.WORKBENCH.maxCount }, () => ({
      state: 'empty', // empty | rolling | wait_nori | wrapping | serving_nori_off | stocked
      type: null,
      progress: 0,
      duration: 0,
      isFresh: false,
      stockedAt: 0,
      staffTimer: 0,
    }));
  }

  function createInitialRice() {
    return {
      count: CONFIG.RICE.initial,
      cooking: false,
      progress: 0,
      reserved: false,
    };
  }

  function createInitialPrep() {
    return {
      salmon: { stocks: [], cooking: false, progress: 0, reserved: false },
      tenmusu: { stocks: [], cooking: false, progress: 0, reserved: false },
      tunamayo: { stocks: [], cooking: false, progress: 0, reserved: false },
    };
  }

  /* =========================================================
   * DOM参照キャッシュ
   * ========================================================= */
  const dom = {
    app: document.getElementById('app'),
    okomeBadge: document.getElementById('okome-badge'),
    hudTimeBox: document.getElementById('hud-time-box'),
    hudDateLabel: document.getElementById('hud-date-label'),
    hudTime: document.getElementById('hud-time'),
    hudSales: document.getElementById('hud-sales'),
    hudSalesSub: document.getElementById('hud-sales-sub'),
    hudRepBox: document.getElementById('hud-rep-box'),
    hudRep: document.getElementById('hud-rep'),
    hudComboSub: document.getElementById('hud-combo-sub'),
    btnMute: document.getElementById('btn-mute'),
    muteIcon: document.getElementById('mute-icon'),
    btnPause: document.getElementById('btn-pause'),
    bannerToast: document.getElementById('banner-toast'),
    phaseBadge: document.getElementById('phase-badge'),
    stationStage: document.getElementById('station-stage'),
    cutinOverlay: document.getElementById('cutin-overlay'),
    calloutText: document.getElementById('callout-text'),
    workbenchesSection: document.getElementById('workbenches-section'),
    workbenchSectionTitle: document.getElementById('workbench-section-title'),
    workbenchesGrid: document.getElementById('workbenches-grid'),
    badgeStaffActive: document.getElementById('badge-staff-active'),
    badgeBackwaterActive: document.getElementById('badge-backwater-active'),
    ingredientsGrid: document.getElementById('ingredients-grid'),
    ingredientsSectionTitle: document.getElementById('ingredients-section-title'),

    /* オーバーレイ */
    screenStart: document.getElementById('screen-start'),
    screenMorning: document.getElementById('screen-morning'),
    screenNight: document.getElementById('screen-night'),
    screenWeekend: document.getElementById('screen-weekend'),
    screenClear: document.getElementById('screen-clear'),
    screenHowto: document.getElementById('screen-howto'),
    screenPause: document.getElementById('screen-pause'),
    screenConfirm: document.getElementById('screen-confirm'),

    /* タイトル */
    saveSummaryBox: document.getElementById('save-summary-box'),
    saveSummaryDate: document.getElementById('save-summary-date'),
    saveSummaryCash: document.getElementById('save-summary-cash'),
    saveSummaryDebt: document.getElementById('save-summary-debt'),
    saveSummaryRep: document.getElementById('save-summary-rep'),
    btnContinue: document.getElementById('btn-continue'),
    btnNewGame: document.getElementById('btn-new-game'),
    btnOpenHowto: document.getElementById('btn-open-howto'),
    btnResetSave: document.getElementById('btn-reset-save'),

    /* 朝画面 */
    morningDayTitle: document.getElementById('morning-day-title'),
    morningSaveChip: document.getElementById('morning-save-chip'),
    morningCash: document.getElementById('morning-cash'),
    morningDebt: document.getElementById('morning-debt'),
    morningRep: document.getElementById('morning-rep'),
    morningWeekSales: document.getElementById('morning-week-sales'),
    morningWeekFill: document.getElementById('morning-week-fill'),
    morningNewOp: document.getElementById('morning-new-op'),
    morningNewOpBody: document.getElementById('morning-new-op-body'),
    morningCustomerDesc: document.getElementById('morning-customer-desc'),
    morningRepEffect: document.getElementById('morning-rep-effect'),
    morningRepNext: document.getElementById('morning-rep-next'),
    morningFixedCost: document.getElementById('morning-fixed-cost'),
    morningEquipmentSummary: document.getElementById('morning-equipment-summary'),
    morningSettings: document.getElementById('morning-settings'),
    settingMenuFilter: document.getElementById('setting-menu-filter'),
    morningFilterChips: document.getElementById('morning-filter-chips'),
    settingBackwater: document.getElementById('setting-backwater'),
    morningBackwaterDetail: document.getElementById('morning-backwater-detail'),
    btnToggleBackwater: document.getElementById('btn-toggle-backwater'),
    btnOpenShop: document.getElementById('btn-open-shop'),
    btnMorningTitle: document.getElementById('btn-morning-title'),

    /* 夜画面 */
    nightDayTitle: document.getElementById('night-day-title'),
    nightSaveChip: document.getElementById('night-save-chip'),
    nightCash: document.getElementById('night-cash'),
    nightDebt: document.getElementById('night-debt'),
    nightRep: document.getElementById('night-rep'),
    nightTabs: Array.from(document.querySelectorAll('.night-tab')),
    nightPanels: {
      report: document.getElementById('night-panel-report'),
      shop: document.getElementById('night-panel-shop'),
      repay: document.getElementById('night-panel-repay'),
    },
    reportSales: document.getElementById('report-sales'),
    reportSupply: document.getElementById('report-supply'),
    reportStaffRow: document.getElementById('report-staff-row'),
    reportStaff: document.getElementById('report-staff'),
    reportWasteCount: document.getElementById('report-waste-count'),
    reportWaste: document.getElementById('report-waste'),
    reportReliefRow: document.getElementById('report-relief-row'),
    reportRelief: document.getElementById('report-relief'),
    reportNet: document.getElementById('report-net'),
    reportServed: document.getElementById('report-served'),
    reportExpired: document.getElementById('report-expired'),
    reportMaxCombo: document.getElementById('report-max-combo'),
    reportRepDelta: document.getElementById('report-rep-delta'),
    reportMissLogBox: document.getElementById('report-miss-log-box'),
    reportMissLog: document.getElementById('report-miss-log'),
    upgradeList: document.getElementById('upgrade-list'),
    repayProgressText: document.getElementById('repay-progress-text'),
    repayProgressFill: document.getElementById('repay-progress-fill'),
    repayBtns: Array.from(document.querySelectorAll('.repay-btn')),
    repayFeedback: document.getElementById('repay-feedback'),
    btnNightNext: document.getElementById('btn-night-next'),

    /* 週末画面 */
    weekendTitle: document.getElementById('weekend-title'),
    weekendGoalResult: document.getElementById('weekend-goal-result'),
    weekendGoalBadge: document.getElementById('weekend-goal-badge'),
    weekendGoalNums: document.getElementById('weekend-goal-nums'),
    weekendBonusLine: document.getElementById('weekend-bonus-line'),
    weekendSales: document.getElementById('weekend-sales'),
    weekendServed: document.getElementById('weekend-served'),
    weekendExpired: document.getElementById('weekend-expired'),
    weekendDebt: document.getElementById('weekend-debt'),
    weekendNextTitle: document.getElementById('weekend-next-title'),
    weekendNextDesc: document.getElementById('weekend-next-desc'),
    btnNextWeek: document.getElementById('btn-next-week'),

    /* クリア画面 */
    clearWeek: document.getElementById('clear-week'),
    clearDays: document.getElementById('clear-days'),
    clearSales: document.getElementById('clear-sales'),
    clearRep: document.getElementById('clear-rep'),
    btnClearContinue: document.getElementById('btn-clear-continue'),
    btnClearTitle: document.getElementById('btn-clear-title'),

    /* 遊び方 */
    howtoViewport: document.getElementById('howto-viewport'),
    howtoPageNum: document.getElementById('howto-page-num'),
    howtoPages: Array.from(document.querySelectorAll('.howto-page')),
    howtoDots: Array.from(document.querySelectorAll('.howto-dot')),
    btnHowtoPrev: document.getElementById('btn-howto-prev'),
    btnHowtoNext: document.getElementById('btn-howto-next'),
    btnHowtoClose: document.getElementById('btn-howto-close'),

    /* ポーズ・確認 */
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestartDay: document.getElementById('btn-pause-restart-day'),
    btnPauseTitle: document.getElementById('btn-pause-title'),
    confirmTitle: document.getElementById('confirm-title'),
    confirmMessage: document.getElementById('confirm-message'),
    btnConfirmOk: document.getElementById('btn-confirm-ok'),
    btnConfirmCancel: document.getElementById('btn-confirm-cancel'),

    /* 営業スロット */
    customerSlots: [0, 1, 2].map((i) => {
      const root = document.getElementById(`customer-slot-${i}`);
      const chips = Array.from(root.querySelectorAll('.order-chip')).map((chip) => ({
        root: chip,
        use: chip.querySelector('.order-icon use'),
        name: chip.querySelector('.order-name'),
      }));
      return {
        root,
        avatarUse: root.querySelector('.person-base'),
        chips,
        patienceFill: root.querySelector('.patience-fill'),
        patienceSec: root.querySelector('.patience-sec'),
        popupLayer: root.querySelector('.popup-layer'),
        countPill: root.querySelector('.order-count-pill'),
      };
    }),

    benches: [0, 1, 2, 3].map((i) => {
      const root = document.getElementById(`bench-slot-${i}`);
      return {
        root,
        main: root.querySelector('.bench-main'),
        noriOffBtn: root.querySelector('.bench-nori-off-btn'),
        trash: root.querySelector('.bench-trash'),
        use: root.querySelector('.bench-icon use'),
        name: root.querySelector('.bench-name'),
        action: root.querySelector('.bench-action'),
        progress: root.querySelector('.progress-fill'),
      };
    }),

    prepRice: {
      btn: document.getElementById('btn-prep-rice'),
      stockText: document.getElementById('rice-stock-text'),
      dots: Array.from(document.querySelectorAll('#rice-dots .dot')),
      actionText: document.getElementById('rice-action-text'),
      progress: document.getElementById('rice-progress'),
      reserveBadge: document.getElementById('rice-reserve-badge'),
    },

    prepItems: Object.fromEntries(CONFIG.PREP_INGREDIENTS.map((key) => [key, {
      btn: document.getElementById(`btn-prep-${key}`),
      stockText: document.getElementById(`${key}-stock-text`),
      freshSlots: Array.from(document.querySelectorAll(`#${key}-fresh-slots .fresh-slot`)).map((el) => ({
        root: el,
        fill: el.querySelector('.fresh-fill'),
      })),
      actionText: document.getElementById(`${key}-action-text`),
      progress: document.getElementById(`${key}-progress`),
      reserveBadge: document.getElementById(`${key}-reserve-badge`),
    }])),

    makeCols: Object.fromEntries(CONFIG.INGREDIENT_ORDER.map((key) => [key, document.getElementById(`ing-col-${key}`)])),

    makeBtns: Object.fromEntries(CONFIG.INGREDIENT_ORDER.map((key) => {
      const btn = document.getElementById(`btn-make-${key}`);
      return [key, {
        btn,
        action: document.getElementById(`make-action-${key}`),
        demand: document.getElementById(`demand-${key}`),
        price: document.getElementById(`price-${key}`),
        filterOverlay: btn.querySelector('.filter-off-overlay'),
      }];
    })),
  };

  /* =========================================================
   * 演出・トースト・電車カラー
   * ========================================================= */
  let toastTimer = null;

  function showToast(text, kind = 'info', durationMs = CONFIG.TOAST_HOLD_MS) {
    dom.bannerToast.textContent = text;
    dom.bannerToast.dataset.kind = kind;
    dom.bannerToast.classList.remove('is-pop');
    void dom.bannerToast.offsetWidth;
    dom.bannerToast.classList.add('is-pop');
    if (toastTimer) clearTimeout(toastTimer);
    if (durationMs > 0) {
      toastTimer = setTimeout(() => {
        if (gameState.screen === 'playing') {
          dom.bannerToast.textContent = getDefaultBannerText();
          dom.bannerToast.dataset.kind = 'info';
        }
      }, durationMs);
    }
  }

  function getDefaultBannerText() {
    if (gameState.remaining <= 10) return 'まもなく閉店！最後のお客さんをさばこう！';
    if (gameState.remaining <= 30) return '残り30秒！ラストスパート！';
    if (isNoriOffEnabled()) return '海苔なし注文は「海苔なし」ボタンで渡そう！';
    if (isDoubleEnabled()) return '×2セット注文は2個渡して満足！';
    return '注文を見て握ろう！できたては+100円！';
  }

  function pickTrainLivery(exclude = null) {
    if (exclude !== CONFIG.RARE_TRAIN_LIVERY && Math.random() < CONFIG.RARE_TRAIN_CHANCE) {
      return CONFIG.RARE_TRAIN_LIVERY;
    }
    const pool = CONFIG.TRAIN_LIVERIES.filter((id) => id !== exclude);
    const list = pool.length > 0 ? pool : CONFIG.TRAIN_LIVERIES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function applyTrainLivery(id) {
    gameState.trainLivery = id;
    dom.stationStage.dataset.livery = id;
  }

  function setTrainState(st) {
    gameState.trainState = st;
    dom.stationStage.dataset.train = st;
  }

  function showCallout(text, variant = 'count') {
    dom.calloutText.textContent = text;
    dom.cutinOverlay.dataset.variant = variant;
    dom.cutinOverlay.classList.remove('is-hidden');
    const band = dom.cutinOverlay.querySelector('.cutin-band');
    const burst = dom.cutinOverlay.querySelector('.cutin-burst-wrap');
    if (band) { band.style.animation = 'none'; void band.offsetWidth; band.style.animation = ''; }
    if (burst) { burst.style.animation = 'none'; void burst.offsetWidth; burst.style.animation = ''; }
  }

  function hideCallout() {
    dom.cutinOverlay.classList.add('is-hidden');
  }

  function setMood(mood, duration = CONFIG.MOOD_HOLD_SEC) {
    gameState.mood = mood;
    gameState.moodTimer = duration;
    dom.okomeBadge.dataset.mood = mood;
  }

  function pulseClass(el, cls, ms = 340) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  function spawnPopup(slotIdx, text, variant = 'good') {
    const slot = dom.customerSlots[slotIdx];
    if (!slot) return;
    const pop = document.createElement('div');
    pop.className = 'float-pop';
    if (variant === 'fresh') pop.classList.add('is-fresh');
    if (variant === 'bad') pop.classList.add('is-bad');
    slot.popupLayer.appendChild(pop);
    pop.textContent = text;
    setTimeout(() => pop.remove(), 1100);
  }

  /* =========================================================
   * 画面遷移
   * ========================================================= */
  function setScreen(screen) {
    gameState.screen = screen;
    dom.app.dataset.screen = screen;
    dom.screenStart.classList.toggle('is-hidden', screen !== 'start');
    dom.screenMorning.classList.toggle('is-hidden', screen !== 'morning');
    dom.screenNight.classList.toggle('is-hidden', screen !== 'night');
    dom.screenWeekend.classList.toggle('is-hidden', screen !== 'weekend');
    dom.screenClear.classList.toggle('is-hidden', screen !== 'clear');
    dom.screenPause.classList.toggle('is-hidden', screen !== 'pause');
  }

  function stopLoop() {
    if (gameState.rafId !== null) {
      window.cancelAnimationFrame(gameState.rafId);
      gameState.rafId = null;
    }
    SoundFX.stopBgm();
    gameState.lastTimestamp = null;
  }

  /* =========================================================
   * タイトル画面
   * ========================================================= */
  function renderStartScreen() {
    const hasSave = Boolean(saveData);
    dom.btnContinue.hidden = !hasSave;
    dom.saveSummaryBox.hidden = !hasSave;
    dom.btnResetSave.hidden = !hasSave;
    dom.btnNewGame.className = hasSave ? 'secondary-btn' : 'primary-btn';
    dom.btnNewGame.textContent = hasSave ? '最初からやり直す' : '開店する！';

    if (hasSave) {
      const dayLabel = CONFIG.DAY_NAMES[saveData.day - 1] || '';
      dom.saveSummaryDate.textContent = `第${saveData.week}週 ${saveData.day}日目（${dayLabel}）`;
      dom.saveSummaryCash.textContent = `所持金 ${formatYen(saveData.cash)}`;
      dom.saveSummaryDebt.textContent = saveData.debt > 0
        ? `残高 ${formatYen(saveData.debt)}`
        : '完済済み！';
      dom.saveSummaryRep.textContent = `評判 ${saveData.reputation}`;
    }
  }

  function openConfirm(title, message, okLabel, cb) {
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.textContent = message;
    dom.btnConfirmOk.textContent = okLabel;
    gameState.confirmCallback = cb;
    dom.screenConfirm.classList.remove('is-hidden');
  }

  function closeConfirm() {
    dom.screenConfirm.classList.add('is-hidden');
    gameState.confirmCallback = null;
  }

  /* =========================================================
   * 朝画面（開店準備）
   * ========================================================= */
  function getMorningNewOpBannerContent() {
    if (saveData.day !== 1) return null;
    if (saveData.week === 1) {
      return {
        head: '第1週・開店おめでとう！基本操作のおさらい',
        iconHtml: '🍙',
        text: 'お客さんの注文を見て具材をタップ → 作業台が光ったらタップして海苔を巻くと自動提供！鮭・天むすは上のボタンで先に仕込みます。',
      };
    }
    if (saveData.week === 2) {
      return {
        head: 'NEW! 今週から「2個セット注文」が登場！',
        iconHtml: '×2',
        text: '吹き出し右上に「×2」バッジが付いたお客さんは2個渡すと満足です（待ち時間+4秒）。夜の強化に「店員さん」「仕込み予約」「大盛り対応」も追加！',
      };
    }
    if (saveData.week === 3) {
      return {
        head: 'NEW! 今週から「海苔なし注文」が登場！',
        iconHtml: '<svg viewBox="0 0 24 24"><use href="#icon-nori-off"/></svg>',
        text: '赤い斜線アイコン＋「海苔なし」文字の注文は、作業台が光ったら下の「海苔なし」ボタンで渡しましょう！（店員さんは海苔なしを自動処理しません）',
      };
    }
    if (saveData.week === 4) {
      return {
        head: '先行ビルドのご案内（1〜3週目実装済み）',
        iconHtml: '★',
        text: 'このまま1〜3週目までのルールで営業を続けて、買い取り完済（180,000円）まで遊べます！特急客・焼きおにぎり・常連客・団体客は今後追加予定です。',
      };
    }
    return null;
  }

  function renderMorningScreen() {
    if (!saveData) return;
    const dayName = CONFIG.DAY_NAMES[saveData.day - 1] || '';
    dom.morningDayTitle.textContent = `第${saveData.week}週 ${saveData.day}日目（${dayName}）`;
    dom.morningCash.textContent = formatYen(saveData.cash);
    dom.morningDebt.textContent = saveData.debt > 0 ? formatYen(saveData.debt) : '完済！';
    dom.morningRep.textContent = String(saveData.reputation);

    const target = getWeekTarget(saveData.week);
    const pct = clamp((saveData.weekSales / target) * 100, 0, 100);
    dom.morningWeekSales.textContent = `${formatYen(saveData.weekSales)} / ${formatYen(target)}`;
    dom.morningWeekFill.style.width = `${pct.toFixed(1)}%`;

    // 新要素の初日説明バナー
    const newOp = getMorningNewOpBannerContent();
    if (newOp) {
      dom.morningNewOp.hidden = false;
      dom.morningNewOp.querySelector('.new-op-head').textContent = newOp.head;
      dom.morningNewOpBody.textContent = '';
      const icon = document.createElement('div');
      icon.className = 'new-op-icon';
      icon.innerHTML = newOp.iconHtml;
      const p = document.createElement('div');
      p.textContent = newOp.text;
      dom.morningNewOpBody.append(icon, p);
    } else {
      dom.morningNewOp.hidden = true;
    }

    // 今日の客層
    const features = ['基本4具材'];
    if (isIngredientUnlocked('tunamayo')) features[0] = '5具材（ツナマヨ込み）';
    const exId = saveData.settings.excludedIngredient;
    if (exId && isIngredientExcluded(exId)) {
      const exCfg = CONFIG.INGREDIENTS[exId];
      features.push(`${exCfg.name}休止中`);
    }
    if (isDoubleEnabled()) features.push('2個セットあり');
    if (isNoriOffEnabled()) features.push('海苔なしあり');
    dom.morningCustomerDesc.textContent = features.join(' ／ ');

    // 評判効果
    const tier = getRepTier(saveData.reputation);
    const nextTier = getNextRepTier(saveData.reputation);
    dom.morningRepEffect.textContent = `【${tier.label}】${tier.desc}`;
    dom.morningRepNext.textContent = nextTier
      ? `次段階：評判 ${nextTier.min} → ${nextTier.desc}`
      : '最高ランク到達！';

    // 固定費
    const supply = getDailySupplyCost();
    const staff = getDailyStaffCost();
    dom.morningFixedCost.textContent = staff > 0
      ? `仕入れ ${formatYen(supply)} ＋ 店員給料 ${formatYen(staff)} ＝ 計 ${formatYen(supply + staff)}`
      : `仕入れ ${formatYen(supply)}`;

    // 設備サマリー
    const eq = [`作業台${getBenchCount()}台`, `炊飯${getRiceCookTime().toFixed(1)}s`];
    if (getPatienceBonus() > 0) eq.push(`我慢+${getPatienceBonus()}s`);
    if (hasStaffNori()) eq.push('自動海苔巻き');
    if (hasPrepQueue()) eq.push('仕込み予約');
    if (getUpgradeLevel('warm_case') > 0) eq.push('できたて10s');
    if (isBackwaterOn()) eq.push('背水の陣ON');
    dom.morningEquipmentSummary.textContent = eq.join(' ／ ');

    // 朝の設定
    const hasFilter = getUpgradeLevel('menu_filter') > 0;
    const hasBackwater = getUpgradeLevel('backwater') > 0;
    dom.morningSettings.hidden = !(hasFilter || hasBackwater);
    dom.settingMenuFilter.hidden = !hasFilter;
    dom.settingBackwater.hidden = !hasBackwater;

    if (hasFilter) {
      dom.morningFilterChips.textContent = '';
      const noneBtn = document.createElement('button');
      noneBtn.type = 'button';
      noneBtn.className = `filter-chip-btn ${!saveData.settings.excludedIngredient ? 'is-active' : ''}`;
      noneBtn.textContent = '休止なし';
      noneBtn.addEventListener('click', () => {
        saveData.settings.excludedIngredient = null;
        persistSave();
        renderMorningScreen();
      });
      dom.morningFilterChips.appendChild(noneBtn);

      for (const id of getUnlockedIngredients()) {
        const cfg = CONFIG.INGREDIENTS[id];
        const excluded = saveData.settings.excludedIngredient === id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `filter-chip-btn ${excluded ? 'is-excluded' : ''}`;
        btn.textContent = excluded ? `${cfg.name}（休止中）` : cfg.name;
        btn.addEventListener('click', () => {
          saveData.settings.excludedIngredient = excluded ? null : id;
          persistSave();
          renderMorningScreen();
        });
        dom.morningFilterChips.appendChild(btn);
      }
    }

    if (hasBackwater) {
      const on = isBackwaterOn();
      const baseBenches = CONFIG.WORKBENCH.baseCount + (getUpgradeLevel('extra_bench') > 0 ? 1 : 0);
      dom.btnToggleBackwater.setAttribute('aria-pressed', String(on));
      dom.btnToggleBackwater.textContent = on ? 'ON' : 'OFF';
      dom.morningBackwaterDetail.textContent = on
        ? `現在ON：作業台${baseBenches - 1}台・売上 +30%`
        : `現在OFF：作業台${baseBenches}台・通常売上`;
    }
  }

  function showMorningScreen() {
    stopLoop();
    hideCallout();
    clearGuides();
    if (!saveData) saveData = createDefaultSave();
    saveData.phase = 'morning';
    persistSave();
    renderMorningScreen();
    setScreen('morning');
  }

  /* =========================================================
   * 営業準備・開始・ループ
   * ========================================================= */
  function syncBoardLayoutForRun() {
    const benchCount = getBenchCount();
    gameState.activeBenchCount = benchCount;
    dom.workbenchesGrid.dataset.count = String(benchCount);
    for (let i = 0; i < CONFIG.WORKBENCH.maxCount; i += 1) {
      dom.benches[i].root.hidden = i >= benchCount;
      dom.benches[i].root.classList.toggle('has-nori-off-mode', isNoriOffEnabled());
    }
    dom.badgeStaffActive.hidden = !hasStaffNori();
    dom.badgeBackwaterActive.hidden = !isBackwaterOn();
    dom.workbenchSectionTitle.textContent = isNoriOffEnabled()
      ? '作業台（海苔あり=上 ／ 海苔なし=下）'
      : '作業台（光ったら海苔を巻く）';

    // 具材列（ツナマヨ解放・メニュー絞り込み）
    const tunaUnlocked = isIngredientUnlocked('tunamayo');
    dom.makeCols.tunamayo.hidden = !tunaUnlocked;
    dom.ingredientsGrid.dataset.cols = tunaUnlocked ? '5' : '4';
    dom.ingredientsSectionTitle.textContent = tunaUnlocked
      ? '具材（鮭・天むす・ツナマヨは上で仕込み）'
      : '具材（鮭・天むすは上で仕込んで下で握る）';

    for (const id of CONFIG.INGREDIENT_ORDER) {
      const excluded = isIngredientExcluded(id);
      dom.makeCols[id].classList.toggle('is-filtered-off', excluded);
      if (dom.makeBtns[id].filterOverlay) {
        dom.makeBtns[id].filterOverlay.hidden = !excluded;
      }
      if (dom.makeBtns[id].price) {
        dom.makeBtns[id].price.textContent = `${getEffectiveIngredientPrice(id)}円`;
      }
    }
  }

  function resetDayRuntime() {
    gameState.elapsed = 0;
    gameState.remaining = CONFIG.BUSINESS_DURATION;
    gameState.lastTimestamp = null;
    gameState.warned30 = false;
    gameState.warned10 = false;
    gameState.didPrepOnce = false;
    gameState.isFirstDayGuide = saveData.week === 1 && saveData.day === 1;
    gameState.spawnedTotal = 0;
    gameState.nextCustomerId = 1;
    setMood('normal', 0);

    customers = [null, null, null];
    leavingCustomers = [null, null, null];
    slotSpawnTimers = [0.1, 1.35, 2.2];
    workbenches = createInitialWorkbenches();
    riceState = createInitialRice();
    prepState = createInitialPrep();

    dayState.sales = 0;
    dayState.servedCount = 0;
    dayState.customersServed = 0;
    dayState.expiredCount = 0;
    dayState.wasteCount = 0;
    dayState.wasteCost = 0;
    dayState.combo = 0;
    dayState.maxCombo = 0;
    dayState.missReasons = [];
    dayState.noriOffServedOnce = false;

    for (const s of dom.customerSlots) {
      s.popupLayer.textContent = '';
    }
    syncBoardLayoutForRun();
  }

  function startBusinessDay() {
    SoundFX.unlock();
    stopLoop();
    resetDayRuntime();
    gameState.phaseTimer = 0;
    gameState.countdownStep = 3;
    setScreen('countdown');

    setTrainState('waiting');
    const livery = pickTrainLivery(gameState.trainLivery);
    applyTrainLivery(livery);
    void dom.stationStage.offsetWidth;
    setTrainState('arriving');

    showCallout('3', 'count');
    SoundFX.playCountdownTick(3);
    showToast(`第${saveData.week}週 ${saveData.day}日目 開店準備！`, 'info', 0);
    renderFrame();
    gameState.rafId = window.requestAnimationFrame(gameLoop);
  }

  function pauseGame(reason = null) {
    if (gameState.screen !== 'playing') return;
    stopLoop();
    setScreen('pause');
    if (reason) showToast(reason, 'warn', 0);
  }

  function resumeGame() {
    if (gameState.screen !== 'pause') return;
    SoundFX.unlock();
    setScreen('playing');
    SoundFX.startBgm();
    showToast('営業再開！', 'good', 1200);
    gameState.lastTimestamp = performance.now();
    gameState.rafId = window.requestAnimationFrame(gameLoop);
  }

  function startEndingSequence() {
    gameState.phaseTimer = 0;
    clearGuides();
    SoundFX.stopBgm();
    setScreen('ending');
    if (gameState.trainState !== 'departing' && gameState.trainState !== 'waiting') {
      setTrainState('closing');
    }
    showCallout('閉店！', 'end');
    SoundFX.playDoorClose();
    showToast('本日の営業終了！夜の精算へ進みます', 'warn', 0);
  }

  function getCurrentPhase(elapsed = gameState.elapsed) {
    if (gameState.remaining <= 10 && gameState.screen !== 'countdown') {
      return CONFIG.PHASES[CONFIG.PHASES.length - 1];
    }
    for (let i = CONFIG.PHASES.length - 2; i >= 0; i -= 1) {
      if (elapsed >= CONFIG.PHASES[i].start) return CONFIG.PHASES[i];
    }
    return CONFIG.PHASES[0];
  }

  /* =========================================================
   * 仕込み（炊飯器・鮭・天むす・ツナマヨ＋仕込み予約）
   * ========================================================= */
  function startPrepRice() {
    if (gameState.screen !== 'playing') return;
    if (riceState.cooking) {
      if (hasPrepQueue()) {
        riceState.reserved = !riceState.reserved;
        SoundFX.playReserve();
        showToast(riceState.reserved ? '炊飯を1回予約しました！' : '炊飯の予約を解除しました', 'info', 1200);
        renderFrame();
        return;
      }
      pulseClass(dom.prepRice.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast('いま炊飯中です！', 'warn', 1200);
      return;
    }
    if (riceState.count >= CONFIG.RICE.max) {
      pulseClass(dom.prepRice.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast('ご飯はもう満タンです！', 'warn', 1200);
      return;
    }
    riceState.cooking = true;
    riceState.progress = 0;
    gameState.didPrepOnce = true;
    SoundFX.playRiceStart();
    showToast('炊飯スイッチオン！', 'good', 1300);
    renderFrame();
  }

  function startPrepIngredient(type, fromMakeFallback = false) {
    if (gameState.screen !== 'playing') return false;
    if (!isIngredientUnlocked(type) || isIngredientExcluded(type)) return false;
    const cfg = CONFIG.INGREDIENTS[type];
    const p = prepState[type];
    const ui = dom.prepItems[type];
    if (!cfg || !p || !cfg.needsPrep) return false;

    if (p.cooking) {
      if (hasPrepQueue() && !fromMakeFallback) {
        p.reserved = !p.reserved;
        SoundFX.playReserve();
        showToast(p.reserved ? `${cfg.name}の仕込みを予約しました！` : `${cfg.name}の予約を解除しました`, 'info', 1200);
        renderFrame();
        return true;
      }
      pulseClass(ui.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast(`${cfg.name}は仕込み中です！`, 'warn', 1200);
      return false;
    }
    if (p.stocks.length >= cfg.maxStock) {
      pulseClass(ui.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast(`${cfg.name}の在庫は満タンです！`, 'warn', 1200);
      return false;
    }

    p.cooking = true;
    p.progress = 0;
    gameState.didPrepOnce = true;
    SoundFX.playPrepStart();
    showToast(fromMakeFallback ? `在庫切れ！${cfg.name}を仕込み開始！` : `${cfg.name}の仕込み開始！`, 'good', 1300);
    renderFrame();
    return true;
  }

  function countFreshStocks(type) {
    const p = prepState[type];
    if (!p) return 0;
    const freshWin = getFreshWindow();
    return p.stocks.filter((t) => gameState.elapsed - t <= freshWin).length;
  }

  function consumePrepStock(type) {
    const p = prepState[type];
    if (!p || p.stocks.length === 0) return { ok: false, isFresh: false };
    const freshWin = getFreshWindow();
    const freshIdx = p.stocks.findIndex((t) => gameState.elapsed - t <= freshWin);
    if (freshIdx !== -1) {
      p.stocks.splice(freshIdx, 1);
      return { ok: true, isFresh: true };
    }
    p.stocks.shift();
    return { ok: true, isFresh: false };
  }

  /* =========================================================
   * 握る・海苔を巻く・海苔なしで渡す・廃棄
   * ========================================================= */
  function findEmptyBenchIndex() {
    for (let i = 0; i < gameState.activeBenchCount; i += 1) {
      if (workbenches[i].state === 'empty') return i;
    }
    return -1;
  }

  function handleMakeButton(type) {
    if (gameState.screen !== 'playing') return;
    if (!isIngredientUnlocked(type) || isIngredientExcluded(type)) return;
    const cfg = CONFIG.INGREDIENTS[type];

    if (cfg.needsPrep && prepState[type].stocks.length === 0) {
      startPrepIngredient(type, true);
      return;
    }

    if (riceState.count <= 0) {
      pulseClass(dom.makeBtns[type].btn, 'is-error-flash', 300);
      pulseClass(dom.prepRice.btn, 'is-error-flash', 320);
      SoundFX.playError();
      setMood('panic', 0.9);
      showToast('ご飯切れ！炊飯器を押そう！', 'error', 1600);
      return;
    }

    const emptyIdx = findEmptyBenchIndex();
    if (emptyIdx === -1) {
      pulseClass(dom.makeBtns[type].btn, 'is-error-flash', 300);
      pulseClass(dom.workbenchesSection, 'is-full-flash', 320);
      SoundFX.playError();
      setMood('panic', 0.9);
      showToast('作業台がいっぱいです！', 'error', 1600);
      return;
    }

    let isFresh = false;
    if (cfg.needsPrep) {
      const consumed = consumePrepStock(type);
      if (!consumed.ok) return;
      isFresh = consumed.isFresh;
    }
    riceState.count -= 1;

    const bench = workbenches[emptyIdx];
    bench.state = 'rolling';
    bench.type = type;
    bench.progress = 0;
    bench.duration = CONFIG.WORKBENCH.rollTime;
    bench.isFresh = isFresh;
    bench.stockedAt = 0;
    bench.staffTimer = 0;

    SoundFX.playRollStart();
    if (isFresh) showToast(`できたて${cfg.name}を握り開始！（+100円チャンス）`, 'good', 1200);
    renderFrame();
  }

  function handleBenchTap(idx) {
    if (gameState.screen !== 'playing') return;
    if (idx >= gameState.activeBenchCount) return;
    const bench = workbenches[idx];
    if (!bench) return;

    if (bench.state === 'wait_nori') {
      bench.state = 'wrapping';
      bench.progress = 0;
      bench.duration = CONFIG.WORKBENCH.wrapTime;
      bench.staffTimer = 0;
      SoundFX.playWrapStart();
      renderFrame();
    } else if (bench.state === 'stocked') {
      const cfg = CONFIG.INGREDIENTS[bench.type];
      showToast(`${cfg.name}（海苔あり）を作り置き中`, 'info', 1300);
    }
  }

  function handleBenchNoriOff(idx, event) {
    event.stopPropagation();
    if (gameState.screen !== 'playing') return;
    if (!isNoriOffEnabled() || idx >= gameState.activeBenchCount) return;
    const bench = workbenches[idx];
    if (!bench || bench.state !== 'wait_nori') {
      showToast('握り終わってから「海苔なし」を押そう！', 'info', 1300);
      return;
    }
    const target = findBestCustomerFor(bench.type, true);
    if (!target) {
      const cfg = CONFIG.INGREDIENTS[bench.type];
      SoundFX.playError();
      showToast(`今、${cfg.name}の海苔なし注文はありません`, 'warn', 1400);
      return;
    }
    bench.state = 'serving_nori_off';
    bench.progress = 0;
    bench.duration = CONFIG.WORKBENCH.noriOffServeTime;
    bench.staffTimer = 0;
    SoundFX.playNoriOffStart();
    renderFrame();
  }

  function handleBenchDiscard(idx, event) {
    event.stopPropagation();
    if (gameState.screen !== 'playing') return;
    if (idx >= gameState.activeBenchCount) return;
    const bench = workbenches[idx];
    if (!bench) return;
    if (bench.state !== 'rolling' && bench.state !== 'wait_nori' && bench.state !== 'stocked') {
      return;
    }
    const cfg = CONFIG.INGREDIENTS[bench.type];
    const oldName = cfg ? cfg.name : 'おにぎり';
    bench.state = 'empty';
    bench.type = null;
    bench.progress = 0;
    bench.duration = 0;
    bench.isFresh = false;
    bench.stockedAt = 0;
    bench.staffTimer = 0;

    dayState.wasteCount += 1;
    dayState.wasteCost += CONFIG.COSTS.wastePerItem;
    dayState.combo = 0;

    SoundFX.playDiscard();
    setMood('shock', 0.85);
    showToast(`${oldName}を廃棄（ロス ${formatYen(CONFIG.COSTS.wastePerItem)}・コンボ0）`, 'error', 1800);
    renderFrame();
  }

  /* =========================================================
   * 提供・売上計算・作り置き
   * ========================================================= */
  function findBestCustomerFor(type, noriOff = false) {
    let best = null;
    for (let s = 0; s < customers.length; s += 1) {
      const c = customers[s];
      if (!c) continue;
      const itemIdx = c.items.findIndex(
        (it) => !it.served && it.type === type && Boolean(it.noriOff) === Boolean(noriOff)
      );
      if (itemIdx === -1) continue;
      if (!best || c.timeLeft < best.timeLeft) {
        best = { slot: s, itemIdx, timeLeft: c.timeLeft };
      }
    }
    return best;
  }

  function hasPendingNoriOffFor(type) {
    return Boolean(findBestCustomerFor(type, true));
  }

  function hasPendingNoriOnFor(type) {
    return Boolean(findBestCustomerFor(type, false));
  }

  function calculateSalePrice(type, customer, isFresh, fromStock) {
    const base = getEffectiveIngredientPrice(type);
    const freshBonus = (isFresh && !fromStock) ? CONFIG.SALES.freshBonus : 0;
    const isDouble = customer.items.length >= 2;
    const largeSetBonus = (isDouble && getUpgradeLevel('large_set') > 0)
      ? Math.round(base * CONFIG.SALES.largeSetBonusRate)
      : 0;
    const comboMult = getComboMultiplier(dayState.combo);
    const backwaterMult = isBackwaterOn() ? (1 + CONFIG.SALES.backwaterBonusRate) : 1;
    return Math.round((base + freshBonus + largeSetBonus) * comboMult * backwaterMult);
  }

  function serveToCustomer(slotIdx, itemIdx, type, noriOff, isFresh, fromStock) {
    const c = customers[slotIdx];
    if (!c) return false;
    const item = c.items[itemIdx];
    if (!item || item.served) return false;

    const gained = calculateSalePrice(type, c, isFresh, fromStock);
    item.served = true;
    dayState.sales += gained;
    dayState.servedCount += 1;
    dayState.combo += 1;
    if (dayState.combo > dayState.maxCombo) dayState.maxCombo = dayState.combo;
    if (noriOff) dayState.noriOffServedOnce = true;

    SoundFX.playServe(dayState.combo, isFresh && !fromStock);
    setMood('happy', 0.7);
    pulseClass(dom.customerSlots[slotIdx].root, 'is-served-flash', 300);
    pulseClass(dom.hudRepBox, 'hud-combo-bump', 220);

    const tag = noriOff ? '海苔なし ' : (isFresh && !fromStock) ? 'できたて ' : fromStock ? '即提供 ' : '';
    spawnPopup(slotIdx, `${tag}+${formatYen(gained)}`, (isFresh && !fromStock) ? 'fresh' : 'good');

    if (c.items.every((it) => it.served)) {
      customers[slotIdx] = null;
      dayState.customersServed += 1;
      slotSpawnTimers[slotIdx] = getScaledSpawnDelay();
    }
    return true;
  }

  function completeWrapping(benchIdx) {
    const bench = workbenches[benchIdx];
    const type = bench.type;
    const target = findBestCustomerFor(type, false);
    if (target && serveToCustomer(target.slot, target.itemIdx, type, false, bench.isFresh, false)) {
      resetBench(bench);
      return;
    }
    // 該当の海苔あり客がいなければ作り置きとして保持
    bench.state = 'stocked';
    bench.progress = 1;
    bench.duration = 0;
    bench.isFresh = false;
    bench.stockedAt = gameState.elapsed;
    bench.staffTimer = 0;
    showToast(`${CONFIG.INGREDIENTS[type].name}を作り置き（注文が来たら自動提供）`, 'info', 1400);
  }

  function completeNoriOffServe(benchIdx) {
    const bench = workbenches[benchIdx];
    const type = bench.type;
    const target = findBestCustomerFor(type, true);
    if (target && serveToCustomer(target.slot, target.itemIdx, type, true, bench.isFresh, false)) {
      resetBench(bench);
      return;
    }
    // 渡す直前に客が帰った場合は待機状態に戻す（勝手に海苔ありにしない）
    bench.state = 'wait_nori';
    bench.progress = 1;
    bench.duration = 0;
    bench.staffTimer = 0;
    showToast(`${CONFIG.INGREDIENTS[type].name}の海苔なし客は発車しました`, 'warn', 1400);
  }

  function resetBench(b) {
    b.state = 'empty';
    b.type = null;
    b.progress = 0;
    b.duration = 0;
    b.isFresh = false;
    b.stockedAt = 0;
    b.staffTimer = 0;
  }

  function tryAutoServeStocked() {
    const list = [];
    for (let i = 0; i < gameState.activeBenchCount; i += 1) {
      if (workbenches[i].state === 'stocked') list.push({ idx: i, b: workbenches[i] });
    }
    list.sort((a, b) => a.b.stockedAt - b.b.stockedAt);
    for (const { b } of list) {
      const target = findBestCustomerFor(b.type, false);
      if (!target) continue;
      if (serveToCustomer(target.slot, target.itemIdx, b.type, false, false, true)) {
        resetBench(b);
      }
    }
  }

  /* =========================================================
   * 客生成・失敗理由診断
   * ========================================================= */
  function getScaledSpawnDelay() {
    const phase = getCurrentPhase();
    const tier = getRepTier(saveData.reputation);
    return Math.max(0.45, phase.spawnDelay / tier.spawnScale);
  }

  function countActivePendingOrders(type) {
    let count = 0;
    for (const c of customers) {
      if (!c) continue;
      for (const it of c.items) {
        if (!it.served && it.type === type) count += 1;
      }
    }
    return count;
  }

  function getOrderCandidates({ allowPrep = true } = {}) {
    let keys = getUnlockedIngredients().filter((id) => !isIngredientExcluded(id));
    if (keys.length === 0) keys = ['ume', 'konbu'];

    if (!allowPrep) {
      const instant = keys.filter((k) => !CONFIG.INGREDIENTS[k].needsPrep);
      return instant.length > 0 ? instant : ['ume', 'konbu'];
    }

    if (
      gameState.remaining <= CONFIG.TENMUSU_END_GUARD_TIME &&
      prepState.tenmusu.stocks.length === 0 &&
      !prepState.tenmusu.cooking
    ) {
      keys = keys.filter((k) => k !== 'tenmusu');
    }

    for (const pKey of CONFIG.PREP_INGREDIENTS) {
      if (countActivePendingOrders(pKey) >= CONFIG.MAX_SAME_PREP_ORDERS) {
        keys = keys.filter((k) => k !== pKey);
      }
    }

    return keys.length > 0 ? keys : ['ume', 'konbu'];
  }

  function pickWeightedIngredient(candidates) {
    const tier = getRepTier(saveData.reputation);
    const weights = candidates.map((k) => {
      const cfg = CONFIG.INGREDIENTS[k];
      return cfg.weight + (cfg.isHighPrice ? tier.highPriceBonusWeight : 0);
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < candidates.length; i += 1) {
      r -= weights[i];
      if (r <= 0) return candidates[i];
    }
    return candidates[0];
  }

  function spawnCustomer(slotIdx) {
    const phase = getCurrentPhase();
    const feat = getWeekFeature(saveData.week);
    gameState.spawnedTotal += 1;

    const items = [];
    if (gameState.isFirstDayGuide && gameState.spawnedTotal === 1) {
      items.push({ type: 'ume', served: false, noriOff: false });
    } else if (gameState.isFirstDayGuide && gameState.spawnedTotal === 2) {
      items.push({ type: 'salmon', served: false, noriOff: false });
    } else {
      const firstType = pickWeightedIngredient(getOrderCandidates({ allowPrep: true }));
      items.push({ type: firstType, served: false, noriOff: false });

      if (isDoubleEnabled() && Math.random() < feat.doubleChance) {
        const allowSecondPrep = !CONFIG.INGREDIENTS[firstType].needsPrep;
        const secondType = pickWeightedIngredient(getOrderCandidates({ allowPrep: allowSecondPrep }));
        items.push({ type: secondType, served: false, noriOff: false });
      }
    }

    // 3週目初日の最初の客は分かりやすく海苔なしにする
    const forceFirstNoriOff = isNoriOffEnabled() && saveData.day === 1 && !saveData.seenTutorials.noriOffGuide && gameState.spawnedTotal === 1;
    if (isNoriOffEnabled() && (forceFirstNoriOff || Math.random() < feat.noriOffChance)) {
      const targetIdx = items.length === 2 ? (Math.random() < 0.5 ? 0 : 1) : 0;
      items[targetIdx].noriOff = true;
    }

    const jitter = (Math.random() * 2 - 1) * phase.patienceJitter;
    let maxTime = Math.max(9, phase.patienceBase + getPatienceBonus() + jitter);
    if (items.length === 2) maxTime += CONFIG.DOUBLE_ORDER_PATIENCE_BONUS;
    if (items.some((it) => it.noriOff)) maxTime += CONFIG.NORI_OFF_PATIENCE_BONUS;

    const usedAvatars = new Set(customers.filter(Boolean).map((c) => c.avatarId));
    const pool = [];
    for (let a = 0; a < CONFIG.CUSTOMER_AVATAR_COUNT; a += 1) {
      if (!usedAvatars.has(a)) pool.push(a);
    }
    const avatarPool = pool.length > 0 ? pool : [0, 1, 2, 3];
    const avatarId = avatarPool[Math.floor(Math.random() * avatarPool.length)];

    const activeTempers = customers.filter(Boolean).map((c) => c.temper);
    const angryCount = activeTempers.filter((t) => t === 'angry').length;
    const flusteredCount = activeTempers.filter((t) => t === 'flustered').length;
    const temper = angryCount > flusteredCount ? 'flustered' : flusteredCount > angryCount ? 'angry' : (Math.random() < 0.5 ? 'angry' : 'flustered');

    customers[slotIdx] = {
      id: (gameState.nextCustomerId += 1),
      avatarId,
      temper,
      items,
      maxTime,
      timeLeft: maxTime,
      dangerWarned: false,
    };

    tryAutoServeStocked();
  }

  function diagnoseExpireReason(customer) {
    const pending = customer.items.filter((it) => !it.served);
    const alreadyServed = customer.items.some((it) => it.served);
    const primary = pending[0] || customer.items[0];
    const cfg = CONFIG.INGREDIENTS[primary.type];
    const activeBenches = workbenches.slice(0, gameState.activeBenchCount);

    // 1. 仕込み待ち
    for (const it of pending) {
      const c = CONFIG.INGREDIENTS[it.type];
      const onBench = activeBenches.some((b) => b.type === it.type);
      if (c.needsPrep && prepState[it.type].stocks.length === 0 && !onBench) {
        return `${c.name}の仕込み待ちで発車`;
      }
    }

    // 2. 海苔待ち放置（海苔なし / 海苔あり）
    for (const it of pending) {
      const c = CONFIG.INGREDIENTS[it.type];
      const waitBench = activeBenches.find((b) => b.state === 'wait_nori' && b.type === it.type);
      if (waitBench) {
        return it.noriOff
          ? `${c.name}の海苔なし渡し忘れで発車`
          : `${c.name}の海苔巻き待ちで発車`;
      }
    }

    // 3. ご飯切れ
    const hasPendingOnBench = activeBenches.some((b) => pending.some((it) => it.type === b.type));
    if (riceState.count <= 0 && !hasPendingOnBench) {
      return 'ご飯切れで発車';
    }

    // 4. 作業台満杯
    if (findEmptyBenchIndex() === -1 && !hasPendingOnBench) {
      return '作業台がいっぱいで発車';
    }

    // 5. 調理途中
    if (activeBenches.some((b) => (b.state === 'rolling' || b.state === 'wrapping' || b.state === 'serving_nori_off') && b.type === primary.type)) {
      return `${cfg.name}の調理が間に合わず発車`;
    }

    if (alreadyServed) {
      return `残り${cfg.name}が間に合わず発車`;
    }
    return `${cfg.name}が間に合わず発車`;
  }

  function expireCustomer(slotIdx) {
    const expired = customers[slotIdx];
    customers[slotIdx] = null;
    if (!expired) return;

    const reason = diagnoseExpireReason(expired);
    leavingCustomers[slotIdx] = {
      avatarId: expired.avatarId,
      temper: expired.temper,
      timer: CONFIG.EXPIRE_LEAVE_SEC,
    };
    slotSpawnTimers[slotIdx] = Math.max(getScaledSpawnDelay(), CONFIG.EXPIRE_LEAVE_SEC + 0.25);

    dayState.expiredCount += 1;
    dayState.combo = 0;
    dayState.missReasons.push(reason);

    SoundFX.playExpire();
    setMood('shock', 1.1);
    spawnPopup(slotIdx, reason, 'bad');
    showToast(`【逃した理由】${reason}（評判-3）`, 'error', 2600);
  }

  /* =========================================================
   * 更新ループ
   * ========================================================= */
  function stepCountdown(dt) {
    gameState.phaseTimer += dt;
    const stepDur = CONFIG.COUNTDOWN_STEP_SEC;
    const goEnd = stepDur * 3 + CONFIG.COUNTDOWN_GO_SEC;

    if (gameState.countdownStep === 3 && gameState.phaseTimer >= stepDur) {
      gameState.countdownStep = 2;
      showCallout('2', 'count');
      SoundFX.playCountdownTick(2);
    } else if (gameState.countdownStep === 2 && gameState.phaseTimer >= stepDur * 2) {
      gameState.countdownStep = 1;
      showCallout('1', 'count');
      SoundFX.playCountdownTick(1);
    } else if (gameState.countdownStep === 1 && gameState.phaseTimer >= stepDur * 3) {
      gameState.countdownStep = 0;
      setTrainState('open');
      showCallout('開店！', 'go');
      SoundFX.playCountdownTick(0);
      showToast(getDefaultBannerText(), 'good', 2200);
    } else if (gameState.phaseTimer >= goEnd) {
      hideCallout();
      setScreen('playing');
      SoundFX.startBgm();
      spawnCustomer(0);
    }
  }

  function stepSimulation(dt) {
    gameState.elapsed += dt;
    gameState.remaining = Math.max(0, CONFIG.BUSINESS_DURATION - gameState.elapsed);

    for (let s = 0; s < leavingCustomers.length; s += 1) {
      if (!leavingCustomers[s]) continue;
      leavingCustomers[s].timer -= dt;
      if (leavingCustomers[s].timer <= 0) leavingCustomers[s] = null;
    }

    const tempoLevel = gameState.remaining <= 10 ? 2 : gameState.remaining <= 30 ? 1 : 0;
    SoundFX.setBgmTempoLevel(tempoLevel);

    if (!gameState.warned30 && gameState.remaining <= CONFIG.WARNINGS.rushAtRemaining) {
      gameState.warned30 = true;
      SoundFX.playBell(false);
      showToast('♪ 残り30秒！ラストスパート！', 'rush', 2400);
      setMood('panic', 1.1);
    }
    if (!gameState.warned10 && gameState.remaining <= CONFIG.WARNINGS.finalAtRemaining) {
      gameState.warned10 = true;
      SoundFX.playBell(true);
      setTrainState('closing-soon');
      showToast('♪ まもなく閉店！最後の一押し！', 'rush', 2400);
      setMood('panic', 1.4);
    }
    if (gameState.remaining <= 0) {
      startEndingSequence();
      return;
    }

    if (gameState.moodTimer > 0) {
      gameState.moodTimer -= dt;
      if (gameState.moodTimer <= 0) {
        const hasDanger = customers.some((c) => c && c.timeLeft <= CONFIG.WARNINGS.customerDangerSec);
        gameState.mood = hasDanger ? 'panic' : 'normal';
        dom.okomeBadge.dataset.mood = gameState.mood;
      }
    }

    // 炊飯器進行＋予約自動開始
    if (riceState.cooking) {
      riceState.progress += dt;
      const cookTime = getRiceCookTime();
      if (riceState.progress >= cookTime) {
        riceState.cooking = false;
        riceState.progress = 0;
        riceState.count = Math.min(CONFIG.RICE.max, riceState.count + CONFIG.RICE.cookYield);
        SoundFX.playRiceDone();
        pulseClass(dom.prepRice.btn, 'is-done-flash', 360);
        if (riceState.reserved && riceState.count < CONFIG.RICE.max) {
          riceState.reserved = false;
          riceState.cooking = true;
          showToast('ご飯が炊けた！予約分を自動炊飯開始！', 'good', 1500);
        } else {
          riceState.reserved = false;
          showToast('ホカホカご飯、炊きあがりっ！', 'good', 1300);
        }
      }
    }

    // 仕込み具材進行＋予約自動開始
    for (const type of CONFIG.PREP_INGREDIENTS) {
      if (!isIngredientUnlocked(type)) continue;
      const p = prepState[type];
      const cfg = CONFIG.INGREDIENTS[type];
      if (!p.cooking) continue;
      p.progress += dt;
      if (p.progress >= cfg.prepTime) {
        p.cooking = false;
        p.progress = 0;
        if (p.stocks.length < cfg.maxStock) p.stocks.push(gameState.elapsed);
        SoundFX.playPrepDone();
        pulseClass(dom.prepItems[type].btn, 'is-done-flash', 360);
        if (p.reserved && p.stocks.length < cfg.maxStock) {
          p.reserved = false;
          p.cooking = true;
          showToast(`${cfg.name}完了！予約分を自動スタート！`, 'good', 1500);
        } else {
          p.reserved = false;
          showToast(`${cfg.name}の仕込み完了！今ができたて！`, 'good', 1500);
        }
      }
    }

    // 作業台進行＋店員さん（海苔あり自動巻き）
    const staffEnabled = hasStaffNori();
    for (let i = 0; i < gameState.activeBenchCount; i += 1) {
      const b = workbenches[i];
      if (b.state === 'rolling') {
        b.progress += dt;
        if (b.progress >= b.duration) {
          b.state = 'wait_nori';
          b.progress = 1;
          b.duration = 0;
          b.staffTimer = 0;
          SoundFX.playWaitNori();
        }
      } else if (b.state === 'wait_nori') {
        if (staffEnabled && hasPendingNoriOnFor(b.type)) {
          b.staffTimer += dt;
          if (b.staffTimer >= CONFIG.WORKBENCH.staffAutoWrapDelay) {
            b.state = 'wrapping';
            b.progress = 0;
            b.duration = CONFIG.WORKBENCH.wrapTime;
            b.staffTimer = 0;
            SoundFX.playWrapStart();
          }
        } else {
          b.staffTimer = 0;
        }
      } else if (b.state === 'wrapping') {
        b.progress += dt;
        if (b.progress >= b.duration) {
          completeWrapping(i);
        }
      } else if (b.state === 'serving_nori_off') {
        b.progress += dt;
        if (b.progress >= b.duration) {
          completeNoriOffServe(i);
        }
      }
    }

    // 客の待ち時間更新
    for (let s = 0; s < customers.length; s += 1) {
      const c = customers[s];
      if (!c) continue;
      c.timeLeft -= dt;
      if (c.timeLeft <= CONFIG.WARNINGS.customerDangerSec && !c.dangerWarned) {
        c.dangerWarned = true;
        if (gameState.mood === 'normal') setMood('panic', 1.1);
      }
      if (c.timeLeft <= 0) expireCustomer(s);
    }

    // 客の補充
    const phase = getCurrentPhase();
    let activeCount = customers.filter(Boolean).length;
    if (activeCount === 0) {
      let minIdx = -1;
      for (let s = 0; s < CONFIG.CUSTOMER_SLOTS; s += 1) {
        if (leavingCustomers[s]) continue;
        if (minIdx === -1 || slotSpawnTimers[s] < slotSpawnTimers[minIdx]) minIdx = s;
      }
      if (minIdx !== -1) {
        slotSpawnTimers[minIdx] = Math.min(slotSpawnTimers[minIdx], CONFIG.EMPTY_BOARD_SPAWN_DELAY);
      }
    }
    for (let s = 0; s < CONFIG.CUSTOMER_SLOTS; s += 1) {
      if (customers[s] || leavingCustomers[s]) continue;
      if (slotSpawnTimers[s] > 0) slotSpawnTimers[s] = Math.max(0, slotSpawnTimers[s] - dt);
      if (activeCount < phase.maxCustomers && slotSpawnTimers[s] <= 0) {
        spawnCustomer(s);
        activeCount += 1;
      }
    }

    if (
      gameState.isFirstDayGuide &&
      ((dayState.servedCount >= 2 && gameState.didPrepOnce) || gameState.elapsed >= 30)
    ) {
      gameState.isFirstDayGuide = false;
    }
  }

  function stepEnding(dt) {
    gameState.phaseTimer += dt;
    if (gameState.trainState === 'closing' && gameState.phaseTimer >= CONFIG.ENDING_CLOSE_SEC) {
      setTrainState('departing');
      customers = [null, null, null];
    }
    if (gameState.phaseTimer >= CONFIG.ENDING_CLOSE_SEC + CONFIG.ENDING_DEPART_SEC) {
      hideCallout();
      finishBusinessDay();
    }
  }

  function gameLoop(timestamp) {
    if (!['playing', 'countdown', 'ending'].includes(gameState.screen)) {
      gameState.rafId = null;
      return;
    }
    if (gameState.lastTimestamp === null) gameState.lastTimestamp = timestamp;
    const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
    gameState.lastTimestamp = timestamp;
    const dt = Math.min(CONFIG.MAX_DT, Math.max(0, rawDt));

    if (gameState.screen === 'countdown') stepCountdown(dt);
    else if (gameState.screen === 'playing') stepSimulation(dt);
    else if (gameState.screen === 'ending') stepEnding(dt);

    renderFrame();
    if (['playing', 'countdown', 'ending'].includes(gameState.screen)) {
      gameState.rafId = window.requestAnimationFrame(gameLoop);
    } else {
      gameState.rafId = null;
    }
  }

  /* =========================================================
   * 描画（営業フレーム）
   * ========================================================= */
  function clearGuides() {
    for (const b of dom.benches) {
      b.root.classList.remove('is-guided', 'is-guided-nori-off');
    }
    for (const key of CONFIG.INGREDIENT_ORDER) dom.makeBtns[key].btn.classList.remove('is-guided');
    dom.prepRice.btn.classList.remove('is-guided');
    for (const key of CONFIG.PREP_INGREDIENTS) dom.prepItems[key].btn.classList.remove('is-guided');
  }

  function updateGuides() {
    clearGuides();
    if (gameState.screen !== 'playing') return;

    // 3週目初日：海苔なし注文の操作ガイド（1回成功するまで表示）
    if (isNoriOffEnabled() && !saveData.seenTutorials.noriOffGuide && !dayState.noriOffServedOnce) {
      for (let i = 0; i < gameState.activeBenchCount; i += 1) {
        const b = workbenches[i];
        if (b.state === 'wait_nori' && hasPendingNoriOffFor(b.type)) {
          dom.benches[i].root.classList.add('is-guided-nori-off');
          return;
        }
      }
    }

    if (!gameState.isFirstDayGuide) return;

    for (let i = 0; i < gameState.activeBenchCount; i += 1) {
      if (workbenches[i].state === 'wait_nori') {
        dom.benches[i].root.classList.add('is-guided');
        return;
      }
    }
    if (riceState.count <= 1 && !riceState.cooking) {
      dom.prepRice.btn.classList.add('is-guided');
      return;
    }
    for (const c of customers) {
      if (!c) continue;
      for (const it of c.items) {
        if (it.served) continue;
        const cfg = CONFIG.INGREDIENTS[it.type];
        if (cfg.needsPrep && prepState[it.type].stocks.length === 0 && !prepState[it.type].cooking) {
          dom.prepItems[it.type].btn.classList.add('is-guided');
          return;
        }
      }
    }
    if (findEmptyBenchIndex() !== -1 && riceState.count > 0) {
      const sorted = customers.filter(Boolean).sort((a, b) => a.timeLeft - b.timeLeft);
      for (const c of sorted) {
        for (const it of c.items) {
          if (it.served) continue;
          const cfg = CONFIG.INGREDIENTS[it.type];
          if (!cfg.needsPrep || prepState[it.type].stocks.length > 0) {
            dom.makeBtns[it.type].btn.classList.add('is-guided');
            return;
          }
        }
      }
    }
  }

  function renderFrame() {
    if (saveData) {
      dom.hudDateLabel.textContent = `${saveData.week}週 ${saveData.day}日(${CONFIG.DAY_NAMES[saveData.day - 1] || ''})`;
      dom.hudRep.textContent = String(saveData.reputation);
    }
    dom.hudTime.textContent = gameState.remaining.toFixed(1);
    dom.hudSales.textContent = formatYen(dayState.sales);
    dom.hudSalesSub.textContent = `客${dayState.customersServed}人 / 廃棄${dayState.wasteCount}`;
    const mult = getComboMultiplier(dayState.combo);
    dom.hudComboSub.textContent = `×${mult.toFixed(1)} (${dayState.combo}連続)`;

    dom.hudTimeBox.classList.toggle('hud-time-warn', gameState.remaining <= 30 && gameState.remaining > 10);
    dom.hudTimeBox.classList.toggle('hud-time-danger', gameState.remaining <= 10);
    dom.hudRepBox.classList.toggle('hud-combo-hot', dayState.combo >= 3);
    dom.app.classList.toggle('is-rush', gameState.screen === 'playing' && gameState.remaining <= 30 && gameState.remaining > 10);
    dom.app.classList.toggle('is-final', gameState.screen === 'playing' && gameState.remaining <= 10);

    const phase = getCurrentPhase();
    dom.phaseBadge.textContent = phase.name;
    dom.phaseBadge.classList.toggle('is-rush', gameState.remaining <= 30 && gameState.remaining > 10);
    dom.phaseBadge.classList.toggle('is-final', gameState.remaining <= 10);

    // 客スロット
    for (let s = 0; s < CONFIG.CUSTOMER_SLOTS; s += 1) {
      const c = customers[s];
      const leaving = leavingCustomers[s];
      const ui = dom.customerSlots[s];
      if (!c) {
        if (leaving) {
          ui.root.classList.remove('is-empty', 'is-warn', 'is-danger', 'is-double');
          ui.root.classList.add('is-leaving');
          ui.root.dataset.temper = leaving.temper;
          ui.root.setAttribute('aria-hidden', 'true');
          ui.avatarUse.setAttribute('href', `#icon-person-${leaving.avatarId}`);
        } else {
          ui.root.classList.add('is-empty');
          ui.root.classList.remove('is-warn', 'is-danger', 'is-double', 'is-leaving');
          ui.root.setAttribute('aria-hidden', 'true');
        }
        continue;
      }

      ui.root.classList.remove('is-empty', 'is-leaving');
      ui.root.dataset.temper = c.temper;
      ui.root.setAttribute('aria-hidden', 'false');
      ui.root.classList.toggle('is-double', c.items.length >= 2);
      ui.root.classList.toggle('is-warn', c.timeLeft <= CONFIG.WARNINGS.customerWarnSec && c.timeLeft > CONFIG.WARNINGS.customerDangerSec);
      ui.root.classList.toggle('is-danger', c.timeLeft <= CONFIG.WARNINGS.customerDangerSec);
      ui.countPill.textContent = `×${c.items.length}`;
      ui.avatarUse.setAttribute('href', `#icon-person-${c.avatarId}`);

      for (let i = 0; i < 2; i += 1) {
        const chip = ui.chips[i];
        const it = c.items[i];
        if (!it) {
          chip.root.classList.add('is-hidden');
          continue;
        }
        chip.root.classList.remove('is-hidden');
        chip.root.classList.toggle('is-served', it.served);
        chip.root.classList.toggle('is-nori-off', Boolean(it.noriOff));
        const cfg = CONFIG.INGREDIENTS[it.type];
        chip.use.setAttribute('href', it.noriOff ? `${cfg.icon}-nonori` : cfg.icon);
        chip.name.textContent = cfg.name;
      }

      const ratio = clamp(c.timeLeft / c.maxTime, 0, 1);
      ui.patienceFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      ui.patienceSec.textContent = `${Math.ceil(Math.max(0, c.timeLeft))}s`;
    }

    // 作業台
    const staffEnabled = hasStaffNori();
    for (let i = 0; i < gameState.activeBenchCount; i += 1) {
      const b = workbenches[i];
      const ui = dom.benches[i];
      ui.root.dataset.state = b.state;
      ui.root.classList.toggle('is-fresh', b.isFresh && b.state !== 'empty' && b.state !== 'stocked');

      const needNoriOff = b.state === 'wait_nori' && hasPendingNoriOffFor(b.type);
      const needNoriOn = b.state === 'wait_nori' && hasPendingNoriOnFor(b.type);
      ui.root.classList.toggle('is-nori-off-needed', needNoriOff);
      ui.root.classList.toggle('is-nori-off-only', needNoriOff && !needNoriOn);
      ui.root.classList.toggle('is-staff-auto', b.state === 'wait_nori' && staffEnabled && needNoriOn);

      if (b.state === 'empty') {
        ui.name.textContent = '空き';
        ui.action.textContent = '待機中';
        ui.progress.style.width = '0%';
      } else {
        const cfg = CONFIG.INGREDIENTS[b.type];
        ui.use.setAttribute('href', cfg.icon);
        ui.name.textContent = cfg.name;
        if (b.state === 'rolling') {
          ui.action.textContent = '握り中…';
          ui.progress.style.width = `${Math.min(100, (b.progress / b.duration) * 100).toFixed(1)}%`;
        } else if (b.state === 'wait_nori') {
          if (staffEnabled && needNoriOn) {
            const left = Math.max(0, CONFIG.WORKBENCH.staffAutoWrapDelay - b.staffTimer);
            ui.action.textContent = `自動 ${left.toFixed(1)}s`;
          } else if (needNoriOff && !needNoriOn) {
            ui.action.textContent = '下で渡す';
          } else {
            ui.action.textContent = '海苔を巻く！';
          }
          ui.progress.style.width = '100%';
        } else if (b.state === 'wrapping') {
          ui.action.textContent = '海苔巻き中…';
          ui.progress.style.width = `${Math.min(100, (b.progress / b.duration) * 100).toFixed(1)}%`;
        } else if (b.state === 'serving_nori_off') {
          ui.action.textContent = '提供中…';
          ui.progress.style.width = `${Math.min(100, (b.progress / b.duration) * 100).toFixed(1)}%`;
        } else if (b.state === 'stocked') {
          ui.action.textContent = '作り置き';
          ui.progress.style.width = '100%';
        }
      }
    }

    // 炊飯器
    const cookTime = getRiceCookTime();
    dom.prepRice.stockText.textContent = `${riceState.count}/${CONFIG.RICE.max}`;
    dom.prepRice.dots.forEach((dot, idx) => dot.classList.toggle('is-filled', idx < riceState.count));
    dom.prepRice.btn.classList.toggle('is-cooking', riceState.cooking);
    dom.prepRice.btn.classList.toggle('is-reserved', riceState.reserved);
    dom.prepRice.btn.classList.toggle('is-full', !riceState.cooking && riceState.count >= CONFIG.RICE.max);
    dom.prepRice.btn.classList.toggle('is-low-alert', !riceState.cooking && riceState.count <= 1);
    dom.prepRice.reserveBadge.hidden = !riceState.reserved;
    if (riceState.cooking) {
      dom.prepRice.actionText.textContent = hasPrepQueue() ? (riceState.reserved ? '予約済' : '炊飯中(予約可)') : '炊飯中…';
      dom.prepRice.progress.style.width = `${Math.min(100, (riceState.progress / cookTime) * 100).toFixed(1)}%`;
    } else if (riceState.count >= CONFIG.RICE.max) {
      dom.prepRice.actionText.textContent = `満タン ${CONFIG.RICE.max}/${CONFIG.RICE.max}`;
      dom.prepRice.progress.style.width = '100%';
    } else {
      dom.prepRice.actionText.textContent = `炊く +${CONFIG.RICE.cookYield} (${cookTime.toFixed(1)}s)`;
      dom.prepRice.progress.style.width = '0%';
    }

    // 注文集計
    const demandCounts = {};
    for (const key of CONFIG.INGREDIENT_ORDER) demandCounts[key] = 0;
    for (const c of customers) {
      if (!c) continue;
      for (const it of c.items) {
        if (!it.served && demandCounts[it.type] !== undefined) demandCounts[it.type] += 1;
      }
    }

    // 仕込み具材
    const freshWin = getFreshWindow();
    for (const type of CONFIG.PREP_INGREDIENTS) {
      if (!isIngredientUnlocked(type)) continue;
      const p = prepState[type];
      const cfg = CONFIG.INGREDIENTS[type];
      const ui = dom.prepItems[type];
      const urgent = demandCounts[type] > 0 && p.stocks.length === 0 && !p.cooking && !isIngredientExcluded(type);
      ui.stockText.textContent = `${p.stocks.length}/${cfg.maxStock}`;
      ui.btn.classList.toggle('is-cooking', p.cooking);
      ui.btn.classList.toggle('is-reserved', p.reserved);
      ui.btn.classList.toggle('is-full', !p.cooking && p.stocks.length >= cfg.maxStock);
      ui.btn.classList.toggle('is-urgent-prep', urgent);
      ui.reserveBadge.hidden = !p.reserved;

      for (let i = 0; i < cfg.maxStock; i += 1) {
        const slot = ui.freshSlots[i];
        const ts = p.stocks[i];
        if (ts === undefined) {
          slot.root.classList.remove('is-filled', 'is-fresh');
          slot.fill.style.width = '0%';
        } else {
          slot.root.classList.add('is-filled');
          const freshLeft = freshWin - (gameState.elapsed - ts);
          if (freshLeft > 0) {
            slot.root.classList.add('is-fresh');
            slot.fill.style.width = `${Math.min(100, (freshLeft / freshWin) * 100).toFixed(1)}%`;
          } else {
            slot.root.classList.remove('is-fresh');
            slot.fill.style.width = '100%';
          }
        }
      }

      if (p.cooking) {
        ui.actionText.textContent = p.reserved ? '予約済' : cfg.cookingLabel;
        ui.progress.style.width = `${Math.min(100, (p.progress / cfg.prepTime) * 100).toFixed(1)}%`;
      } else if (p.stocks.length >= cfg.maxStock) {
        ui.actionText.textContent = '満タン';
        ui.progress.style.width = '100%';
      } else {
        ui.actionText.textContent = `${cfg.prepLabel}(${cfg.prepTime}s)`;
        ui.progress.style.width = '0%';
      }
    }

    // 握るボタン
    const canMakeBase = riceState.count > 0 && findEmptyBenchIndex() !== -1;
    for (const key of CONFIG.INGREDIENT_ORDER) {
      if (!isIngredientUnlocked(key)) continue;
      const cfg = CONFIG.INGREDIENTS[key];
      const ui = dom.makeBtns[key];
      const demand = demandCounts[key] || 0;
      ui.btn.classList.toggle('is-ordered', demand > 0);
      ui.demand.textContent = demand > 0 ? `注文×${demand}` : '';
      if (!cfg.needsPrep) {
        ui.action.textContent = `${cfg.name}を握る`;
        ui.btn.classList.remove('is-needs-prep', 'has-fresh');
        ui.btn.classList.toggle('is-blocked', !canMakeBase);
      } else {
        const count = prepState[key].stocks.length;
        const freshCount = countFreshStocks(key);
        ui.btn.classList.toggle('is-needs-prep', count === 0);
        ui.btn.classList.toggle('has-fresh', freshCount > 0);
        ui.btn.classList.toggle('is-blocked', count > 0 && !canMakeBase);
        ui.action.textContent = count > 0 ? `握る ×${count}` : cfg.makeEmptyLabel;
      }
    }

    updateGuides();
  }

  /* =========================================================
   * 閉店精算 → 夜画面（精算 / 強化 / 返済）
   * ========================================================= */
  function finishBusinessDay() {
    stopLoop();
    const supplyCost = getDailySupplyCost();
    const staffCost = getDailyStaffCost();
    const fixedCost = supplyCost + staffCost;
    const wasteCost = dayState.wasteCost;
    const rawNet = dayState.sales - fixedCost - wasteCost;
    let nextCash = saveData.cash + rawNet;
    let relief = 0;
    if (nextCash < 0) {
      relief = -nextCash;
      nextCash = 0;
    }

    const rawRepDelta = dayState.customersServed * CONFIG.REPUTATION.gainServedCustomer
      + dayState.expiredCount * CONFIG.REPUTATION.lossExpiredCustomer;
    const clampedRepDelta = clamp(rawRepDelta, CONFIG.REPUTATION.dailyMinDelta, CONFIG.REPUTATION.dailyMaxDelta);
    const prevRep = saveData.reputation;
    const nextRep = clamp(prevRep + clampedRepDelta, CONFIG.REPUTATION.min, CONFIG.REPUTATION.max);
    const actualRepDelta = nextRep - prevRep;

    saveData.cash = nextCash;
    saveData.reputation = nextRep;
    saveData.weekSales += dayState.sales;
    saveData.weekServed += dayState.customersServed;
    saveData.weekExpired += dayState.expiredCount;
    saveData.totalSales += dayState.sales;
    saveData.totalServed += dayState.customersServed;
    saveData.totalExpired += dayState.expiredCount;
    saveData.totalDays += 1;
    saveData.totalWaste += dayState.wasteCount;
    if (saveData.week === 1) saveData.seenTutorials.week1 = true;
    if (saveData.week === 2) saveData.seenTutorials.week2 = true;
    if (saveData.week === 3) saveData.seenTutorials.week3 = true;
    if (isNoriOffEnabled() && dayState.noriOffServedOnce) {
      saveData.seenTutorials.noriOffGuide = true;
    }

    saveData.lastDayReport = {
      week: saveData.week,
      day: saveData.day,
      sales: dayState.sales,
      supplyCost,
      staffCost,
      wasteCount: dayState.wasteCount,
      wasteCost,
      relief,
      net: rawNet + relief,
      servedCustomers: dayState.customersServed,
      expiredCustomers: dayState.expiredCount,
      maxCombo: dayState.maxCombo,
      repDelta: actualRepDelta,
      missReasons: dayState.missReasons.slice(0, 8),
    };
    saveData.phase = 'night';
    persistSave();

    SoundFX.playFinish();
    gameState.nightTab = 'report';
    renderNightScreen();
    setScreen('night');
  }

  function renderNightHeader() {
    dom.nightCash.textContent = formatYen(saveData.cash);
    dom.nightDebt.textContent = saveData.debt > 0 ? formatYen(saveData.debt) : '完済！';
    dom.nightRep.textContent = String(saveData.reputation);
  }

  function setNightTab(tabId) {
    gameState.nightTab = tabId;
    dom.nightTabs.forEach((t) => {
      const active = t.dataset.tab === tabId;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    Object.entries(dom.nightPanels).forEach(([k, el]) => {
      el.hidden = k !== tabId;
      el.classList.toggle('is-active', k === tabId);
    });
    if (tabId === 'shop') renderUpgradeList();
    if (tabId === 'repay') renderRepayPanel();
  }

  function renderNightScreen() {
    const rep = saveData.lastDayReport;
    if (!rep) return;
    const dayName = CONFIG.DAY_NAMES[rep.day - 1] || '';
    dom.nightDayTitle.textContent = `第${rep.week}週 ${rep.day}日目（${dayName}） 終了`;
    renderNightHeader();

    dom.reportSales.textContent = formatSignedYen(rep.sales);
    dom.reportSupply.textContent = `-${formatYen(rep.supplyCost)}`;
    dom.reportStaffRow.hidden = rep.staffCost <= 0;
    dom.reportStaff.textContent = `-${formatYen(rep.staffCost)}`;
    dom.reportWasteCount.textContent = String(rep.wasteCount);
    dom.reportWaste.textContent = rep.wasteCost > 0 ? `-${formatYen(rep.wasteCost)}` : '0円';
    dom.reportReliefRow.hidden = rep.relief <= 0;
    dom.reportRelief.textContent = `+${formatYen(rep.relief)}`;
    dom.reportNet.textContent = formatSignedYen(rep.net);
    dom.reportNet.style.color = rep.net >= 0 ? 'var(--nori-green)' : 'var(--ume-red)';

    dom.reportServed.textContent = `${rep.servedCustomers}人`;
    dom.reportExpired.textContent = `${rep.expiredCustomers}人`;
    dom.reportMaxCombo.textContent = String(rep.maxCombo);
    dom.reportRepDelta.textContent = formatSignedNum(rep.repDelta);
    dom.reportRepDelta.style.color = rep.repDelta > 0 ? 'var(--nori-green)' : rep.repDelta < 0 ? 'var(--ume-red)' : 'var(--ink)';

    if (Array.isArray(rep.missReasons) && rep.missReasons.length > 0) {
      dom.reportMissLogBox.hidden = false;
      dom.reportMissLog.textContent = '';
      rep.missReasons.forEach((msg) => {
        const li = document.createElement('li');
        li.textContent = msg;
        dom.reportMissLog.appendChild(li);
      });
    } else {
      dom.reportMissLogBox.hidden = true;
    }

    dom.btnNightNext.textContent = saveData.day >= CONFIG.DAYS_PER_WEEK
      ? '週末まとめへ進む！'
      : `第${saveData.week}週 ${saveData.day + 1}日目の朝へ`;

    dom.repayFeedback.textContent = '';
    setNightTab(gameState.nightTab);
  }

  function renderUpgradeList() {
    dom.upgradeList.textContent = '';
    for (const cat of CONFIG.UPGRADE_CATEGORIES) {
      const group = document.createElement('div');
      group.className = 'upgrade-cat-group';
      const title = document.createElement('div');
      title.className = 'upgrade-cat-title';
      title.textContent = cat.label;
      group.appendChild(title);

      const items = CONFIG.UPGRADES.filter((u) => u.category === cat.id);
      for (const u of items) {
        const lv = getUpgradeLevel(u.id);
        const maxLv = u.prices.length;
        const isMax = lv >= maxLv;
        const isFuture = !u.implemented;
        const isWeekLocked = u.implemented && saveData.week < u.unlockWeek;
        const nextPrice = isMax ? 0 : u.prices[lv];
        const canAfford = !isMax && !isFuture && !isWeekLocked && saveData.cash >= nextPrice;

        const card = document.createElement('div');
        card.className = 'upgrade-card';
        if (isMax) card.classList.add('is-owned');
        else if (isFuture) card.classList.add('is-future');
        else if (isWeekLocked) card.classList.add('is-locked');

        const top = document.createElement('div');
        top.className = 'upgrade-top';
        const nameWrap = document.createElement('div');
        nameWrap.className = 'upgrade-name-wrap';
        const nameEl = document.createElement('span');
        nameEl.className = 'upgrade-name';
        nameEl.textContent = u.name;
        const badge = document.createElement('span');
        badge.className = `upgrade-lv-badge ${isMax ? 'is-max' : ''}`;
        badge.textContent = isMax ? '購入済' : maxLv > 1 ? `Lv.${lv}/${maxLv}` : '未購入';
        nameWrap.append(nameEl, badge);
        top.appendChild(nameWrap);

        const desc = document.createElement('div');
        desc.className = 'upgrade-desc';
        desc.textContent = `効果：${u.meritByLevel[isMax ? maxLv - 1 : lv]}`;

        const demerit = document.createElement('div');
        demerit.className = `upgrade-demerit ${u.demerit === 'なし' ? 'is-none' : ''}`;
        demerit.textContent = `デメリット：${u.demerit}`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'upgrade-buy-btn';
        if (isFuture) {
          btn.disabled = true;
          btn.textContent = `今後の追加予定（第${u.unlockWeek}週要素）`;
        } else if (isWeekLocked) {
          btn.disabled = true;
          btn.textContent = `第${u.unlockWeek}週で解放（${formatYen(nextPrice)}）`;
        } else if (isMax) {
          btn.disabled = true;
          btn.textContent = '購入済み（最大レベル）';
        } else {
          btn.disabled = !canAfford;
          btn.textContent = canAfford
            ? `${formatYen(nextPrice)} で購入する`
            : `${formatYen(nextPrice)}（あと${formatYen(nextPrice - saveData.cash)}不足）`;
          btn.addEventListener('click', () => buyUpgrade(u.id));
        }

        card.append(top, desc, demerit, btn);
        group.appendChild(card);
      }
      dom.upgradeList.appendChild(group);
    }
  }

  function buyUpgrade(id) {
    const u = getUpgradeDef(id);
    if (!u || !u.implemented) return;
    const lv = getUpgradeLevel(id);
    if (lv >= u.prices.length || saveData.week < u.unlockWeek) return;
    const price = u.prices[lv];
    if (saveData.cash < price) return;

    saveData.cash -= price;
    saveData.upgrades[id] = lv + 1;
    persistSave();
    SoundFX.playBuy();
    renderNightHeader();
    renderUpgradeList();
    renderRepayPanel();
  }

  function renderRepayPanel() {
    const paid = CONFIG.INITIAL_DEBT - saveData.debt;
    const pct = clamp((paid / CONFIG.INITIAL_DEBT) * 100, 0, 100);
    dom.repayProgressText.textContent = `${formatYen(paid)} / ${formatYen(CONFIG.INITIAL_DEBT)}（${Math.floor(pct)}%）`;
    dom.repayProgressFill.style.width = `${pct.toFixed(1)}%`;

    dom.repayBtns.forEach((btn) => {
      const val = btn.dataset.repay;
      if (saveData.debt <= 0 || saveData.cash <= 0) {
        btn.disabled = true;
      } else if (val === 'all') {
        btn.disabled = false;
        const amt = Math.min(saveData.cash, saveData.debt);
        btn.textContent = amt === saveData.debt
          ? `残高を完済（${formatYen(amt)}）`
          : `所持金全額返済（${formatYen(amt)}）`;
      } else {
        const num = Number(val);
        btn.disabled = saveData.cash < num;
        btn.textContent = `${formatYen(num)} 返済`;
      }
    });
  }

  function handleRepay(amountSpec) {
    if (saveData.debt <= 0 || saveData.cash <= 0) return;
    const amount = amountSpec === 'all'
      ? Math.min(saveData.cash, saveData.debt)
      : Math.min(Number(amountSpec) || 0, saveData.cash, saveData.debt);
    if (amount <= 0) return;

    saveData.cash -= amount;
    saveData.debt -= amount;
    persistSave();
    SoundFX.playRepay();
    renderNightHeader();
    renderRepayPanel();
    dom.repayFeedback.textContent = saveData.debt <= 0
      ? `${formatYen(amount)}を返済し、完済しました！！`
      : `${formatYen(amount)}を返済しました！（残高 ${formatYen(saveData.debt)}）`;

    if (saveData.debt <= 0 && !saveData.cleared) {
      triggerGoalClear(false);
    }
  }

  function advanceFromNight() {
    if (saveData.day >= CONFIG.DAYS_PER_WEEK) {
      enterWeekend();
      return;
    }
    saveData.day += 1;
    saveData.phase = 'morning';
    persistSave();
    showMorningScreen();
  }

  /* =========================================================
   * 週末まとめ・完済クリア
   * ========================================================= */
  function getNextWeekPreviewText(nextWeek) {
    if (nextWeek === 2) {
      return '来週（第2週）から「2個セット注文（×2バッジ）」が登場します！また「店員さん」「仕込み予約」「大盛り対応」が強化ショップに解放されます。';
    }
    if (nextWeek === 3) {
      return '来週（第3週）から「海苔なし注文（斜線アイコン＋文字）」が登場します！作業台の下に出る「海苔なし」ボタンで渡しましょう。';
    }
    return '現バージョンでは1〜3週目の新要素を実装済みです。このまま4週目以降も営業を続けて、買い取り完済（180,000円）を目指せます！（特急客・焼きおにぎり・常連客・団体客は今後順次追加予定）';
  }

  function enterWeekend() {
    const target = getWeekTarget(saveData.week);
    const achieved = saveData.weekSales >= target;
    let bonusPaid = 0;
    if (achieved && saveData.debt > 0) {
      bonusPaid = Math.min(saveData.debt, CONFIG.WEEKLY_BONUS_REPAY);
      saveData.debt -= bonusPaid;
    }

    saveData.lastWeekReport = {
      week: saveData.week,
      weekSales: saveData.weekSales,
      target,
      achieved,
      bonusPaid,
      weekServed: saveData.weekServed,
      weekExpired: saveData.weekExpired,
      debtAfter: saveData.debt,
    };
    saveData.phase = 'weekend';
    persistSave();

    renderWeekendScreen();
    setScreen('weekend');

    if (saveData.debt <= 0 && !saveData.cleared) {
      triggerGoalClear(true);
    }
  }

  function renderWeekendScreen() {
    const r = saveData.lastWeekReport;
    if (!r) return;
    dom.weekendTitle.textContent = `第${r.week}週 おつかれさま！`;
    dom.weekendGoalResult.classList.toggle('is-miss', !r.achieved);
    dom.weekendGoalBadge.textContent = r.achieved ? '🎉 週次目標 達成！' : '今回は目標未達成';
    dom.weekendGoalNums.textContent = `売上 ${formatYen(r.weekSales)} ／ 目標 ${formatYen(r.target)}`;
    dom.weekendBonusLine.textContent = r.achieved
      ? (r.bonusPaid > 0 ? `返済ボーナス -${formatYen(r.bonusPaid)}！` : 'すでに完済済み！すばらしい売上です！')
      : 'ペナルティはありません。来週もコツコツ稼ごう！';

    dom.weekendSales.textContent = formatYen(r.weekSales);
    dom.weekendServed.textContent = `${r.weekServed}人`;
    dom.weekendExpired.textContent = `${r.weekExpired}人`;
    dom.weekendDebt.textContent = r.debtAfter > 0 ? formatYen(r.debtAfter) : '完済！';

    const nextWeek = r.week + 1;
    dom.weekendNextTitle.textContent = nextWeek <= 3 ? `第${nextWeek}週の予告` : '次週からのご案内';
    dom.weekendNextDesc.textContent = getNextWeekPreviewText(nextWeek);
    dom.btnNextWeek.textContent = `第${nextWeek}週の朝へ！`;
  }

  function advanceToNextWeek() {
    saveData.week += 1;
    saveData.day = 1;
    saveData.weekSales = 0;
    saveData.weekServed = 0;
    saveData.weekExpired = 0;
    saveData.phase = 'morning';
    persistSave();
    showMorningScreen();
  }

  function triggerGoalClear(fromWeekend) {
    saveData.cleared = true;
    saveData.clearedAtWeek = saveData.week;
    persistSave();
    gameState.clearAfterNight = !fromWeekend;
    SoundFX.playGoalClear();
    dom.clearWeek.textContent = `第${saveData.week}週`;
    dom.clearDays.textContent = `${saveData.totalDays}日`;
    dom.clearSales.textContent = formatYen(saveData.totalSales);
    dom.clearRep.textContent = String(saveData.reputation);
    setScreen('clear');
  }

  /* =========================================================
   * 遊び方ページャー
   * ========================================================= */
  let howtoPage = 0;

  function setHowtoPage(nextIdx) {
    const total = dom.howtoPages.length;
    howtoPage = clamp(nextIdx, 0, total - 1);
    dom.howtoPages.forEach((p, i) => p.classList.toggle('is-active', i === howtoPage));
    dom.howtoDots.forEach((d, i) => d.classList.toggle('is-active', i === howtoPage));
    dom.howtoPageNum.textContent = `${howtoPage + 1} / ${total}`;
    dom.btnHowtoPrev.disabled = howtoPage === 0;
    dom.btnHowtoNext.disabled = howtoPage === total - 1;
  }

  let swipeStartX = null;
  dom.howtoViewport?.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) swipeStartX = e.touches[0].clientX;
  }, { passive: true });
  dom.howtoViewport?.addEventListener('touchend', (e) => {
    if (swipeStartX === null || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(dx) >= 35) setHowtoPage(dx < 0 ? howtoPage + 1 : howtoPage - 1);
  }, { passive: true });

  /* =========================================================
   * イベント登録
   * ========================================================= */
  dom.btnContinue.addEventListener('click', () => {
    SoundFX.unlock();
    saveData = loadSaveFromStorage() || createDefaultSave();
    if (saveData.phase === 'night' && saveData.lastDayReport) {
      gameState.nightTab = 'report';
      renderNightScreen();
      setScreen('night');
    } else if (saveData.phase === 'weekend' && saveData.lastWeekReport) {
      renderWeekendScreen();
      setScreen('weekend');
    } else {
      showMorningScreen();
    }
  });

  dom.btnNewGame.addEventListener('click', () => {
    SoundFX.unlock();
    if (saveData) {
      openConfirm(
        '最初からやり直す',
        '現在のセーブデータを消して、第1週1日目から新しく開店しますか？',
        '新しく開店する',
        () => {
          saveData = createDefaultSave();
          persistSave();
          showMorningScreen();
        }
      );
      return;
    }
    saveData = createDefaultSave();
    persistSave();
    showMorningScreen();
  });

  dom.btnResetSave.addEventListener('click', () => {
    openConfirm(
      'セーブデータの初期化',
      'ブラウザに保存された経営データを完全に削除します。よろしいですか？',
      '削除する',
      () => {
        deleteSave();
        renderStartScreen();
      }
    );
  });

  dom.btnConfirmOk.addEventListener('click', () => {
    const fn = gameState.confirmCallback;
    closeConfirm();
    if (fn) fn();
  });
  dom.btnConfirmCancel.addEventListener('click', closeConfirm);

  dom.btnOpenHowto.addEventListener('click', () => {
    setHowtoPage(0);
    dom.screenHowto.classList.remove('is-hidden');
  });
  dom.btnHowtoClose.addEventListener('click', () => dom.screenHowto.classList.add('is-hidden'));
  dom.btnHowtoPrev.addEventListener('click', () => setHowtoPage(howtoPage - 1));
  dom.btnHowtoNext.addEventListener('click', () => setHowtoPage(howtoPage + 1));
  dom.howtoDots.forEach((d, idx) => d.addEventListener('click', () => setHowtoPage(idx)));

  dom.btnToggleBackwater.addEventListener('click', () => {
    if (!saveData || getUpgradeLevel('backwater') <= 0) return;
    saveData.settings.backwaterOn = !saveData.settings.backwaterOn;
    persistSave();
    renderMorningScreen();
  });

  dom.btnOpenShop.addEventListener('click', startBusinessDay);
  dom.btnMorningTitle.addEventListener('click', () => {
    stopLoop();
    renderStartScreen();
    setScreen('start');
  });

  dom.nightTabs.forEach((tab) => {
    tab.addEventListener('click', () => setNightTab(tab.dataset.tab));
  });
  dom.repayBtns.forEach((btn) => {
    btn.addEventListener('click', () => handleRepay(btn.dataset.repay));
  });
  dom.btnNightNext.addEventListener('click', advanceFromNight);
  dom.btnNextWeek.addEventListener('click', advanceToNextWeek);

  dom.btnClearContinue.addEventListener('click', () => {
    if (gameState.clearAfterNight) {
      renderNightScreen();
      setNightTab('repay');
      setScreen('night');
    } else {
      renderWeekendScreen();
      setScreen('weekend');
    }
  });
  dom.btnClearTitle.addEventListener('click', () => {
    renderStartScreen();
    setScreen('start');
  });

  dom.btnPause.addEventListener('click', () => pauseGame('一時停止しました'));
  dom.btnResume.addEventListener('click', resumeGame);
  dom.btnPauseRestartDay.addEventListener('click', () => {
    stopLoop();
    showMorningScreen();
  });
  dom.btnPauseTitle.addEventListener('click', () => {
    stopLoop();
    hideCallout();
    clearGuides();
    renderStartScreen();
    setScreen('start');
  });

  dom.btnMute.addEventListener('click', () => {
    const mode = SoundFX.cycleMode();
    dom.btnMute.dataset.soundMode = mode;
    dom.btnMute.setAttribute('aria-pressed', String(mode === 'mute'));
    dom.btnMute.classList.toggle('is-se-only', mode === 'se');
    dom.muteIcon.textContent = mode === 'all' ? '♪' : mode === 'se' ? 'SE' : '×';
  });

  dom.prepRice.btn.addEventListener('click', startPrepRice);
  for (const key of CONFIG.PREP_INGREDIENTS) {
    dom.prepItems[key].btn.addEventListener('click', () => startPrepIngredient(key, false));
  }
  for (const key of CONFIG.INGREDIENT_ORDER) {
    dom.makeBtns[key].btn.addEventListener('click', () => handleMakeButton(key));
  }
  dom.benches.forEach((b, idx) => {
    b.main.addEventListener('click', () => handleBenchTap(idx));
    b.noriOffBtn.addEventListener('click', (e) => handleBenchNoriOff(idx, e));
    b.trash.addEventListener('click', (e) => handleBenchDiscard(idx, e));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!dom.screenConfirm.classList.contains('is-hidden')) closeConfirm();
    else if (!dom.screenHowto.classList.contains('is-hidden')) dom.screenHowto.classList.add('is-hidden');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && gameState.screen === 'playing') {
      pauseGame('タブを離れたため一時停止しました');
    }
  });
  window.addEventListener('blur', () => {
    if (gameState.screen === 'playing') {
      pauseGame('画面を離れたため一時停止しました');
    }
  });

  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // 初期表示
  applyTrainLivery(pickTrainLivery());
  setHowtoPage(0);
  renderStartScreen();
  setScreen('start');
})();
