(() => {
  'use strict';

  /* =========================================================
   * 調整用定数（バランス調整はここだけを変更すれば反映される）
   * ========================================================= */
  const CONFIG = {
    GAME_DURATION: 90,
    MAX_DT: 0.1,
    STORAGE_BEST_KEY: 'onigiri_station_best_score',
    CUSTOMER_SLOTS: 3,
    CUSTOMER_AVATAR_COUNT: 4,

    RICE: {
      initial: 3,
      max: 6,
      cookTime: 4.0,
      cookYield: 3,
    },

    WORKBENCH: {
      count: 3,
      rollTime: 1.2,
      wrapTime: 0.6,
    },

    INGREDIENTS: {
      ume: {
        id: 'ume',
        name: '梅',
        icon: '#icon-ume',
        baseScore: 300,
        needsPrep: false,
        weight: 30,
      },
      konbu: {
        id: 'konbu',
        name: '昆布',
        icon: '#icon-konbu',
        baseScore: 300,
        needsPrep: false,
        weight: 25,
      },
      salmon: {
        id: 'salmon',
        name: '鮭',
        icon: '#icon-salmon',
        baseScore: 500,
        needsPrep: true,
        prepTime: 4.0,
        maxStock: 2,
        freshWindow: 5.0,
        weight: 25,
        prepLabel: '焼く',
        cookingLabel: '焼き中',
        makeEmptyLabel: '上で焼く',
      },
      tenmusu: {
        id: 'tenmusu',
        name: '天むす',
        icon: '#icon-tenmusu',
        baseScore: 700,
        needsPrep: true,
        prepTime: 6.0,
        maxStock: 2,
        freshWindow: 5.0,
        weight: 20,
        prepLabel: '揚げる',
        cookingLabel: '揚げ中',
        makeEmptyLabel: '上で揚げる',
      },
    },

    INGREDIENT_ORDER: ['ume', 'konbu', 'salmon', 'tenmusu'],
    PREP_INGREDIENTS: ['salmon', 'tenmusu'],

    TENMUSU_UNLOCK_TIME: 10,
    TENMUSU_END_GUARD_TIME: 8,
    MAX_SAME_PREP_ORDERS: 2,
    EMPTY_BOARD_SPAWN_DELAY: 0.35,

    DIFFICULTY_ORDER: ['easy', 'normal', 'hard'],
    ENDLESS: {
      id: 'endless',
      label: '無限ラッシュ',
      desc: '全4具材・おにぎりライフ3・特急客なし',
      sectionTitle: '具材（鮭・天むすは上で仕込んで下で握る）',
      storageBestKey: 'onigiri_station_endless_best',
      maxLives: 3,
      customersPerWave: 10,
      swapCloseSec: 0.42,
      swapDepartSec: 0.85,
      swapArriveSec: 1.15,
    },
    DIFFICULTIES: {
      easy: {
        id: 'easy',
        label: 'かんたん',
        desc: '天むすなし・ゆったり待ち時間・2個注文なし',
        sectionTitle: '具材（鮭は上で焼いて下で握る）',
        allowTenmusu: false,
        tenmusuUnlockTime: Infinity,
        patienceOffset: 5,
        allowDoubleOrder: false,
        doubleOrderStart: Infinity,
        doubleChanceScale: 0,
        expressPatience: 12,
        expressBonusScore: 400,
        expressDelaySec: 1.5,
        scoreScale: 0.72,
      },
      normal: {
        id: 'normal',
        label: 'ふつう',
        desc: '全4具材・標準バランス',
        sectionTitle: '具材（鮭・天むすは上で仕込んで下で握る）',
        allowTenmusu: true,
        tenmusuUnlockTime: 10,
        patienceOffset: 0,
        allowDoubleOrder: true,
        doubleOrderStart: 50,
        doubleChanceScale: 1.0,
        expressPatience: 10,
        expressBonusScore: 500,
        expressDelaySec: 1.5,
        scoreScale: 1.0,
      },
      hard: {
        id: 'hard',
        label: 'むずかしい',
        desc: '最初から天むす・待ち時間短め・2個注文多め',
        sectionTitle: '具材（鮭・天むすは上で仕込んで下で握る）',
        allowTenmusu: true,
        tenmusuUnlockTime: 0,
        patienceOffset: -3,
        allowDoubleOrder: true,
        doubleOrderStart: 20,
        doubleChanceScale: 1.4,
        expressPatience: 8.5,
        expressBonusScore: 600,
        expressDelaySec: 1.5,
        scoreScale: 1.1,
      },
    },

    EXPRESS_CUSTOMER: {
      everyN: 5,
      expirePenalty: 0,
      breaksCombo: false,
    },

    SCORE: {
      speedBonusPerSec: 10,
      freshBonus: 100,
      expirePenalty: 300,
      comboStep: 0.1,
      comboMaxMultiplier: 2.0,
    },

    PHASES: [
      {
        name: '開店直後',
        start: 0,
        end: 20,
        maxCustomers: 2,
        patienceBase: 25,
        patienceJitter: 2,
        spawnDelay: 1.5,
        doubleOrderChance: 0,
      },
      {
        name: '混み始め',
        start: 20,
        end: 50,
        maxCustomers: 3,
        patienceBase: 20,
        patienceJitter: 2,
        spawnDelay: 1.0,
        doubleOrderChance: 0,
      },
      {
        name: '混雑中',
        start: 50,
        end: 60,
        maxCustomers: 3,
        patienceBase: 16,
        patienceJitter: 1.5,
        spawnDelay: 0.7,
        doubleOrderChance: 0.25,
      },
      {
        name: '残り30秒！',
        start: 60,
        end: 80,
        maxCustomers: 3,
        patienceBase: 16,
        patienceJitter: 1.5,
        spawnDelay: 0.7,
        doubleOrderChance: 0.25,
      },
      {
        name: 'まもなく発車！',
        start: 80,
        end: 90,
        maxCustomers: 3,
        patienceBase: 14,
        patienceJitter: 1.5,
        spawnDelay: 0.5,
        doubleOrderChance: 0.20,
      },
    ],

    COUNTDOWN_STEP_SEC: 0.7,
    COUNTDOWN_GO_SEC: 0.6,
    ENDING_CLOSE_SEC: 0.55,
    ENDING_DEPART_SEC: 0.95,
    EXPIRE_LEAVE_SEC: 0.55,

    TIME_EXTEND: {
      freshBonusSec: 0.5,
      comboStep: 5,
      comboBonusSec: 1.5,
      maxTotalSec: 60.0,
    },

    DOUBLE_ORDER_PATIENCE_BONUS: 3.5,

    WARNINGS: {
      rushAtRemaining: 30,
      finalAtRemaining: 10,
      customerWarnSec: 6,
      customerDangerSec: 3,
    },

    TUTORIAL_MAX_ELAPSED: 30,
    TOAST_HOLD_MS: 2200,
    MOOD_HOLD_SEC: 0.85,

    SHARE: {
      fallbackUrl: 'https://onigiri-rush.shirogohaaaann.workers.dev/',
      hashtag: 'おにぎり発車します',
    },

    /* Cloudflare Pages Functions + D1 接続時は enabled を true にする */
    RANKING: {
      enabled: true,
      apiBaseUrl: '/api/ranking',
      storageNameKey: 'onigiri_station_player_name',
      maxItems: 20,
    },
  };

  /* =========================================================
   * Web Audio 効果音シンセ＋和風ポップBGM（外部音源ゼロ）
   * ========================================================= */
  const SoundFX = (() => {
    let ctx = null;
    // 'all': BGM+SE / 'se': SEのみ / 'mute': 完全無音
    let soundMode = 'all';
    let bgmTimerId = null;
    let bgmStep = 0;
    let bgmTempoLevel = 0; // 0: 通常 / 1: 残り30秒 / 2: 残り10秒

    // 明るいヨナ抜きペンタトニック（C-D-E-G-A）32ステップ
    const BGM_MELODY = [
      523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 0,
      880.00, 783.99, 659.25, 0, 587.33, 0, 523.25, 0,
      587.33, 0, 783.99, 659.25, 880.00, 0, 1046.50, 0,
      880.00, 783.99, 659.25, 587.33, 523.25, 0, 0, 0,
    ];
    const BGM_BASS = [
      130.81, 0, 196.00, 0, 130.81, 0, 196.00, 0,
      146.83, 0, 220.00, 0, 196.00, 0, 146.83, 0,
      174.61, 0, 220.00, 0, 196.00, 0, 261.63, 0,
      146.83, 0, 196.00, 0, 130.81, 0, 196.00, 0,
    ];
    const BGM_STEP_MS = [220, 196, 176];

    function ensureContext() {
      if (soundMode === 'mute') return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone({ freq, endFreq = null, type = 'sine', start = 0, duration = 0.12, gain = 0.16 }) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime + start;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    function scheduleNextBgmStep() {
      if (bgmTimerId === null) return;
      const stepMs = BGM_STEP_MS[Math.min(BGM_STEP_MS.length - 1, bgmTempoLevel)];
      if (soundMode === 'all' && ctx && ctx.state === 'running') {
        const mel = BGM_MELODY[bgmStep];
        const bass = BGM_BASS[bgmStep];
        const dur = (stepMs / 1000) * 0.85;
        if (mel > 0) {
          tone({ freq: mel, type: 'triangle', duration: dur, gain: 0.036 });
        }
        if (bass > 0) {
          tone({ freq: bass, type: 'sine', duration: dur * 1.1, gain: 0.032 });
        }
      }
      bgmStep = (bgmStep + 1) % BGM_MELODY.length;
      bgmTimerId = window.setTimeout(scheduleNextBgmStep, stepMs);
    }

    function startBgm() {
      if (bgmTimerId !== null) return;
      bgmStep = 0;
      bgmTempoLevel = 0;
      ensureContext();
      bgmTimerId = window.setTimeout(scheduleNextBgmStep, 120);
    }

    function stopBgm() {
      if (bgmTimerId !== null) {
        window.clearTimeout(bgmTimerId);
        bgmTimerId = null;
      }
    }

    function setBgmTempoLevel(level) {
      bgmTempoLevel = Math.max(0, Math.min(2, level));
    }

    return {
      unlock() {
        ensureContext();
      },
      getMode() {
        return soundMode;
      },
      cycleMode() {
        if (soundMode === 'all') {
          soundMode = 'se';
          tone({ freq: 587.33, duration: 0.06, gain: 0.09 });
        } else if (soundMode === 'se') {
          soundMode = 'mute';
        } else {
          soundMode = 'all';
          ensureContext();
          tone({ freq: 659.25, duration: 0.07, gain: 0.1 });
        }
        return soundMode;
      },
      startBgm,
      stopBgm,
      setBgmTempoLevel,
      playRollStart() {
        tone({ freq: 240, endFreq: 340, type: 'triangle', duration: 0.09, gain: 0.14 });
      },
      playWaitNori() {
        tone({ freq: 587, type: 'sine', duration: 0.08, gain: 0.13 });
        tone({ freq: 880, type: 'sine', start: 0.06, duration: 0.14, gain: 0.15 });
      },
      playWrapStart() {
        tone({ freq: 420, endFreq: 210, type: 'square', duration: 0.06, gain: 0.05 });
      },
      playServe(combo, isFresh) {
        const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
        const root = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
        tone({ freq: root, type: 'triangle', duration: 0.11, gain: 0.16 });
        tone({ freq: root * 1.25, type: 'triangle', start: 0.055, duration: 0.14, gain: 0.16 });
        if (isFresh) {
          tone({ freq: root * 1.5, type: 'sine', start: 0.1, duration: 0.22, gain: 0.14 });
        }
      },
      playPrepStart() {
        tone({ freq: 300, endFreq: 420, type: 'sawtooth', duration: 0.08, gain: 0.07 });
      },
      playPrepDone() {
        tone({ freq: 740, type: 'sine', duration: 0.08, gain: 0.13 });
        tone({ freq: 1110, type: 'sine', start: 0.07, duration: 0.16, gain: 0.13 });
      },
      playRiceStart() {
        tone({ freq: 220, endFreq: 180, type: 'triangle', duration: 0.08, gain: 0.14 });
        tone({ freq: 440, type: 'sine', start: 0.05, duration: 0.08, gain: 0.08 });
      },
      playRiceDone() {
        tone({ freq: 523.25, type: 'triangle', duration: 0.1, gain: 0.14 });
        tone({ freq: 659.25, type: 'triangle', start: 0.08, duration: 0.1, gain: 0.14 });
        tone({ freq: 783.99, type: 'triangle', start: 0.16, duration: 0.18, gain: 0.16 });
      },
      playDiscard() {
        tone({ freq: 240, endFreq: 90, type: 'sawtooth', duration: 0.16, gain: 0.1 });
      },
      playExpire() {
        tone({ freq: 320, endFreq: 170, type: 'sawtooth', duration: 0.18, gain: 0.12 });
        tone({ freq: 240, endFreq: 110, type: 'sawtooth', start: 0.12, duration: 0.22, gain: 0.12 });
      },
      playExpressArrive() {
        tone({ freq: 783.99, type: 'triangle', duration: 0.09, gain: 0.15 });
        tone({ freq: 1046.5, type: 'triangle', start: 0.07, duration: 0.1, gain: 0.15 });
        tone({ freq: 1318.5, type: 'sine', start: 0.14, duration: 0.2, gain: 0.14 });
      },
      playExpressMiss() {
        tone({ freq: 523.25, type: 'sine', duration: 0.12, gain: 0.09 });
        tone({ freq: 392.0, type: 'sine', start: 0.09, duration: 0.18, gain: 0.08 });
      },
      playError() {
        tone({ freq: 190, endFreq: 150, type: 'square', duration: 0.07, gain: 0.06 });
      },
      playBell(isFinal) {
        const count = isFinal ? 4 : 3;
        const baseFreq = isFinal ? 1318.5 : 1046.5;
        for (let i = 0; i < count; i += 1) {
          tone({ freq: baseFreq, type: 'sine', start: i * 0.16, duration: 0.18, gain: 0.14 });
          tone({ freq: baseFreq * 1.5, type: 'triangle', start: i * 0.16, duration: 0.14, gain: 0.06 });
        }
      },
      playCountdownTick(step) {
        if (step > 0) {
          tone({ freq: 523.25 + (3 - step) * 80, type: 'triangle', duration: 0.12, gain: 0.14 });
        } else {
          // ドア開＋営業開始チャイム
          tone({ freq: 783.99, type: 'triangle', duration: 0.12, gain: 0.16 });
          tone({ freq: 1046.5, type: 'triangle', start: 0.08, duration: 0.22, gain: 0.16 });
          tone({ freq: 1318.5, type: 'sine', start: 0.15, duration: 0.24, gain: 0.12 });
        }
      },
      playDoorClose() {
        tone({ freq: 880, type: 'sine', duration: 0.12, gain: 0.12 });
        tone({ freq: 659.25, type: 'sine', start: 0.12, duration: 0.14, gain: 0.12 });
        tone({ freq: 220, endFreq: 130, type: 'triangle', start: 0.2, duration: 0.35, gain: 0.1 });
      },
      playTimeExtend() {
        tone({ freq: 659.25, type: 'sine', duration: 0.08, gain: 0.14 });
        tone({ freq: 987.77, type: 'sine', start: 0.06, duration: 0.12, gain: 0.15 });
        tone({ freq: 1318.5, type: 'triangle', start: 0.11, duration: 0.2, gain: 0.12 });
      },
      playFinish() {
        tone({ freq: 523.25, type: 'triangle', duration: 0.16, gain: 0.14 });
        tone({ freq: 659.25, type: 'triangle', start: 0.12, duration: 0.16, gain: 0.14 });
        tone({ freq: 783.99, type: 'triangle', start: 0.24, duration: 0.18, gain: 0.14 });
        tone({ freq: 1046.5, type: 'triangle', start: 0.36, duration: 0.36, gain: 0.16 });
      },
    };
  })();

  /* =========================================================
   * 状態（SPECに従い役割ごとに分離）
   * ========================================================= */
  const gameState = {
    screen: 'start',
    elapsed: 0,
    remaining: CONFIG.GAME_DURATION,
    lastTimestamp: null,
    rafId: null,
    warned30: false,
    warned10: false,
    isFirstPlay: false,
    didPrepOnce: false,
    spawnedTotal: 0,
    nextCustomerId: 1,
    mood: 'normal',
    moodTimer: 0,
    phaseTimer: 0,
    countdownStep: 3,
    trainState: 'waiting',
    trainLivery: 'keihin',
    bonusTimeAdded: 0,
    mode: 'timed',
    lives: 3,
    wave: 1,
    endlessSwapStage: null,
    endlessSwapTimer: 0,
    endlessNextLivery: null,
    difficulty: 'normal',
    expressWarnedCycle: 0,
  };

  let customers = [null, null, null];
  let leavingCustomers = [null, null, null];
  let slotSpawnTimers = [0, 0, 0];

  let workbenches = createInitialWorkbenches();
  let riceState = createInitialRice();
  let prepState = createInitialPrep();

  const scoreState = {
    score: 0,
    servedCount: 0,
    customersServed: 0,
    expiredCount: 0,
    combo: 0,
    maxCombo: 0,
    bestScore: loadBestScore(),
    isNewBest: false,
  };

  function createInitialWorkbenches() {
    return Array.from({ length: CONFIG.WORKBENCH.count }, () => ({
      state: 'empty', // empty | rolling | wait_nori | wrapping | stocked
      type: null,
      progress: 0,
      duration: 0,
      isFresh: false,
      stockedAt: 0,
    }));
  }

  function createInitialRice() {
    return {
      count: CONFIG.RICE.initial,
      cooking: false,
      progress: 0,
    };
  }

  function createInitialPrep() {
    return {
      salmon: { stocks: [], cooking: false, progress: 0 },
      tenmusu: { stocks: [], cooking: false, progress: 0 },
    };
  }

  /* =========================================================
   * localStorage（難易度別の自己ベスト保存）
   * ========================================================= */
  function getCurrentDifficulty() {
    return CONFIG.DIFFICULTIES[gameState.difficulty] || CONFIG.DIFFICULTIES.normal;
  }

  function getBestScoreKey(diffId = gameState.difficulty) {
    return `${CONFIG.STORAGE_BEST_KEY}_${diffId}`;
  }

  function loadBestScore(diffId = gameState.difficulty) {
    try {
      let raw = window.localStorage.getItem(getBestScoreKey(diffId));
      if (raw === null && diffId === 'normal') {
        raw = window.localStorage.getItem(CONFIG.STORAGE_BEST_KEY);
      }
      if (raw === null) return null;
      const num = Number(raw);
      return Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
    } catch {
      return null;
    }
  }

  function saveBestScore(value, diffId = gameState.difficulty) {
    try {
      window.localStorage.setItem(getBestScoreKey(diffId), String(Math.floor(value)));
    } catch {
      // ストレージ無効環境でもゲーム進行を止めない
    }
  }

  function hasAnyBestScore() {
    try {
      for (const diffId of CONFIG.DIFFICULTY_ORDER) {
        if (loadBestScore(diffId) !== null) return true;
      }
      if (loadEndlessBest() !== null) return true;
      return false;
    } catch {
      return false;
    }
  }

  function loadEndlessBest() {
    try {
      const raw = window.localStorage.getItem(CONFIG.ENDLESS.storageBestKey);
      if (raw === null) return null;
      const num = Number(raw);
      return Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
    } catch {
      return null;
    }
  }

  function saveEndlessBest(value) {
    try {
      window.localStorage.setItem(CONFIG.ENDLESS.storageBestKey, String(Math.floor(value)));
    } catch {
      // ストレージ無効環境でもゲーム進行を止めない
    }
  }

  function isEndlessMode() {
    return gameState.mode === 'endless';
  }

  function formatElapsedClock(sec) {
    const whole = Math.max(0, Math.floor(sec));
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function setGameMode(modeId) {
    const resolved = modeId === 'endless' ? 'endless' : 'timed';
    gameState.mode = resolved;
    dom.app.dataset.mode = resolved;
    dom.modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === resolved;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-checked', String(active));
    });
    if (dom.diffPicker) dom.diffPicker.hidden = resolved === 'endless';
    if (dom.endlessSummary) dom.endlessSummary.hidden = resolved !== 'endless';
    if (dom.btnStart) {
      dom.btnStart.textContent = resolved === 'endless' ? '無限ラッシュ開始！' : '発車スタート！';
    }
    if (dom.ingredientsSectionTitle) {
      dom.ingredientsSectionTitle.textContent = resolved === 'endless'
        ? CONFIG.ENDLESS.sectionTitle
        : getCurrentDifficulty().sectionTitle;
    }
    if (resolved === 'endless') {
      dom.app.dataset.difficulty = 'normal';
      scoreState.bestScore = loadEndlessBest();
    } else {
      dom.app.dataset.difficulty = gameState.difficulty;
      scoreState.bestScore = loadBestScore(gameState.difficulty);
    }
    updateStartBestDisplay();
  }

  function setDifficulty(diffId) {
    const resolved = CONFIG.DIFFICULTIES[diffId] ? diffId : 'normal';
    const diff = CONFIG.DIFFICULTIES[resolved];
    gameState.difficulty = resolved;
    if (!isEndlessMode()) {
      dom.app.dataset.difficulty = resolved;
      if (dom.ingredientsSectionTitle) {
        dom.ingredientsSectionTitle.textContent = diff.sectionTitle;
      }
      scoreState.bestScore = loadBestScore(resolved);
    }
    if (dom.diffDesc) dom.diffDesc.textContent = diff.desc;
    dom.diffTabs.forEach((tab) => {
      const active = tab.dataset.diff === resolved;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-checked', String(active));
    });
    updateStartBestDisplay();
  }

  /* =========================================================
   * DOM参照キャッシュ（毎フレーム再取得・innerHTML再生成を防止）
   * ========================================================= */
  const dom = {
    app: document.getElementById('app'),
    okomeBadge: document.getElementById('okome-badge'),
    hudTimeBox: document.getElementById('hud-time-box'),
    hudTimeLabel: document.getElementById('hud-time-label'),
    hudTime: document.getElementById('hud-time'),
    hudLives: document.getElementById('hud-lives'),
    hudLifeIcons: Array.from(document.querySelectorAll('#hud-lives .hud-life-icon')),
    timeExtendPop: document.getElementById('time-extend-pop'),
    hudScoreLabel: document.getElementById('hud-score-label'),
    hudScore: document.getElementById('hud-score'),
    hudScoreSub: document.getElementById('hud-score-sub'),
    hudComboBox: document.getElementById('hud-combo-box'),
    hudComboLabel: document.getElementById('hud-combo-label'),
    hudCombo: document.getElementById('hud-combo'),
    hudComboCount: document.getElementById('hud-combo-count'),
    btnMute: document.getElementById('btn-mute'),
    muteIcon: document.getElementById('mute-icon'),
    btnPause: document.getElementById('btn-pause'),
    bannerToast: document.getElementById('banner-toast'),
    phaseBadge: document.getElementById('phase-badge'),
    stationStage: document.getElementById('station-stage'),
    cutinOverlay: document.getElementById('cutin-overlay'),
    calloutText: document.getElementById('callout-text'),
    workbenchesSection: document.getElementById('workbenches-section'),
    ingredientsSectionTitle: document.getElementById('ingredients-section-title'),

    screenStart: document.getElementById('screen-start'),
    screenPause: document.getElementById('screen-pause'),
    screenResult: document.getElementById('screen-result'),
    modeTabs: Array.from(document.querySelectorAll('.mode-tab')),
    diffPicker: document.getElementById('diff-picker'),
    endlessSummary: document.getElementById('endless-summary'),
    diffTabs: Array.from(document.querySelectorAll('.diff-tab')),
    diffDesc: document.getElementById('diff-desc'),
    startBestText: document.getElementById('start-best-text'),
    startBestValue: document.getElementById('start-best-value'),
    startBestUnit: document.getElementById('start-best-unit'),
    btnStart: document.getElementById('btn-start'),
    screenHowto: document.getElementById('screen-howto'),
    btnOpenHowto: document.getElementById('btn-open-howto'),
    btnHowtoClose: document.getElementById('btn-howto-close'),
    howtoFirstBadge: document.getElementById('howto-first-badge'),
    screenPrivacy: document.getElementById('screen-privacy'),
    btnOpenPrivacy: document.getElementById('btn-open-privacy'),
    btnPrivacyClose: document.getElementById('btn-privacy-close'),
    howtoViewport: document.getElementById('howto-viewport'),
    howtoPageNum: document.getElementById('howto-page-num'),
    howtoPages: Array.from(document.querySelectorAll('.howto-page')),
    howtoDots: Array.from(document.querySelectorAll('.howto-dot')),
    btnHowtoPrev: document.getElementById('btn-howto-prev'),
    btnHowtoNext: document.getElementById('btn-howto-next'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRetry: document.getElementById('btn-pause-retry'),
    btnPauseTitle: document.getElementById('btn-pause-title'),
    btnRetry: document.getElementById('btn-retry'),
    btnShareX: document.getElementById('btn-share-x'),
    btnResultTitle: document.getElementById('btn-result-title'),
    btnStartRanking: document.getElementById('btn-start-ranking'),
    btnResultRanking: document.getElementById('btn-result-ranking'),
    screenRanking: document.getElementById('screen-ranking'),
    rankingStatus: document.getElementById('ranking-status'),
    rankingList: document.getElementById('ranking-list'),
    rankingDiffTabs: Array.from(document.querySelectorAll('.ranking-diff-tab')),
    btnRankingClose: document.getElementById('btn-ranking-close'),

    resultCard: document.getElementById('result-card'),
    resultDiffHead: document.getElementById('result-diff-head'),
    resultDiffPill: document.getElementById('result-diff-pill'),
    resultAwards: document.getElementById('result-awards'),
    noMissPill: document.getElementById('no-miss-pill'),
    resultRankPreview: document.getElementById('result-rank-preview'),
    resultRankingForm: document.getElementById('result-ranking-form'),
    resultRankingName: document.getElementById('result-ranking-name'),
    btnResultRankingSubmit: document.getElementById('btn-result-ranking-submit'),
    resultScore: document.getElementById('result-score'),
    resultScoreUnit: document.getElementById('result-score-unit'),
    resultBest: document.getElementById('result-best'),
    resultBestUnit: document.getElementById('result-best-unit'),
    resultStatLabel1: document.getElementById('result-stat-label-1'),
    resultStatLabel2: document.getElementById('result-stat-label-2'),
    resultStatLabel3: document.getElementById('result-stat-label-3'),
    resultStatLabel4: document.getElementById('result-stat-label-4'),
    resultServed: document.getElementById('result-served'),
    resultExpired: document.getElementById('result-expired'),
    resultMaxCombo: document.getElementById('result-max-combo'),
    resultComment: document.getElementById('result-comment'),
    resultDelayChip: document.getElementById('result-delay-chip'),
    resultDelaySec: document.getElementById('result-delay-sec'),
    newBestTag: document.getElementById('new-best-tag'),

    customerSlots: [0, 1, 2].map((i) => {
      const root = document.getElementById(`customer-slot-${i}`);
      const chips = Array.from(root.querySelectorAll('.order-chip')).map((chip) => ({
        root: chip,
        use: chip.querySelector('use'),
        name: chip.querySelector('.order-name'),
      }));
      return {
        root,
        avatarUse: root.querySelector('.person-base'),
        chips,
        patienceFill: root.querySelector('.patience-fill'),
        patienceSec: root.querySelector('.patience-sec'),
        popupLayer: root.querySelector('.popup-layer'),
      };
    }),

    benches: [0, 1, 2].map((i) => {
      const root = document.getElementById(`bench-slot-${i}`);
      return {
        root,
        main: root.querySelector('.bench-main'),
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
    },

    prepItems: {
      salmon: {
        btn: document.getElementById('btn-prep-salmon'),
        stockText: document.getElementById('salmon-stock-text'),
        freshSlots: Array.from(document.querySelectorAll('#salmon-fresh-slots .fresh-slot')).map((el) => ({
          root: el,
          fill: el.querySelector('.fresh-fill'),
        })),
        actionText: document.getElementById('salmon-action-text'),
        progress: document.getElementById('salmon-progress'),
      },
      tenmusu: {
        btn: document.getElementById('btn-prep-tenmusu'),
        stockText: document.getElementById('tenmusu-stock-text'),
        freshSlots: Array.from(document.querySelectorAll('#tenmusu-fresh-slots .fresh-slot')).map((el) => ({
          root: el,
          fill: el.querySelector('.fresh-fill'),
        })),
        actionText: document.getElementById('tenmusu-action-text'),
        progress: document.getElementById('tenmusu-progress'),
      },
    },

    makeBtns: {
      ume: {
        btn: document.getElementById('btn-make-ume'),
        action: document.getElementById('make-action-ume'),
        demand: document.getElementById('demand-ume'),
      },
      konbu: {
        btn: document.getElementById('btn-make-konbu'),
        action: document.getElementById('make-action-konbu'),
        demand: document.getElementById('demand-konbu'),
      },
      salmon: {
        btn: document.getElementById('btn-make-salmon'),
        action: document.getElementById('make-action-salmon'),
        demand: document.getElementById('demand-salmon'),
      },
      tenmusu: {
        btn: document.getElementById('btn-make-tenmusu'),
        action: document.getElementById('make-action-tenmusu'),
        demand: document.getElementById('demand-tenmusu'),
      },
    },
  };

  /* =========================================================
   * ユーティリティ & 演出フィードバック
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
    if (isEndlessMode()) {
      if (gameState.wave >= 5) return `第${gameState.wave}便！限界突破ラッシュ！`;
      if (gameState.wave >= 3) return `第${gameState.wave}便！ホームは大混雑！`;
      return `第${gameState.wave}便！どんどんさばけ！`;
    }
    if (gameState.remaining <= 10) return 'まもなく発車！最後の一押し！';
    if (gameState.remaining <= 30) return '残り30秒！ここからが本番だ！';
    return 'さあ握れ！ホームは大盛況！';
  }

  const TRAIN_LIVERIES = [
    'yamanote',
    'keihin',
    'osaka-orange',
    'sobu',
    'hankyu',
    'keikyu-red',
    'nankai-southern',
    'shinkansen',
  ];
  const RARE_TRAIN_LIVERY = 'doctor-yellow';
  const RARE_TRAIN_CHANCE = 0.05;

  function pickTrainLivery(excludeLivery = null) {
    if (excludeLivery !== RARE_TRAIN_LIVERY && Math.random() < RARE_TRAIN_CHANCE) {
      return RARE_TRAIN_LIVERY;
    }
    const pool = TRAIN_LIVERIES.filter((id) => id !== excludeLivery);
    const list = pool.length > 0 ? pool : TRAIN_LIVERIES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function applyTrainLivery(liveryId) {
    gameState.trainLivery = liveryId;
    if (dom.stationStage) {
      dom.stationStage.dataset.livery = liveryId;
    }
  }

  function setTrainState(state) {
    gameState.trainState = state;
    if (dom.stationStage) {
      dom.stationStage.dataset.train = state;
    }
  }

  function showCallout(text, variant = 'count') {
    if (!dom.cutinOverlay || !dom.calloutText) return;
    dom.calloutText.textContent = text;
    dom.cutinOverlay.dataset.variant = variant;
    dom.cutinOverlay.classList.remove('is-hidden');
    // カットインのアニメーション再再生
    const band = dom.cutinOverlay.querySelector('.cutin-band');
    const burst = dom.cutinOverlay.querySelector('.cutin-burst-wrap');
    if (band) {
      band.style.animation = 'none';
      void band.offsetWidth;
      band.style.animation = '';
    }
    if (burst) {
      burst.style.animation = 'none';
      void burst.offsetWidth;
      burst.style.animation = '';
    }
  }

  function hideCallout() {
    if (dom.cutinOverlay) {
      dom.cutinOverlay.classList.add('is-hidden');
    }
  }

  function applyTimeExtension(addSec, reasonText) {
    if (isEndlessMode()) return 0;
    const room = CONFIG.TIME_EXTEND.maxTotalSec - gameState.bonusTimeAdded;
    if (room <= 0.001 || addSec <= 0) return 0;
    const actual = Math.min(room, addSec);
    gameState.bonusTimeAdded = Math.round((gameState.bonusTimeAdded + actual) * 10) / 10;
    gameState.remaining = Math.max(0, CONFIG.GAME_DURATION + gameState.bonusTimeAdded - gameState.elapsed);

    SoundFX.playTimeExtend();
    pulseClass(dom.hudTimeBox, 'is-extended', 520);
    if (dom.timeExtendPop) {
      dom.timeExtendPop.textContent = `+${actual.toFixed(1)}s 遅延!`;
      dom.timeExtendPop.classList.remove('is-show');
      void dom.timeExtendPop.offsetWidth;
      dom.timeExtendPop.classList.add('is-show');
    }
    showToast(`${reasonText} +${actual.toFixed(1)}秒！`, 'good', 1800);
    return actual;
  }

  function setMood(mood, duration = CONFIG.MOOD_HOLD_SEC) {
    gameState.mood = mood;
    gameState.moodTimer = duration;
    dom.okomeBadge.dataset.mood = mood;
  }

  function pulseClass(el, className, durationMs = 340) {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    setTimeout(() => el.classList.remove(className), durationMs);
  }

  function spawnPopup(slotIndex, text, variant = 'good') {
    const slot = dom.customerSlots[slotIndex];
    if (!slot) return;
    const pop = document.createElement('div');
    pop.className = 'float-pop';
    if (variant === 'fresh') pop.classList.add('is-fresh');
    if (variant === 'bad') pop.classList.add('is-bad');
    if (variant === 'safe') pop.classList.add('is-safe');
    pop.textContent = text;
    slot.popupLayer.appendChild(pop);
    setTimeout(() => pop.remove(), 900);
  }

  function getEndlessPhase(wave = gameState.wave) {
    const w = Math.max(1, wave);
    let patienceBase;
    let patienceJitter;
    let spawnDelay;
    let doubleOrderChance;
    if (w === 1) {
      patienceBase = 16.0;
      patienceJitter = 1.5;
      spawnDelay = 0.95;
      doubleOrderChance = 0.12;
    } else if (w === 2) {
      patienceBase = 13.5;
      patienceJitter = 1.2;
      spawnDelay = 0.72;
      doubleOrderChance = 0.25;
    } else if (w === 3) {
      patienceBase = 11.5;
      patienceJitter = 1.0;
      spawnDelay = 0.55;
      doubleOrderChance = 0.40;
    } else if (w === 4) {
      patienceBase = 9.8;
      patienceJitter = 0.8;
      spawnDelay = 0.42;
      doubleOrderChance = 0.55;
    } else {
      const over = w - 5;
      patienceBase = Math.max(6.4, 8.6 - over * 0.4);
      patienceJitter = 0.6;
      spawnDelay = Math.max(0.24, 0.34 - over * 0.03);
      doubleOrderChance = Math.min(0.78, 0.68 + over * 0.03);
    }
    const maxCustomers = (w === 1 && scoreState.customersServed < 3) ? 2 : 3;
    return {
      name: `第${w}便`,
      maxCustomers,
      patienceBase,
      patienceJitter,
      spawnDelay,
      doubleOrderChance,
    };
  }

  function startEndlessTrainSwap() {
    gameState.endlessNextLivery = pickTrainLivery(gameState.trainLivery);
    gameState.endlessSwapStage = 'closing';
    gameState.endlessSwapTimer = 0;
    setTrainState('closing');
  }

  function stepEndlessTrainSwap(dt) {
    if (!gameState.endlessSwapStage) return;
    gameState.endlessSwapTimer += dt;
    if (gameState.endlessSwapStage === 'closing' && gameState.endlessSwapTimer >= CONFIG.ENDLESS.swapCloseSec) {
      gameState.endlessSwapStage = 'departing';
      gameState.endlessSwapTimer = 0;
      setTrainState('departing');
    } else if (gameState.endlessSwapStage === 'departing' && gameState.endlessSwapTimer >= CONFIG.ENDLESS.swapDepartSec) {
      const nextLivery = gameState.endlessNextLivery || pickTrainLivery(gameState.trainLivery);
      gameState.endlessNextLivery = null;
      setTrainState('waiting');
      applyTrainLivery(nextLivery);
      if (dom.stationStage) void dom.stationStage.offsetWidth;
      setTrainState('arriving');
      gameState.endlessSwapStage = 'arriving';
      gameState.endlessSwapTimer = 0;
      if (nextLivery === RARE_TRAIN_LIVERY) {
        showToast(`第${gameState.wave}便！珍しい黄色い電車が到着！`, 'good', 2400);
      } else {
        showToast(`第${gameState.wave}便がホームに到着！スピードアップ！`, gameState.wave >= 3 ? 'rush' : 'warn', 2100);
      }
    } else if (gameState.endlessSwapStage === 'arriving' && gameState.endlessSwapTimer >= CONFIG.ENDLESS.swapArriveSec) {
      setTrainState('open');
      gameState.endlessSwapStage = null;
      gameState.endlessSwapTimer = 0;
    }
  }

  function getCurrentPhase(elapsed = gameState.elapsed) {
    if (isEndlessMode()) {
      return getEndlessPhase(gameState.wave);
    }
    if (gameState.remaining <= 10 && gameState.screen !== 'countdown') {
      return CONFIG.PHASES[CONFIG.PHASES.length - 1];
    }
    if (gameState.remaining <= 30 && gameState.screen !== 'countdown') {
      return CONFIG.PHASES[3];
    }
    for (let i = 2; i >= 0; i -= 1) {
      if (elapsed >= CONFIG.PHASES[i].start) {
        return CONFIG.PHASES[i];
      }
    }
    return CONFIG.PHASES[0];
  }

  function getComboMultiplier(comboCount) {
    const steps = Math.min(Math.round((CONFIG.SCORE.comboMaxMultiplier - 1) / CONFIG.SCORE.comboStep), comboCount);
    return (10 + steps) / 10;
  }

  function isStockFresh(timestamp) {
    return (gameState.elapsed - timestamp) <= CONFIG.INGREDIENTS.salmon.freshWindow;
  }

  function countFreshStocks(type) {
    const cfg = CONFIG.INGREDIENTS[type];
    const p = prepState[type];
    if (!p) return 0;
    return p.stocks.filter((t) => gameState.elapsed - t <= cfg.freshWindow).length;
  }

  /* =========================================================
   * 仕込みロジック（炊飯器・鮭焼き網・天ぷら鍋）
   * ========================================================= */
  function startPrepRice() {
    if (gameState.screen !== 'playing') return;
    if (riceState.cooking) {
      pulseClass(dom.prepRice.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast('おっと、いま炊飯の真っ最中だ！', 'warn', 1300);
      return;
    }
    if (riceState.count >= CONFIG.RICE.max) {
      pulseClass(dom.prepRice.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast('ご飯はもう満タンだ！', 'warn', 1300);
      return;
    }
    riceState.cooking = true;
    riceState.progress = 0;
    gameState.didPrepOnce = true;
    SoundFX.playRiceStart();
    showToast('炊飯スイッチオン！', 'good', 1400);
  }

  function startPrepIngredient(type, fromMakeFallback = false) {
    if (gameState.screen !== 'playing') return false;
    if (type === 'tenmusu' && !getCurrentDifficulty().allowTenmusu) return false;
    const cfg = CONFIG.INGREDIENTS[type];
    const p = prepState[type];
    const ui = dom.prepItems[type];
    if (!cfg || !p || !cfg.needsPrep) return false;

    if (p.cooking) {
      pulseClass(ui.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast(`${cfg.name}、いま仕込みの真っ最中だ！`, 'warn', 1300);
      return false;
    }
    if (p.stocks.length >= cfg.maxStock) {
      pulseClass(ui.btn, 'is-error-flash', 300);
      SoundFX.playError();
      showToast(`${cfg.name}の在庫はもう満タンだ！`, 'warn', 1300);
      return false;
    }

    p.cooking = true;
    p.progress = 0;
    gameState.didPrepOnce = true;
    SoundFX.playPrepStart();
    const cookWord = type === 'salmon' ? 'ジュージュー焼き始め！' : 'パチパチ揚げ始め！';
    showToast(fromMakeFallback ? `切らした！${cookWord}` : cookWord, 'good', 1400);
    return true;
  }

  function consumePrepStock(type) {
    const cfg = CONFIG.INGREDIENTS[type];
    const p = prepState[type];
    if (!p || p.stocks.length === 0) return { ok: false, isFresh: false };

    // できたて有効な在庫があればそのうち最も古いものから消費してボーナスを活かす
    const freshIdx = p.stocks.findIndex((t) => gameState.elapsed - t <= cfg.freshWindow);
    if (freshIdx !== -1) {
      p.stocks.splice(freshIdx, 1);
      return { ok: true, isFresh: true };
    }
    // なければ先頭（FIFO）を消費
    p.stocks.shift();
    return { ok: true, isFresh: false };
  }

  /* =========================================================
   * 握る・海苔を巻く・廃棄ロジック
   * ========================================================= */
  function handleMakeButton(type) {
    if (gameState.screen !== 'playing') return;
    if (type === 'tenmusu' && !getCurrentDifficulty().allowTenmusu) return;
    const cfg = CONFIG.INGREDIENTS[type];
    if (!cfg) return;

    // 仕込み具材で在庫0のときは仕込み開始を補助（上の仕込みボタンも強調）
    if (cfg.needsPrep && prepState[type].stocks.length === 0) {
      startPrepIngredient(type, true);
      pulseClass(dom.prepItems[type].btn, 'is-done-flash', 320);
      return;
    }

    // ご飯不足
    if (riceState.count <= 0) {
      pulseClass(dom.makeBtns[type].btn, 'is-error-flash', 300);
      pulseClass(dom.prepRice.btn, 'is-error-flash', 320);
      SoundFX.playError();
      setMood('panic', 0.9);
      showToast('あっ、ご飯が空っぽ！', 'error', 1600);
      return;
    }

    // 空き作業台チェック
    const emptyIdx = workbenches.findIndex((b) => b.state === 'empty');
    if (emptyIdx === -1) {
      pulseClass(dom.makeBtns[type].btn, 'is-error-flash', 300);
      pulseClass(dom.workbenchesSection, 'is-full-flash', 320);
      SoundFX.playError();
      setMood('panic', 0.9);
      showToast('作業台がパンク寸前！', 'error', 1700);
      return;
    }

    // 在庫を同期的に消費して連打でのマイナス在庫を防ぐ
    let isFresh = false;
    if (cfg.needsPrep) {
      const consumed = consumePrepStock(type);
      if (!consumed.ok) {
        startPrepIngredient(type, true);
        return;
      }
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

    SoundFX.playRollStart();
    if (isFresh) {
      showToast(`アツアツ${cfg.name}、握り開始っ！`, 'good', 1200);
    }
    renderFrame();
  }

  function handleBenchTap(index) {
    if (gameState.screen !== 'playing') return;
    const bench = workbenches[index];
    if (!bench) return;

    if (bench.state === 'wait_nori') {
      bench.state = 'wrapping';
      bench.progress = 0;
      bench.duration = CONFIG.WORKBENCH.wrapTime;
      SoundFX.playWrapStart();
      renderFrame();
    } else if (bench.state === 'stocked') {
      // 該当客がまだいない作り置きをタップした場合、軽い案内
      const cfg = CONFIG.INGREDIENTS[bench.type];
      showToast(`${cfg.name}は作り置き中（客が来ると自動提供）`, 'info', 1300);
    }
  }

  function handleBenchDiscard(index, event) {
    event.stopPropagation();
    if (gameState.screen !== 'playing') return;
    const bench = workbenches[index];
    if (!bench) return;

    // 握り中・海苔待ち・作り置きを廃棄可能（海苔巻き中は誤爆防止で除外）
    if (bench.state !== 'rolling' && bench.state !== 'wait_nori' && bench.state !== 'stocked') {
      return;
    }

    const oldTypeName = CONFIG.INGREDIENTS[bench.type]?.name || 'おにぎり';
    bench.state = 'empty';
    bench.type = null;
    bench.progress = 0;
    bench.duration = 0;
    bench.isFresh = false;
    bench.stockedAt = 0;

    if (scoreState.combo > 0) {
      scoreState.combo = 0;
      showToast(`泣く泣く廃棄！切り替えてこ！`, 'error', 1800);
    } else {
      showToast(`${oldTypeName}を廃棄！次いこう！`, 'warn', 1400);
    }
    SoundFX.playDiscard();
    setMood('shock', 0.9);
    renderFrame();
  }

  /* =========================================================
   * 提供・作り置き・スコア計算
   * ========================================================= */
  function findBestCustomerFor(type) {
    let best = null;
    for (let s = 0; s < customers.length; s += 1) {
      const c = customers[s];
      if (!c) continue;
      const itemIdx = c.items.findIndex((item) => !item.served && item.type === type);
      if (itemIdx === -1) continue;
      if (!best || c.timeLeft < best.timeLeft) {
        best = { slot: s, itemIdx, timeLeft: c.timeLeft };
      }
    }
    return best;
  }

  function serveToCustomer(slotIdx, itemIdx, type, isFresh, fromStock) {
    const c = customers[slotIdx];
    if (!c) return false;
    const item = c.items[itemIdx];
    if (!item || item.served) return false;

    const cfg = CONFIG.INGREDIENTS[type];
    const diff = getCurrentDifficulty();
    const mult = getComboMultiplier(scoreState.combo);
    const speedBonus = Math.floor(Math.max(0, c.timeLeft)) * CONFIG.SCORE.speedBonusPerSec;
    const freshBonus = (isFresh && !fromStock) ? CONFIG.SCORE.freshBonus : 0;
    const expressBonus = c.isExpress ? diff.expressBonusScore : 0;
    const gained = Math.floor((cfg.baseScore + speedBonus + freshBonus + expressBonus) * mult);

    item.served = true;
    scoreState.score += gained;
    scoreState.servedCount += 1;
    scoreState.combo += 1;
    if (scoreState.combo > scoreState.maxCombo) {
      scoreState.maxCombo = scoreState.combo;
    }

    SoundFX.playServe(scoreState.combo, freshBonus > 0 || c.isExpress);
    setMood('happy', 0.75);
    pulseClass(dom.customerSlots[slotIdx].root, 'is-served-flash', 320);
    pulseClass(dom.hudComboBox, 'hud-combo-bump', 240);

    const popLabel = c.isExpress
      ? `特急! +${gained}`
      : freshBonus > 0
        ? `できたて! +${gained}`
        : fromStock
          ? `即提供! +${gained}`
          : `+${gained}`;
    spawnPopup(slotIdx, popLabel, (freshBonus > 0 || c.isExpress) ? 'fresh' : 'good');

    // 「なぜか」電車の発車時刻が遅れる（制限時間延長）判定
    let extendSec = 0;
    let extendReason = '';
    const isComboMilestone = scoreState.combo >= CONFIG.TIME_EXTEND.comboStep &&
      scoreState.combo % CONFIG.TIME_EXTEND.comboStep === 0;
    if (freshBonus > 0) {
      extendSec += CONFIG.TIME_EXTEND.freshBonusSec;
      extendReason = 'うますぎて車掌が待った！';
    }
    if (c.isExpress) {
      extendSec += diff.expressDelaySec;
      extendReason = '特急のお客さんに感謝された！';
    }
    if (isComboMilestone) {
      extendSec += CONFIG.TIME_EXTEND.comboBonusSec;
      extendReason = `${scoreState.combo}連チャンでなぜか電車が遅延！`;
    }

    let extendedActual = 0;
    if (extendSec > 0) {
      extendedActual = applyTimeExtension(extendSec, extendReason);
    }

    if (extendedActual <= 0) {
      if (freshBonus > 0) {
        showToast('アツアツ直行！うまいやつ！', 'good', 1500);
      } else if (fromStock) {
        showToast('待ち時間ゼロ！神スピード！', 'good', 1500);
      } else if (isComboMilestone) {
        const msg = scoreState.combo >= 20
          ? `${scoreState.combo}連チャン！もう誰にも止められない！`
          : scoreState.combo >= 15
            ? '15連チャン！神がかってきた！'
            : scoreState.combo >= 10
              ? '10連チャン！手が止まらない！'
              : '5連チャン！ノってきた！';
        showToast(msg, 'good', 1700);
      }
    }

    // 客の全注文が完了したら退店→次客タイマー設定
    const allServed = c.items.every((it) => it.served);
    if (allServed) {
      customers[slotIdx] = null;
      scoreState.customersServed += 1;
      if (isEndlessMode()) {
        const nextWave = Math.floor(scoreState.customersServed / CONFIG.ENDLESS.customersPerWave) + 1;
        if (nextWave > gameState.wave) {
          gameState.wave = nextWave;
          SoundFX.playBell(nextWave >= 5);
          showToast(`第${nextWave}便へ出発！ペースアップ！`, nextWave >= 3 ? 'rush' : 'warn', 2000);
          startEndlessTrainSwap();
        }
      }
      slotSpawnTimers[slotIdx] = getCurrentPhase().spawnDelay;
    }
    return true;
  }

  function completeWrapping(benchIdx) {
    const bench = workbenches[benchIdx];
    const type = bench.type;
    const target = findBestCustomerFor(type);

    if (target) {
      const ok = serveToCustomer(target.slot, target.itemIdx, type, bench.isFresh, false);
      if (ok) {
        bench.state = 'empty';
        bench.type = null;
        bench.progress = 0;
        bench.duration = 0;
        bench.isFresh = false;
        bench.stockedAt = 0;
        return;
      }
    }

    // 該当客がいなければ作業台に作り置きとして残す（冷めるためできたては解除）
    bench.state = 'stocked';
    bench.progress = 1;
    bench.duration = 0;
    bench.isFresh = false;
    bench.stockedAt = gameState.elapsed;
    showToast(`${CONFIG.INGREDIENTS[type].name}はひとまず作り置き！`, 'info', 1400);
  }

  function tryAutoServeStocked() {
    // 作り置きを古い順に見て、注文と一致すれば自動提供
    const stockedIndices = workbenches
      .map((b, idx) => ({ idx, b }))
      .filter(({ b }) => b.state === 'stocked')
      .sort((a, b) => a.b.stockedAt - b.b.stockedAt);

    for (const { idx, b } of stockedIndices) {
      const target = findBestCustomerFor(b.type);
      if (!target) continue;
      if (serveToCustomer(target.slot, target.itemIdx, b.type, false, true)) {
        b.state = 'empty';
        b.type = null;
        b.progress = 0;
        b.duration = 0;
        b.isFresh = false;
        b.stockedAt = 0;
      }
    }
  }

  /* =========================================================
   * 客の生成・抽選（偏り防止・2個注文制御）
   * ========================================================= */
  function countActivePendingOrders(type) {
    let count = 0;
    for (const c of customers) {
      if (!c) continue;
      for (const item of c.items) {
        if (!item.served && item.type === type) count += 1;
      }
    }
    return count;
  }

  function pickWeightedIngredient(candidates) {
    const total = candidates.reduce((sum, key) => sum + CONFIG.INGREDIENTS[key].weight, 0);
    let r = Math.random() * total;
    for (const key of candidates) {
      r -= CONFIG.INGREDIENTS[key].weight;
      if (r <= 0) return key;
    }
    return candidates[0];
  }

  function getAllowedIngredients({ allowPrep = true } = {}) {
    const endless = isEndlessMode();
    const diff = getCurrentDifficulty();
    let keys = CONFIG.INGREDIENT_ORDER.slice();

    if (!endless && !diff.allowTenmusu) {
      keys = keys.filter((k) => k !== 'tenmusu');
    }

    if (!allowPrep) {
      return keys.filter((k) => !CONFIG.INGREDIENTS[k].needsPrep);
    }

    // 難易度ごとの天むす解放タイミング（無限ラッシュは最初から解放）
    if (!endless && gameState.elapsed < diff.tenmusuUnlockTime) {
      keys = keys.filter((k) => k !== 'tenmusu');
    }

    // 残り8秒以下で在庫0かつ仕込み中でない天むすは新規に出さない（90秒モードのみ）
    if (
      !endless &&
      gameState.remaining <= CONFIG.TENMUSU_END_GUARD_TIME &&
      prepState.tenmusu.stocks.length === 0 &&
      !prepState.tenmusu.cooking
    ) {
      keys = keys.filter((k) => k !== 'tenmusu');
    }

    // 同じ仕込み具材が盤面に3個以上並ばないよう制限
    for (const pKey of CONFIG.PREP_INGREDIENTS) {
      if (countActivePendingOrders(pKey) >= CONFIG.MAX_SAME_PREP_ORDERS) {
        keys = keys.filter((k) => k !== pKey);
      }
    }

    return keys.length > 0 ? keys : ['ume', 'konbu'];
  }

  function spawnCustomer(slotIdx) {
    const endless = isEndlessMode();
    const phase = getCurrentPhase();
    const diff = getCurrentDifficulty();
    gameState.spawnedTotal += 1;
    const isExpress = !endless && (gameState.spawnedTotal % CONFIG.EXPRESS_CUSTOMER.everyN === 0);

    let items = [];
    if (isExpress) {
      const expressCandidates = getAllowedIngredients({ allowPrep: true });
      const expressType = pickWeightedIngredient(expressCandidates);
      items = [{ type: expressType, served: false }];
    } else if (gameState.isFirstPlay && gameState.spawnedTotal === 1) {
      // 初回プレイの最初の2人は理解しやすい順に出す
      items = [{ type: Math.random() < 0.5 ? 'ume' : 'konbu', served: false }];
    } else if (gameState.isFirstPlay && gameState.spawnedTotal === 2) {
      items = [{ type: 'salmon', served: false }];
    } else {
      const firstCandidates = getAllowedIngredients({ allowPrep: true });
      const firstType = pickWeightedIngredient(firstCandidates);
      items.push({ type: firstType, served: false });

      let doubleChance = 0;
      if (endless) {
        doubleChance = phase.doubleOrderChance;
      } else {
        const baseDouble = phase.doubleOrderChance > 0
          ? phase.doubleOrderChance
          : (diff.allowDoubleOrder && gameState.elapsed >= diff.doubleOrderStart ? 0.20 : 0);
        doubleChance = diff.allowDoubleOrder
          ? Math.min(0.6, baseDouble * diff.doubleChanceScale)
          : 0;
      }
      if (doubleChance > 0 && Math.random() < doubleChance) {
        // 仕込み具材2個同時は避けて理不尽詰まりを防止
        const allowSecondPrep = !CONFIG.INGREDIENTS[firstType].needsPrep;
        const secondCandidates = getAllowedIngredients({ allowPrep: allowSecondPrep });
        const secondType = pickWeightedIngredient(secondCandidates);
        items.push({ type: secondType, served: false });
      }
    }

    let maxTime;
    if (isExpress) {
      const firstCfg = CONFIG.INGREDIENTS[items[0].type];
      maxTime = Math.max(diff.expressPatience, firstCfg.needsPrep ? firstCfg.prepTime + 3.5 : diff.expressPatience);
    } else if (endless) {
      const jitter = (Math.random() * 2 - 1) * phase.patienceJitter;
      maxTime = Math.max(6.0, phase.patienceBase + jitter);
      if (items.length === 2) {
        maxTime += Math.max(1.8, CONFIG.DOUBLE_ORDER_PATIENCE_BONUS - (gameState.wave - 1) * 0.3);
      }
    } else {
      const jitter = (Math.random() * 2 - 1) * phase.patienceJitter;
      maxTime = Math.max(8, phase.patienceBase + diff.patienceOffset + jitter);
      if (items.length === 2) {
        maxTime += CONFIG.DOUBLE_ORDER_PATIENCE_BONUS;
      }
    }

    // 他スロットと被りにくい乗客アバターを選ぶ
    const usedAvatars = new Set(customers.filter(Boolean).map((c) => c.avatarId));
    const avatarCandidates = [];
    for (let a = 0; a < CONFIG.CUSTOMER_AVATAR_COUNT; a += 1) {
      if (!usedAvatars.has(a)) avatarCandidates.push(a);
    }
    const avatarPool = avatarCandidates.length > 0
      ? avatarCandidates
      : Array.from({ length: CONFIG.CUSTOMER_AVATAR_COUNT }, (_, a) => a);
    const avatarId = avatarPool[Math.floor(Math.random() * avatarPool.length)];

    // 気質（怒る人／困る人）を割り当て（他客と偏りにくくする）
    const activeTempers = customers.filter(Boolean).map((c) => c.temper);
    const angryCount = activeTempers.filter((t) => t === 'angry').length;
    const flusteredCount = activeTempers.filter((t) => t === 'flustered').length;
    let temper;
    if (angryCount > flusteredCount) temper = 'flustered';
    else if (flusteredCount > angryCount) temper = 'angry';
    else temper = Math.random() < 0.5 ? 'angry' : 'flustered';

    customers[slotIdx] = {
      id: gameState.nextCustomerId += 1,
      avatarId,
      temper,
      items,
      maxTime,
      timeLeft: maxTime,
      dangerWarned: false,
      isExpress,
    };

    if (isExpress) {
      SoundFX.playExpressArrive();
      showToast('特急のお客さん到着！ボーナスチャンス！', 'warn', 1800);
    }

    // 作り置きがあれば即座に自動提供
    tryAutoServeStocked();
  }

  function expireCustomer(slotIdx) {
    const expired = customers[slotIdx];
    customers[slotIdx] = null;
    if (expired) {
      leavingCustomers[slotIdx] = {
        avatarId: expired.avatarId,
        temper: expired.temper,
        timer: CONFIG.EXPIRE_LEAVE_SEC,
      };
    }
    slotSpawnTimers[slotIdx] = Math.max(getCurrentPhase().spawnDelay, CONFIG.EXPIRE_LEAVE_SEC + 0.25);

    if (expired && expired.isExpress) {
      SoundFX.playExpressMiss();
      spawnPopup(slotIdx, '特急発車… (セーフ)', 'safe');
      showToast('特急は行っちゃった！コンボは継続！', 'info', 1800);
      return false;
    }

    scoreState.score = Math.max(0, scoreState.score - CONFIG.SCORE.expirePenalty);
    scoreState.expiredCount += 1;
    scoreState.combo = 0;

    SoundFX.playExpire();
    setMood('shock', 1.1);

    if (isEndlessMode()) {
      gameState.lives = Math.max(0, gameState.lives - 1);
      pulseClass(dom.hudTimeBox, 'hud-life-lost', 480);
      spawnPopup(slotIdx, gameState.lives > 0 ? `ミス! 残${gameState.lives}` : '閉店！', 'bad');
      if (gameState.lives <= 0) {
        startEndingSequence('閉店！');
        return true;
      }
      showToast(`おにぎりライフ -1！（残り${gameState.lives}）`, 'error', 2000);
      return false;
    }

    spawnPopup(slotIdx, `発車! -${CONFIG.SCORE.expirePenalty}`, 'bad');
    const msg = expired && expired.temper === 'angry'
      ? 'プンプン！お客さんが帰っちゃった！'
      : 'あわわ！電車に行かれちゃった！';
    showToast(msg, 'error', 2000);
    return false;
  }

  /* =========================================================
   * ゲーム更新ループ（実時刻差分・フレームレート非依存）
   * ========================================================= */
  function stepSimulation(dt) {
    const endless = isEndlessMode();
    gameState.elapsed += dt;
    if (!endless) {
      gameState.remaining = Math.max(0, CONFIG.GAME_DURATION + gameState.bonusTimeAdded - gameState.elapsed);
    }

    // 退場アニメーション中の客タイマー更新
    for (let s = 0; s < leavingCustomers.length; s += 1) {
      if (!leavingCustomers[s]) continue;
      leavingCustomers[s].timer -= dt;
      if (leavingCustomers[s].timer <= 0) {
        leavingCustomers[s] = null;
      }
    }

    if (endless) {
      stepEndlessTrainSwap(dt);
      const tempoLevel = gameState.wave >= 5 ? 2 : gameState.wave >= 3 ? 1 : 0;
      SoundFX.setBgmTempoLevel(tempoLevel);
    } else {
      // 残り時間の節目合図（30秒・10秒）とBGMテンポ加速
      const tempoLevel = gameState.remaining <= CONFIG.WARNINGS.finalAtRemaining
        ? 2
        : gameState.remaining <= CONFIG.WARNINGS.rushAtRemaining
          ? 1
          : 0;
      SoundFX.setBgmTempoLevel(tempoLevel);

      if (!gameState.warned30 && gameState.remaining <= CONFIG.WARNINGS.rushAtRemaining) {
        gameState.warned30 = true;
        SoundFX.playBell(false);
        showToast('♪ 残り30秒！ここからが本番だ！', 'rush', 2600);
        setMood('panic', 1.2);
      }
      if (!gameState.warned10 && gameState.remaining <= CONFIG.WARNINGS.finalAtRemaining) {
        gameState.warned10 = true;
        SoundFX.playBell(true);
        setTrainState('closing-soon');
        showToast('♪ まもなく発車！最後の一押し！', 'rush', 2600);
        setMood('panic', 1.5);
      }

      // 90秒ちょうどで終了演出へ（その瞬間の客の時間切れ減点は発生させない）
      if (gameState.remaining <= 0) {
        startEndingSequence();
        return;
      }
    }

    // 店員の表情復帰
    if (gameState.moodTimer > 0) {
      gameState.moodTimer -= dt;
      if (gameState.moodTimer <= 0) {
        const hasDanger = customers.some((c) => c && c.timeLeft <= CONFIG.WARNINGS.customerDangerSec);
        gameState.mood = hasDanger ? 'panic' : 'normal';
        dom.okomeBadge.dataset.mood = gameState.mood;
      }
    }

    // 炊飯器の進行
    if (riceState.cooking) {
      riceState.progress += dt;
      if (riceState.progress >= CONFIG.RICE.cookTime) {
        riceState.cooking = false;
        riceState.progress = 0;
        riceState.count = Math.min(CONFIG.RICE.max, riceState.count + CONFIG.RICE.cookYield);
        SoundFX.playRiceDone();
        pulseClass(dom.prepRice.btn, 'is-done-flash', 380);
        showToast('ホカホカご飯、炊きあがりっ！', 'good', 1400);
      }
    }

    // 鮭・天むす仕込みの進行
    for (const type of CONFIG.PREP_INGREDIENTS) {
      const p = prepState[type];
      const cfg = CONFIG.INGREDIENTS[type];
      if (!p.cooking) continue;
      p.progress += dt;
      if (p.progress >= cfg.prepTime) {
        p.cooking = false;
        p.progress = 0;
        if (p.stocks.length < cfg.maxStock) {
          p.stocks.push(gameState.elapsed);
        }
        SoundFX.playPrepDone();
        pulseClass(dom.prepItems[type].btn, 'is-done-flash', 380);
        const doneMsg = type === 'salmon'
          ? 'ジュワッと焼けた！今がアツアツ！'
          : 'サクッと揚がった！湯気がすごい！';
        showToast(doneMsg, 'good', 1700);
      }
    }

    // 作業台の進行
    for (let i = 0; i < workbenches.length; i += 1) {
      const b = workbenches[i];
      if (b.state === 'rolling') {
        b.progress += dt;
        if (b.progress >= b.duration) {
          b.state = 'wait_nori';
          b.progress = 1;
          b.duration = 0;
          SoundFX.playWaitNori();
        }
      } else if (b.state === 'wrapping') {
        b.progress += dt;
        if (b.progress >= b.duration) {
          completeWrapping(i);
        }
      }
    }

    // 客の待ち時間更新（時間切れチェック）
    for (let s = 0; s < customers.length; s += 1) {
      const c = customers[s];
      if (!c) continue;
      c.timeLeft -= dt;
      if (c.timeLeft <= CONFIG.WARNINGS.customerDangerSec && !c.dangerWarned) {
        c.dangerWarned = true;
        if (gameState.mood === 'normal') {
          setMood('panic', 1.2);
        }
      }
      if (c.timeLeft <= 0) {
        const ended = expireCustomer(s);
        if (ended) return;
      }
    }

    // 空き枠の客補充（全員さばききったら次の客を早めに呼ぶ／退場中スロットは上書きしない）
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
      if (slotSpawnTimers[s] > 0) {
        slotSpawnTimers[s] = Math.max(0, slotSpawnTimers[s] - dt);
      }
      if (
        !endless &&
        activeCount < phase.maxCustomers &&
        slotSpawnTimers[s] > 0 &&
        (gameState.spawnedTotal + 1) % CONFIG.EXPRESS_CUSTOMER.everyN === 0
      ) {
        const nextCycle = Math.floor((gameState.spawnedTotal + 1) / CONFIG.EXPRESS_CUSTOMER.everyN);
        if (gameState.expressWarnedCycle < nextCycle) {
          gameState.expressWarnedCycle = nextCycle;
          showToast('まもなく特急のお客さんが来るぞ！', 'warn', 1600);
        }
      }
      if (activeCount < phase.maxCustomers && slotSpawnTimers[s] <= 0) {
        spawnCustomer(s);
        activeCount += 1;
      }
    }

    // 初回ガイドの終了判定
    if (
      gameState.isFirstPlay &&
      ((scoreState.servedCount >= 2 && gameState.didPrepOnce) || gameState.elapsed >= CONFIG.TUTORIAL_MAX_ELAPSED)
    ) {
      gameState.isFirstPlay = false;
    }
  }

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
      showCallout('いらっしゃい！', 'go');
      SoundFX.playCountdownTick(0);
      showToast('ドアオープン！お客さんどっと来た！', 'good', 2200);
    } else if (gameState.phaseTimer >= goEnd) {
      hideCallout();
      setScreen('playing');
      SoundFX.startBgm();
      spawnCustomer(0);
    }
  }

  function stepEnding(dt) {
    gameState.phaseTimer += dt;
    if (gameState.trainState === 'closing' && gameState.phaseTimer >= CONFIG.ENDING_CLOSE_SEC) {
      setTrainState('departing');
      // 乗車完了イメージでホームの客をフェードアウト
      customers = [null, null, null];
      showToast('電車が発車したー！おつかれさま！', 'info', 1200);
    }
    if (gameState.phaseTimer >= CONFIG.ENDING_CLOSE_SEC + CONFIG.ENDING_DEPART_SEC) {
      hideCallout();
      finishGame();
    }
  }

  function gameLoop(timestamp) {
    if (
      gameState.screen !== 'playing' &&
      gameState.screen !== 'countdown' &&
      gameState.screen !== 'ending'
    ) {
      gameState.rafId = null;
      return;
    }
    if (gameState.lastTimestamp === null) {
      gameState.lastTimestamp = timestamp;
    }
    const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
    gameState.lastTimestamp = timestamp;
    const dt = Math.min(CONFIG.MAX_DT, Math.max(0, rawDt));

    if (gameState.screen === 'countdown') {
      stepCountdown(dt);
    } else if (gameState.screen === 'playing') {
      stepSimulation(dt);
    } else if (gameState.screen === 'ending') {
      stepEnding(dt);
    }
    renderFrame();

    if (
      gameState.screen === 'playing' ||
      gameState.screen === 'countdown' ||
      gameState.screen === 'ending'
    ) {
      gameState.rafId = window.requestAnimationFrame(gameLoop);
    } else {
      gameState.rafId = null;
    }
  }

  /* =========================================================
   * 描画（固定DOMのプロパティのみ差分更新）
   * ========================================================= */
  function clearGuides() {
    for (const b of dom.benches) b.root.classList.remove('is-guided');
    for (const key of CONFIG.INGREDIENT_ORDER) dom.makeBtns[key].btn.classList.remove('is-guided');
    dom.prepRice.btn.classList.remove('is-guided');
    dom.prepItems.salmon.btn.classList.remove('is-guided');
    dom.prepItems.tenmusu.btn.classList.remove('is-guided');
  }

  function updateFirstPlayGuide() {
    clearGuides();
    if (!gameState.isFirstPlay || gameState.screen !== 'playing') return;

    // 1. 光っている作業台（海苔待ち）があれば最優先
    const noriIdx = workbenches.findIndex((b) => b.state === 'wait_nori');
    if (noriIdx !== -1) {
      dom.benches[noriIdx].root.classList.add('is-guided');
      return;
    }

    // 2. ご飯が残り1以下で炊飯していなければ炊飯器
    if (riceState.count <= 1 && !riceState.cooking) {
      dom.prepRice.btn.classList.add('is-guided');
      return;
    }

    // 3. 仕込み具材の注文があり在庫0・非仕込み中ならその仕込みボタン
    for (const c of customers) {
      if (!c) continue;
      for (const item of c.items) {
        if (item.served) continue;
        const cfg = CONFIG.INGREDIENTS[item.type];
        if (cfg.needsPrep && prepState[item.type].stocks.length === 0 && !prepState[item.type].cooking) {
          dom.prepItems[item.type].btn.classList.add('is-guided');
          return;
        }
      }
    }

    // 4. 握れる注文があればその具材ボタン（作業台が空いていてご飯があるとき）
    const hasEmptyBench = workbenches.some((b) => b.state === 'empty');
    if (hasEmptyBench && riceState.count > 0) {
      const sorted = customers
        .filter(Boolean)
        .sort((a, b) => a.timeLeft - b.timeLeft);
      for (const c of sorted) {
        for (const item of c.items) {
          if (item.served) continue;
          const cfg = CONFIG.INGREDIENTS[item.type];
          if (!cfg.needsPrep || prepState[item.type].stocks.length > 0) {
            dom.makeBtns[item.type].btn.classList.add('is-guided');
            return;
          }
        }
      }
    }
  }

  function renderFrame() {
    // 1. HUD
    const endless = isEndlessMode();
    if (endless) {
      if (dom.hudTimeLabel) dom.hudTimeLabel.textContent = 'ライフ';
      dom.hudTime.hidden = true;
      if (dom.hudLives) {
        dom.hudLives.hidden = false;
        dom.hudLives.setAttribute('aria-label', `残りライフ${gameState.lives}`);
        dom.hudLifeIcons.forEach((icon, idx) => {
          icon.classList.toggle('is-alive', idx < gameState.lives);
        });
      }
      if (dom.hudScoreLabel) dom.hudScoreLabel.textContent = '客数';
      dom.hudScore.textContent = `${scoreState.customersServed}人`;
      if (dom.hudScoreSub) {
        dom.hudScoreSub.hidden = false;
        dom.hudScoreSub.textContent = `${scoreState.servedCount}個`;
      }
      if (dom.hudComboLabel) dom.hudComboLabel.textContent = '営業時間';
      dom.hudCombo.textContent = formatElapsedClock(gameState.elapsed);
      dom.hudComboCount.textContent = `${scoreState.combo}連続`;

      dom.hudTimeBox.classList.toggle('hud-time-warn', gameState.lives === 2);
      dom.hudTimeBox.classList.toggle('hud-time-danger', gameState.lives <= 1);
      dom.hudComboBox.classList.toggle('hud-combo-hot', scoreState.combo >= 3);
      dom.app.classList.toggle('is-rush', gameState.screen === 'playing' && (gameState.wave === 3 || gameState.wave === 4));
      dom.app.classList.toggle('is-final', gameState.screen === 'playing' && gameState.wave >= 5);

      const phase = getCurrentPhase();
      dom.phaseBadge.textContent = phase.name;
      dom.phaseBadge.classList.toggle('is-rush', gameState.wave === 3 || gameState.wave === 4);
      dom.phaseBadge.classList.toggle('is-final', gameState.wave >= 5);
    } else {
      if (dom.hudTimeLabel) dom.hudTimeLabel.textContent = '残り時間';
      dom.hudTime.hidden = false;
      if (dom.hudLives) dom.hudLives.hidden = true;
      if (dom.hudScoreLabel) dom.hudScoreLabel.textContent = 'スコア';
      if (dom.hudScoreSub) dom.hudScoreSub.hidden = true;
      if (dom.hudComboLabel) dom.hudComboLabel.textContent = 'コンボ';

      dom.hudTime.textContent = gameState.remaining.toFixed(1);
      dom.hudScore.textContent = String(scoreState.score);
      const mult = getComboMultiplier(scoreState.combo);
      dom.hudCombo.textContent = `×${mult.toFixed(1)}`;
      dom.hudComboCount.textContent = `${scoreState.combo}連続`;

      dom.hudTimeBox.classList.toggle('hud-time-warn', gameState.remaining <= 30 && gameState.remaining > 10);
      dom.hudTimeBox.classList.toggle('hud-time-danger', gameState.remaining <= 10);
      dom.hudComboBox.classList.toggle('hud-combo-hot', scoreState.combo >= 3);
      dom.app.classList.toggle('is-rush', gameState.screen === 'playing' && gameState.remaining <= 30 && gameState.remaining > 10);
      dom.app.classList.toggle('is-final', gameState.screen === 'playing' && gameState.remaining <= 10);

      const phase = getCurrentPhase();
      dom.phaseBadge.textContent = phase.name;
      dom.phaseBadge.classList.toggle('is-rush', gameState.remaining <= 30 && gameState.remaining > 10);
      dom.phaseBadge.classList.toggle('is-final', gameState.remaining <= 10);
    }

    // 2. 客スロット（通常 / 怒り・困り / 退場演出）
    for (let s = 0; s < CONFIG.CUSTOMER_SLOTS; s += 1) {
      const c = customers[s];
      const leaving = leavingCustomers[s];
      const ui = dom.customerSlots[s];
      if (!c) {
        if (leaving) {
          ui.root.classList.remove('is-empty', 'is-warn', 'is-danger', 'is-double', 'is-express');
          ui.root.classList.add('is-leaving');
          ui.root.dataset.temper = leaving.temper;
          ui.root.setAttribute('aria-hidden', 'true');
          const leaveHref = `#icon-person-${leaving.avatarId}`;
          if (ui.avatarUse && ui.avatarUse.getAttribute('href') !== leaveHref) {
            ui.avatarUse.setAttribute('href', leaveHref);
          }
        } else {
          ui.root.classList.add('is-empty');
          ui.root.classList.remove('is-warn', 'is-danger', 'is-double', 'is-leaving', 'is-express');
          ui.root.setAttribute('aria-hidden', 'true');
        }
        continue;
      }
      ui.root.classList.remove('is-empty', 'is-leaving');
      ui.root.dataset.temper = c.temper;
      ui.root.setAttribute('aria-hidden', 'false');
      ui.root.classList.toggle('is-double', c.items.length === 2);
      ui.root.classList.toggle('is-express', Boolean(c.isExpress));
      ui.root.classList.toggle('is-warn', c.timeLeft <= CONFIG.WARNINGS.customerWarnSec && c.timeLeft > CONFIG.WARNINGS.customerDangerSec);
      ui.root.classList.toggle('is-danger', c.timeLeft <= CONFIG.WARNINGS.customerDangerSec);

      const avatarHref = `#icon-person-${c.avatarId}`;
      if (ui.avatarUse && ui.avatarUse.getAttribute('href') !== avatarHref) {
        ui.avatarUse.setAttribute('href', avatarHref);
      }

      for (let i = 0; i < 2; i += 1) {
        const chip = ui.chips[i];
        const item = c.items[i];
        if (!item) {
          chip.root.classList.add('is-hidden');
          continue;
        }
        chip.root.classList.remove('is-hidden');
        chip.root.classList.toggle('is-served', item.served);
        const cfg = CONFIG.INGREDIENTS[item.type];
        const href = cfg.icon;
        if (chip.use.getAttribute('href') !== href) {
          chip.use.setAttribute('href', href);
        }
        chip.name.textContent = cfg.name;
      }

      const ratio = Math.max(0, Math.min(1, c.timeLeft / c.maxTime));
      ui.patienceFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      ui.patienceSec.textContent = `${Math.ceil(Math.max(0, c.timeLeft))}s`;
    }

    // 3. 作業台
    for (let i = 0; i < CONFIG.WORKBENCH.count; i += 1) {
      const b = workbenches[i];
      const ui = dom.benches[i];
      ui.root.dataset.state = b.state;
      ui.root.classList.toggle('is-fresh', b.isFresh && b.state !== 'empty' && b.state !== 'stocked');

      if (b.state === 'empty') {
        ui.name.textContent = '空き';
        ui.action.textContent = '待機中';
        ui.progress.style.width = '0%';
      } else {
        const cfg = CONFIG.INGREDIENTS[b.type];
        if (ui.use.getAttribute('href') !== cfg.icon) {
          ui.use.setAttribute('href', cfg.icon);
        }
        ui.name.textContent = cfg.name;
        if (b.state === 'rolling') {
          const pct = Math.min(100, (b.progress / b.duration) * 100);
          ui.action.textContent = '握り中…';
          ui.progress.style.width = `${pct.toFixed(1)}%`;
        } else if (b.state === 'wait_nori') {
          ui.action.textContent = '海苔を巻く！';
          ui.progress.style.width = '100%';
        } else if (b.state === 'wrapping') {
          const pct = Math.min(100, (b.progress / b.duration) * 100);
          ui.action.textContent = '海苔巻き中…';
          ui.progress.style.width = `${pct.toFixed(1)}%`;
        } else if (b.state === 'stocked') {
          ui.action.textContent = '作り置き';
          ui.progress.style.width = '100%';
        }
      }
    }

    // 4. 炊飯器
    dom.prepRice.stockText.textContent = `${riceState.count}/${CONFIG.RICE.max}`;
    dom.prepRice.dots.forEach((dot, idx) => {
      dot.classList.toggle('is-filled', idx < riceState.count);
    });
    dom.prepRice.btn.classList.toggle('is-cooking', riceState.cooking);
    dom.prepRice.btn.classList.toggle('is-full', !riceState.cooking && riceState.count >= CONFIG.RICE.max);
    dom.prepRice.btn.classList.toggle('is-low-alert', !riceState.cooking && riceState.count <= 1);
    if (riceState.cooking) {
      dom.prepRice.actionText.textContent = '炊飯中…';
      dom.prepRice.progress.style.width = `${Math.min(100, (riceState.progress / CONFIG.RICE.cookTime) * 100).toFixed(1)}%`;
    } else if (riceState.count >= CONFIG.RICE.max) {
      dom.prepRice.actionText.textContent = '満タン 6/6';
      dom.prepRice.progress.style.width = '100%';
    } else {
      dom.prepRice.actionText.textContent = `炊く +${CONFIG.RICE.cookYield} (${CONFIG.RICE.cookTime}s)`;
      dom.prepRice.progress.style.width = '0%';
    }

    // 5. 現在ホームにいる客の未提供注文数を集計（注文連動ハイライト用）
    const demandCounts = { ume: 0, konbu: 0, salmon: 0, tenmusu: 0 };
    for (const c of customers) {
      if (!c) continue;
      for (const item of c.items) {
        if (!item.served && demandCounts[item.type] !== undefined) {
          demandCounts[item.type] += 1;
        }
      }
    }

    // 5b. 鮭焼き網・天ぷら鍋
    for (const type of CONFIG.PREP_INGREDIENTS) {
      const p = prepState[type];
      const cfg = CONFIG.INGREDIENTS[type];
      const ui = dom.prepItems[type];
      const urgent = demandCounts[type] > 0 && p.stocks.length === 0 && !p.cooking;
      ui.stockText.textContent = `${p.stocks.length}/${cfg.maxStock}`;
      ui.btn.classList.toggle('is-cooking', p.cooking);
      ui.btn.classList.toggle('is-full', !p.cooking && p.stocks.length >= cfg.maxStock);
      ui.btn.classList.toggle('is-urgent-prep', urgent);

      for (let i = 0; i < cfg.maxStock; i += 1) {
        const slot = ui.freshSlots[i];
        const ts = p.stocks[i];
        if (ts === undefined) {
          slot.root.classList.remove('is-filled', 'is-fresh');
          slot.fill.style.width = '0%';
        } else {
          slot.root.classList.add('is-filled');
          const age = gameState.elapsed - ts;
          const freshLeft = cfg.freshWindow - age;
          if (freshLeft > 0) {
            slot.root.classList.add('is-fresh');
            slot.fill.style.width = `${Math.min(100, (freshLeft / cfg.freshWindow) * 100).toFixed(1)}%`;
          } else {
            slot.root.classList.remove('is-fresh');
            slot.fill.style.width = '100%';
          }
        }
      }

      if (p.cooking) {
        ui.actionText.textContent = `${cfg.cookingLabel}…`;
        ui.progress.style.width = `${Math.min(100, (p.progress / cfg.prepTime) * 100).toFixed(1)}%`;
      } else if (p.stocks.length >= cfg.maxStock) {
        ui.actionText.textContent = `満タン`;
        ui.progress.style.width = '100%';
      } else {
        ui.actionText.textContent = `${cfg.prepLabel} (${cfg.prepTime}s)`;
        ui.progress.style.width = '0%';
      }
    }

    // 6. 具材（握る）ボタン
    const canMakeBase = riceState.count > 0 && workbenches.some((b) => b.state === 'empty');
    for (const key of CONFIG.INGREDIENT_ORDER) {
      const cfg = CONFIG.INGREDIENTS[key];
      const ui = dom.makeBtns[key];
      const demand = demandCounts[key] || 0;
      ui.btn.classList.toggle('is-ordered', demand > 0);
      if (ui.demand) {
        ui.demand.textContent = demand > 0 ? `注文×${demand}` : '';
      }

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
        if (count > 0) {
          ui.action.textContent = `握る ×${count}`;
        } else {
          ui.action.textContent = cfg.makeEmptyLabel;
        }
      }
    }

    // 7. 初回ガイド更新
    updateFirstPlayGuide();
  }

  /* =========================================================
   * 画面遷移（スタート・プレイ・一時停止・結果）
   * ========================================================= */
  function setScreen(screen) {
    gameState.screen = screen;
    dom.app.dataset.screen = screen;
    dom.screenStart.classList.toggle('is-hidden', screen !== 'start');
    dom.screenPause.classList.toggle('is-hidden', screen !== 'pause');
    dom.screenResult.classList.toggle('is-hidden', screen !== 'result');
  }

  function resetGameData() {
    gameState.elapsed = 0;
    gameState.remaining = CONFIG.GAME_DURATION;
    gameState.lastTimestamp = null;
    gameState.warned30 = false;
    gameState.warned10 = false;
    gameState.didPrepOnce = false;
    gameState.spawnedTotal = 0;
    gameState.nextCustomerId = 1;
    gameState.isFirstPlay = !hasAnyBestScore();
    gameState.bonusTimeAdded = 0;
    gameState.lives = CONFIG.ENDLESS.maxLives;
    gameState.wave = 1;
    gameState.endlessSwapStage = null;
    gameState.endlessSwapTimer = 0;
    gameState.endlessNextLivery = null;
    gameState.expressWarnedCycle = 0;
    setMood('normal', 0);

    customers = [null, null, null];
    leavingCustomers = [null, null, null];
    slotSpawnTimers = [0.1, 1.4, 2.2];
    workbenches = createInitialWorkbenches();
    riceState = createInitialRice();
    prepState = createInitialPrep();

    scoreState.score = 0;
    scoreState.servedCount = 0;
    scoreState.customersServed = 0;
    scoreState.expiredCount = 0;
    scoreState.combo = 0;
    scoreState.maxCombo = 0;
    scoreState.isNewBest = false;
    rankingSubmittedForRun = false;
    rankingSubmittedRank = null;
    resetResultRankingPreview();

    for (const s of dom.customerSlots) {
      s.popupLayer.textContent = '';
    }
  }

  function startGame() {
    SoundFX.unlock();
    if (gameState.rafId !== null) {
      window.cancelAnimationFrame(gameState.rafId);
      gameState.rafId = null;
    }
    resetGameData();
    gameState.phaseTimer = 0;
    gameState.countdownStep = 3;
    setScreen('countdown');

    // 右外待機→車両カラー切替→リフロー後に減速到着アニメーションを確実に発火
    setTrainState('waiting');
    const livery = pickTrainLivery(gameState.trainLivery);
    applyTrainLivery(livery);
    if (dom.stationStage) void dom.stationStage.offsetWidth;
    setTrainState('arriving');

    showCallout('3', 'count');
    SoundFX.playCountdownTick(3);
    showToast(
      livery === RARE_TRAIN_LIVERY
        ? 'おっ！珍しい黄色い電車がすべり込む！'
        : '電車がホームにすべり込む！',
      livery === RARE_TRAIN_LIVERY ? 'good' : 'info',
      0
    );
    renderFrame();
    gameState.rafId = window.requestAnimationFrame(gameLoop);
  }

  function startEndingSequence(calloutText = 'タイムアップ！') {
    gameState.phaseTimer = 0;
    gameState.endlessSwapStage = null;
    gameState.endlessSwapTimer = 0;
    gameState.endlessNextLivery = null;
    clearGuides();
    SoundFX.stopBgm();
    setScreen('ending');
    if (gameState.trainState !== 'departing' && gameState.trainState !== 'waiting') {
      setTrainState('closing');
    }
    showCallout(calloutText, 'end');
    SoundFX.playDoorClose();
    showToast(
      calloutText === '閉店！' ? 'ガシャン！おにぎりライフが尽きた！' : 'ガシャン！ドアが閉まったー！',
      'warn',
      0
    );
  }

  function pauseGame(reason = null) {
    if (gameState.screen !== 'playing') return;
    if (gameState.rafId !== null) {
      window.cancelAnimationFrame(gameState.rafId);
      gameState.rafId = null;
    }
    SoundFX.stopBgm();
    gameState.lastTimestamp = null;
    setScreen('pause');
    if (reason) {
      showToast(reason, 'warn', 0);
    }
  }

  function resumeGame() {
    if (gameState.screen !== 'pause') return;
    SoundFX.unlock();
    setScreen('playing');
    SoundFX.startBgm();
    showToast('営業再開！どんどん握ろう！', 'good', 1200);
    gameState.lastTimestamp = performance.now();
    gameState.rafId = window.requestAnimationFrame(gameLoop);
  }

  function goTitle() {
    if (gameState.rafId !== null) {
      window.cancelAnimationFrame(gameState.rafId);
      gameState.rafId = null;
    }
    SoundFX.stopBgm();
    gameState.lastTimestamp = null;
    clearGuides();
    hideCallout();
    closeHowtoModal();
    closePrivacyModal();
    closeRankingModal();
    resetResultRankingPreview();
    setTrainState('waiting');
    setHowtoPage(0);
    updateStartBestDisplay();
    setScreen('start');
  }

  /* =========================================================
   * スタート画面：遊び方ページャー（クリック＋スワイプ）
   * ========================================================= */
  let howtoPage = 0;

  function setHowtoPage(nextIdx) {
    const total = dom.howtoPages.length;
    if (total === 0) return;
    howtoPage = Math.max(0, Math.min(total - 1, nextIdx));
    dom.howtoPages.forEach((page, i) => {
      page.classList.toggle('is-active', i === howtoPage);
    });
    dom.howtoDots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === howtoPage);
      dot.setAttribute('aria-selected', String(i === howtoPage));
    });
    dom.howtoPageNum.textContent = `${howtoPage + 1} / ${total}`;
    dom.btnHowtoPrev.disabled = howtoPage === 0;
    dom.btnHowtoNext.disabled = howtoPage === total - 1;
  }

  let swipeStartX = null;
  if (dom.howtoViewport) {
    dom.howtoViewport.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        swipeStartX = e.touches[0].clientX;
      }
    }, { passive: true });
    dom.howtoViewport.addEventListener('touchend', (e) => {
      if (swipeStartX === null || e.changedTouches.length === 0) return;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(dx) >= 35) {
        setHowtoPage(dx < 0 ? howtoPage + 1 : howtoPage - 1);
      }
    }, { passive: true });
  }

  function openHowtoModal() {
    if (!dom.screenHowto) return;
    setHowtoPage(0);
    dom.screenHowto.classList.remove('is-hidden');
  }

  function closeHowtoModal() {
    if (dom.screenHowto) dom.screenHowto.classList.add('is-hidden');
  }

  function openPrivacyModal() {
    if (dom.screenPrivacy) dom.screenPrivacy.classList.remove('is-hidden');
  }

  function closePrivacyModal() {
    if (dom.screenPrivacy) dom.screenPrivacy.classList.add('is-hidden');
  }

  function isNoMissResult() {
    return scoreState.servedCount >= 5 && scoreState.expiredCount === 0;
  }

  function getResultComment() {
    const s = scoreState.score;
    const scale = getCurrentDifficulty().scoreScale || 1.0;
    if (s >= 45000 * scale) return 'もはや伝説。駅長も脱帽！';
    if (s >= 33000 * scale) return 'ホームの神業！手が残像だ！';
    if (s >= 22000 * scale) return 'すさまじい手さばき！駅前No.1！';
    if (s >= 13000 * scale) return '駅前でウワサの繁盛店！';
    if (s >= 6000 * scale) return 'いい感じ！次はできたてを狙ってみよう';
    return 'まずはご飯と鮭を先に仕込んでみよう！';
  }

  function getEndlessResultComment() {
    const n = scoreState.customersServed;
    if (n >= 60) return '満員ホームを完全に掌握！化け物級！';
    if (n >= 45) return 'とんでもない体力と手さばき！';
    if (n >= 30) return 'ラッシュの嵐を耐え抜いた！';
    if (n >= 18) return 'いいペース！次はさらに上の便へ！';
    if (n >= 8) return '第2便以降の加速が本番！';
    return 'まずはご飯と鮭を先に仕込んでみよう！';
  }

  function finishGame() {
    if (gameState.rafId !== null) {
      window.cancelAnimationFrame(gameState.rafId);
      gameState.rafId = null;
    }
    SoundFX.stopBgm();
    gameState.lastTimestamp = null;
    clearGuides();

    resetResultRankingPreview();

    if (isEndlessMode()) {
      const prevBest = loadEndlessBest();
      const record = scoreState.customersServed;
      if (prevBest === null || record > prevBest) {
        scoreState.bestScore = record;
        scoreState.isNewBest = record > 0;
        saveEndlessBest(record);
      } else {
        scoreState.bestScore = prevBest;
        scoreState.isNewBest = false;
      }

      if (dom.resultCard) dom.resultCard.dataset.diff = 'endless';
      if (dom.resultDiffHead) dom.resultDiffHead.dataset.diff = 'endless';
      if (dom.resultDiffPill) dom.resultDiffPill.textContent = CONFIG.ENDLESS.label;

      dom.resultScore.textContent = String(record);
      if (dom.resultScoreUnit) dom.resultScoreUnit.textContent = '人';
      dom.resultBest.textContent = String(scoreState.bestScore ?? 0);
      if (dom.resultBestUnit) dom.resultBestUnit.textContent = '人';

      if (dom.resultStatLabel1) dom.resultStatLabel1.textContent = 'おにぎり';
      dom.resultServed.textContent = `${scoreState.servedCount}個`;
      if (dom.resultStatLabel2) dom.resultStatLabel2.textContent = '到達便';
      dom.resultExpired.textContent = `第${gameState.wave}便`;
      if (dom.resultStatLabel3) dom.resultStatLabel3.textContent = '営業時間';
      dom.resultMaxCombo.textContent = formatElapsedClock(gameState.elapsed);
      if (dom.resultStatLabel4) dom.resultStatLabel4.textContent = '最大コンボ';
      if (dom.resultDelaySec) dom.resultDelaySec.textContent = String(scoreState.maxCombo);
      dom.resultComment.textContent = getEndlessResultComment();

      if (dom.newBestTag) dom.newBestTag.hidden = !scoreState.isNewBest;
      if (dom.noMissPill) dom.noMissPill.hidden = true;
      if (dom.resultAwards) dom.resultAwards.hidden = !scoreState.isNewBest;
      if (dom.btnResultRanking) dom.btnResultRanking.classList.add('is-hidden');

      SoundFX.playFinish();
      setScreen('result');
      updateStartBestDisplay();
      return;
    }

    const prevBest = loadBestScore(gameState.difficulty);
    if (prevBest === null || scoreState.score > prevBest) {
      scoreState.bestScore = scoreState.score;
      scoreState.isNewBest = scoreState.score > 0;
      saveBestScore(scoreState.score, gameState.difficulty);
    } else {
      scoreState.bestScore = prevBest;
      scoreState.isNewBest = false;
    }

    const diff = getCurrentDifficulty();
    if (dom.resultCard) dom.resultCard.dataset.diff = diff.id;
    if (dom.resultDiffHead) dom.resultDiffHead.dataset.diff = diff.id;
    if (dom.resultDiffPill) dom.resultDiffPill.textContent = diff.label;

    dom.resultScore.textContent = scoreState.score.toLocaleString();
    if (dom.resultScoreUnit) dom.resultScoreUnit.textContent = '点';
    dom.resultBest.textContent = (scoreState.bestScore ?? 0).toLocaleString();
    if (dom.resultBestUnit) dom.resultBestUnit.textContent = '点';

    if (dom.resultStatLabel1) dom.resultStatLabel1.textContent = '提供数';
    dom.resultServed.textContent = String(scoreState.servedCount);
    if (dom.resultStatLabel2) dom.resultStatLabel2.textContent = '時間切れ';
    dom.resultExpired.textContent = String(scoreState.expiredCount);
    if (dom.resultStatLabel3) dom.resultStatLabel3.textContent = '最大コンボ';
    dom.resultMaxCombo.textContent = String(scoreState.maxCombo);
    if (dom.resultStatLabel4) dom.resultStatLabel4.textContent = '延長時間';
    if (dom.resultDelaySec) {
      dom.resultDelaySec.textContent = gameState.bonusTimeAdded > 0
        ? `+${gameState.bonusTimeAdded.toFixed(1)}s`
        : '0.0s';
    }
    dom.resultComment.textContent = getResultComment();
    const isNoMiss = isNoMissResult();
    if (dom.newBestTag) dom.newBestTag.hidden = !scoreState.isNewBest;
    if (dom.noMissPill) dom.noMissPill.hidden = !isNoMiss;
    if (dom.resultAwards) dom.resultAwards.hidden = !(scoreState.isNewBest || isNoMiss);
    if (dom.btnResultRanking) {
      dom.btnResultRanking.classList.toggle('is-hidden', !CONFIG.RANKING.enabled);
    }

    const previewSeq = resultPreviewSeq;

    SoundFX.playFinish();
    setScreen('result');
    updateStartBestDisplay();

    if (CONFIG.RANKING.enabled && scoreState.score > 0) {
      runResultRankPreview(previewSeq);
    }
  }

  function updateStartBestDisplay() {
    dom.startBestValue.textContent = scoreState.bestScore === null ? '---' : String(scoreState.bestScore);
    if (dom.startBestUnit) {
      dom.startBestUnit.textContent = isEndlessMode() ? '人' : '点';
    }
    if (dom.howtoFirstBadge) {
      dom.howtoFirstBadge.classList.toggle('is-hidden', hasAnyBestScore());
    }
  }

  /* =========================================================
   * Xシェア投稿
   * ========================================================= */
  function buildShareText() {
    if (isEndlessMode()) {
      const n = scoreState.customersServed;
      const clock = formatElapsedClock(gameState.elapsed);
      const comment = getEndlessResultComment();
      return `【無限ラッシュ】🍙『おにぎり、発車します！』\n満足客数：${n}人（おにぎり${scoreState.servedCount}個／第${gameState.wave}便／${clock}／最大${scoreState.maxCombo}コンボ）\n${comment}`;
    }
    const score = scoreState.score;
    const served = scoreState.servedCount;
    const maxCombo = scoreState.maxCombo;
    const delay = gameState.bonusTimeAdded;
    const comment = getResultComment();
    const detail = delay > 0
      ? `提供${served}個／最大${maxCombo}コンボ／延長+${delay.toFixed(1)}秒`
      : `提供${served}個／最大${maxCombo}コンボ`;
    const diff = getCurrentDifficulty();
    const tag = isNoMissResult() ? `${diff.label}・ノーミス✨` : diff.label;
    return `【${tag}】🍙『おにぎり、発車します！』\nスコア：${score}点（${detail}）\n${comment}`;
  }

  function shareResultToX() {
    const isLocal = /^file:|^http:\/\/(localhost|127\.0\.0\.1)/i.test(window.location.href);
    const shareUrl = isLocal ? CONFIG.SHARE.fallbackUrl : window.location.href;
    const params = new URLSearchParams({
      text: buildShareText(),
      url: shareUrl,
      hashtags: CONFIG.SHARE.hashtag,
    });
    window.open(`https://twitter.com/intent/tweet?${params.toString()}`, '_blank', 'noopener,noreferrer');
  }

  /* =========================================================
   * 週間ランキング接続準備（Cloudflare Pages Functions + D1 用受け口）
   * CONFIG.RANKING.enabled = true にするとUI表示＆API通信が有効化される
   * ========================================================= */
  let rankingViewDifficulty = 'normal';
  let rankingSubmittedForRun = false;
  let rankingSubmittedRank = null;
  let resultPreviewSeq = 0;

  function getClientJstWeekKey(nowMs = Date.now()) {
    const jst = new Date(nowMs + 9 * 60 * 60 * 1000);
    const day = jst.getUTCDay();
    const diffFromMonday = (day + 6) % 7;
    jst.setUTCDate(jst.getUTCDate() - diffFromMonday);
    const y = jst.getUTCFullYear();
    const m = String(jst.getUTCMonth() + 1).padStart(2, '0');
    const d = String(jst.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getWeeklyRecordKey(diffId) {
    return `onigiri_station_weekly_record_${diffId}`;
  }

  function loadWeeklyRecord(diffId) {
    try {
      const raw = window.localStorage.getItem(getWeeklyRecordKey(diffId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.weekKey !== getClientJstWeekKey()) return null;
      const score = Number(parsed.score);
      const id = parsed.id !== null && parsed.id !== undefined ? Number(parsed.id) : null;
      if (!Number.isFinite(score) || score <= 0) return null;
      return {
        weekKey: parsed.weekKey,
        score: Math.floor(score),
        id: Number.isInteger(id) && id > 0 ? id : null,
      };
    } catch {
      return null;
    }
  }

  function saveWeeklyRecord(diffId, weekKey, id, score) {
    try {
      window.localStorage.setItem(
        getWeeklyRecordKey(diffId),
        JSON.stringify({ weekKey, id: id ?? null, score: Math.floor(score) })
      );
    } catch {
      // ストレージ無効環境を無視
    }
  }

  function setRankPreviewState(state, text) {
    if (!dom.resultRankPreview) return;
    dom.resultRankPreview.dataset.state = state;
    dom.resultRankPreview.textContent = text;
    dom.resultRankPreview.hidden = false;
  }

  function resetResultRankingPreview() {
    resultPreviewSeq += 1;
    if (dom.resultRankPreview) {
      dom.resultRankPreview.hidden = true;
      dom.resultRankPreview.textContent = '';
      dom.resultRankPreview.dataset.state = '';
    }
    if (dom.resultRankingForm) {
      dom.resultRankingForm.hidden = true;
    }
    if (dom.btnResultRankingSubmit) {
      dom.btnResultRankingSubmit.disabled = false;
    }
  }

  async function runResultRankPreview(seq) {
    const diffId = gameState.difficulty;
    const score = scoreState.score;
    const ownRecord = loadWeeklyRecord(diffId);

    setRankPreviewState('loading', '順位を確認中…');
    if (dom.resultRankingForm) dom.resultRankingForm.hidden = true;

    try {
      const data = await RankingAPI.fetchWeekly(diffId, {
        previewScore: score,
        excludeId: ownRecord?.id ?? null,
        myBestScore: ownRecord?.score ?? null,
      });
      if (seq !== resultPreviewSeq || gameState.screen !== 'result') return;

      const preview = data && data.preview;
      if (!preview) {
        setRankPreviewState('error', '順位を確認できませんでした');
        return;
      }

      if (preview.canRegister) {
        setRankPreviewState('rankin', `今週 ${preview.projectedRank}位 ランクイン！`);
        if (dom.resultRankingForm && !rankingSubmittedForRun) {
          dom.resultRankingForm.hidden = false;
        }
      } else if (preview.isWeeklyBest) {
        setRankPreviewState('outside', `今週 ${preview.projectedRank}位相当（登録は${CONFIG.RANKING.maxItems}位以内）`);
        if (dom.resultRankingForm) dom.resultRankingForm.hidden = true;
      } else {
        const bestText = Number(preview.existingBestScore || ownRecord?.score || 0).toLocaleString();
        const curRankText = Number.isFinite(Number(preview.currentBestRank))
          ? `（現在 ${preview.currentBestRank}位）`
          : '';
        setRankPreviewState('not-best', `今週のベスト：${bestText}点${curRankText}`);
        if (dom.resultRankingForm) dom.resultRankingForm.hidden = true;
      }
    } catch {
      if (seq !== resultPreviewSeq || gameState.screen !== 'result') return;
      setRankPreviewState('error', '順位を確認できませんでした');
      if (dom.resultRankingForm) dom.resultRankingForm.hidden = true;
    }
  }

  const RankingAPI = {
    async fetchWeekly(diffId = gameState.difficulty, previewOpts = null) {
      const qs = new URLSearchParams({
        difficulty: diffId,
        limit: String(CONFIG.RANKING.maxItems),
      });
      if (previewOpts && Number.isInteger(previewOpts.previewScore) && previewOpts.previewScore > 0) {
        qs.set('preview_score', String(previewOpts.previewScore));
        if (Number.isInteger(previewOpts.excludeId) && previewOpts.excludeId > 0) {
          qs.set('exclude_id', String(previewOpts.excludeId));
        }
        if (Number.isInteger(previewOpts.myBestScore) && previewOpts.myBestScore > 0) {
          qs.set('my_best_score', String(previewOpts.myBestScore));
        }
      }
      const res = await fetch(`${CONFIG.RANKING.apiBaseUrl}?${qs.toString()}`);
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return res.json();
    },
    async submitScore(name, payload) {
      const res = await fetch(CONFIG.RANKING.apiBaseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, difficulty: gameState.difficulty, ...payload }),
      });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return res.json();
    },
  };

  function getRankingErrorMessage(err, fallback) {
    if (err && err.status === 503) return 'ランキング準備中（D1未接続）';
    if (err && err.status === 404) return 'ランキングはCloudflare公開版で利用できます';
    return fallback;
  }

  function renderRankingRows(items, extraNote = '') {
    if (!dom.rankingList) return;
    dom.rankingList.textContent = '';
    if (!Array.isArray(items) || items.length === 0) {
      dom.rankingStatus.textContent = extraNote || 'まだ記録がありません';
      return;
    }
    const baseText = `今週のTOP ${Math.min(CONFIG.RANKING.maxItems, items.length)}`;
    dom.rankingStatus.textContent = extraNote ? `${baseText}（${extraNote}）` : baseText;
    items.slice(0, CONFIG.RANKING.maxItems).forEach((row, idx) => {
      const li = document.createElement('li');
      li.className = 'ranking-row';
      const rank = document.createElement('span');
      rank.className = 'ranking-rank';
      if (idx === 0) rank.classList.add('is-top1');
      else if (idx === 1) rank.classList.add('is-top2');
      else if (idx === 2) rank.classList.add('is-top3');
      rank.textContent = `${idx + 1}.`;

      const nameWrap = document.createElement('span');
      nameWrap.className = 'ranking-name-wrap';
      const name = document.createElement('span');
      name.className = 'ranking-name';
      name.textContent = String(row.name || '名無しの職人');
      nameWrap.appendChild(name);
      if (row.noMiss) {
        const badge = document.createElement('span');
        badge.className = 'ranking-nomiss';
        badge.textContent = 'ノーミス';
        nameWrap.appendChild(badge);
      }

      const score = document.createElement('span');
      score.className = 'ranking-score';
      score.textContent = `${Number(row.score || 0).toLocaleString()}点`;
      li.append(rank, nameWrap, score);
      dom.rankingList.appendChild(li);
    });
  }

  async function loadRankingFor(diffId, extraNote = '') {
    rankingViewDifficulty = CONFIG.DIFFICULTIES[diffId] ? diffId : 'normal';
    dom.rankingDiffTabs.forEach((tab) => {
      const active = tab.dataset.diff === rankingViewDifficulty;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    if (dom.rankingStatus) dom.rankingStatus.textContent = '読み込み中…';
    try {
      const data = await RankingAPI.fetchWeekly(rankingViewDifficulty);
      renderRankingRows(data.items || data, extraNote);
    } catch (err) {
      if (dom.rankingList) dom.rankingList.textContent = '';
      if (dom.rankingStatus) {
        dom.rankingStatus.textContent = getRankingErrorMessage(err, 'ランキングを取得できませんでした');
      }
    }
  }

  async function openRankingModal() {
    if (!CONFIG.RANKING.enabled || !dom.screenRanking) return;
    dom.screenRanking.classList.remove('is-hidden');
    await loadRankingFor(gameState.difficulty);
  }

  function closeRankingModal() {
    if (dom.screenRanking) dom.screenRanking.classList.add('is-hidden');
  }

  function initRankingUI() {
    if (!CONFIG.RANKING.enabled) return;
    if (dom.btnStartRanking) dom.btnStartRanking.classList.remove('is-hidden');
    if (dom.btnResultRanking) dom.btnResultRanking.classList.remove('is-hidden');
    try {
      const savedName = window.localStorage.getItem(CONFIG.RANKING.storageNameKey);
      if (savedName && dom.resultRankingName) dom.resultRankingName.value = savedName;
    } catch {
      // ストレージ無効環境を無視
    }
    dom.btnStartRanking?.addEventListener('click', () => openRankingModal());
    dom.btnResultRanking?.addEventListener('click', () => openRankingModal());
    dom.btnRankingClose?.addEventListener('click', closeRankingModal);
    dom.rankingDiffTabs.forEach((tab) => {
      tab.addEventListener('click', () => loadRankingFor(tab.dataset.diff));
    });
    dom.resultRankingForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (rankingSubmittedForRun || dom.btnResultRankingSubmit?.disabled) return;
      const submitSeq = resultPreviewSeq;
      const diffId = gameState.difficulty;
      const submittedScore = scoreState.score;
      const name = (dom.resultRankingName?.value || '').trim().slice(0, 12) || '名無しの職人';
      try {
        window.localStorage.setItem(CONFIG.RANKING.storageNameKey, name);
      } catch {
        // ストレージ無効環境を無視
      }
      if (dom.btnResultRankingSubmit) dom.btnResultRankingSubmit.disabled = true;
      setRankPreviewState('loading', '登録中…');
      try {
        const res = await RankingAPI.submitScore(name, {
          score: submittedScore,
          served: scoreState.servedCount,
          expired: scoreState.expiredCount,
          maxCombo: scoreState.maxCombo,
          delaySec: gameState.bonusTimeAdded,
        });
        if (submitSeq !== resultPreviewSeq || gameState.screen !== 'result') return;
        rankingSubmittedForRun = true;
        rankingSubmittedRank = res && Number.isFinite(Number(res.rank)) ? Number(res.rank) : null;
        if (res && res.weekKey) {
          saveWeeklyRecord(diffId, res.weekKey, res.id, submittedScore);
        }
        if (dom.resultRankingForm) dom.resultRankingForm.hidden = true;
        const registeredText = rankingSubmittedRank !== null
          ? `今週 ${rankingSubmittedRank}位 に登録済み！`
          : '今週ランキングに登録済み！';
        setRankPreviewState('registered', registeredText);
      } catch (err) {
        if (submitSeq !== resultPreviewSeq || gameState.screen !== 'result') return;
        setRankPreviewState('error', getRankingErrorMessage(err, '登録に失敗しました'));
      } finally {
        if (dom.btnResultRankingSubmit) dom.btnResultRankingSubmit.disabled = false;
      }
    });
  }

  /* =========================================================
   * イベント登録
   * ========================================================= */
  dom.btnStart.addEventListener('click', startGame);
  dom.btnOpenHowto?.addEventListener('click', openHowtoModal);
  dom.btnHowtoClose?.addEventListener('click', closeHowtoModal);
  dom.btnOpenPrivacy?.addEventListener('click', openPrivacyModal);
  dom.btnPrivacyClose?.addEventListener('click', closePrivacyModal);
  dom.screenHowto?.addEventListener('click', (e) => {
    if (e.target === dom.screenHowto) closeHowtoModal();
  });
  dom.screenPrivacy?.addEventListener('click', (e) => {
    if (e.target === dom.screenPrivacy) closePrivacyModal();
  });
  dom.screenRanking?.addEventListener('click', (e) => {
    if (e.target === dom.screenRanking) closeRankingModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeHowtoModal();
    closePrivacyModal();
    closeRankingModal();
  });
  dom.modeTabs.forEach((tab) => {
    tab.addEventListener('click', () => setGameMode(tab.dataset.mode));
  });
  dom.diffTabs.forEach((tab) => {
    tab.addEventListener('click', () => setDifficulty(tab.dataset.diff));
  });
  dom.btnRetry.addEventListener('click', startGame);
  dom.btnPauseRetry.addEventListener('click', startGame);
  dom.btnShareX?.addEventListener('click', shareResultToX);
  dom.btnHowtoPrev.addEventListener('click', () => setHowtoPage(howtoPage - 1));
  dom.btnHowtoNext.addEventListener('click', () => setHowtoPage(howtoPage + 1));
  dom.howtoDots.forEach((dot, idx) => {
    dot.addEventListener('click', () => setHowtoPage(idx));
  });
  dom.btnPause.addEventListener('click', () => pauseGame('一時停止しました'));
  dom.btnResume.addEventListener('click', resumeGame);
  dom.btnPauseTitle.addEventListener('click', goTitle);
  dom.btnResultTitle.addEventListener('click', goTitle);

  dom.btnMute.addEventListener('click', () => {
    const mode = SoundFX.cycleMode();
    dom.btnMute.dataset.soundMode = mode;
    dom.btnMute.setAttribute('aria-pressed', String(mode === 'mute'));
    dom.btnMute.classList.toggle('is-se-only', mode === 'se');
    dom.muteIcon.textContent = mode === 'all' ? '♪' : mode === 'se' ? 'SE' : '×';
  });

  // 仕込みボタン（独立レーン）
  dom.prepRice.btn.addEventListener('click', startPrepRice);
  dom.prepItems.salmon.btn.addEventListener('click', () => startPrepIngredient('salmon', false));
  dom.prepItems.tenmusu.btn.addEventListener('click', () => startPrepIngredient('tenmusu', false));

  // 具材（握る）ボタン
  for (const key of CONFIG.INGREDIENT_ORDER) {
    dom.makeBtns[key].btn.addEventListener('click', () => handleMakeButton(key));
  }

  // 作業台・ゴミ箱（ゴミ箱はイベント伝播を止めて誤爆防止）
  dom.benches.forEach((b, idx) => {
    b.main.addEventListener('click', () => handleBenchTap(idx));
    b.trash.addEventListener('click', (event) => handleBenchDiscard(idx, event));
  });

  // タブ切り替え・フォーカス喪失で自動一時停止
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

  // プレイ中のダブルタップ拡大・長押しメニュー防止
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // 初期表示
  initRankingUI();
  applyTrainLivery(pickTrainLivery());
  setHowtoPage(0);
  setDifficulty('normal');
  setGameMode('timed');
  renderFrame();
})();
