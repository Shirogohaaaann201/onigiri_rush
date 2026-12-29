/* =========================================================
 * 『おにぎり、発車します！』PLiCy経営版 調整用定数
 * 価格・評判変動・固定費・強化・目標売上はすべてこのファイルで調整可能
 * ========================================================= */
(function (global) {
  'use strict';

  const CONFIG = {
    SAVE_KEY: 'onigiri_plicy_mgmt_save_v1',
    SAVE_VERSION: 1,

    /* 現在の実装済み週（4週目以降は後続フェーズで追加） */
    IMPLEMENTED_UPTO_WEEK: 3,

    /* 基本進行・借金 */
    BUSINESS_DURATION: 90,
    DAYS_PER_WEEK: 5,
    INITIAL_CASH: 0,
    INITIAL_DEBT: 180000,
    MAX_DT: 0.1,

    /* 週間目標売上（未達成でもペナルティなし・達成で返済ボーナス） */
    WEEKLY_BONUS_REPAY: 5000,
    WEEKLY_TARGETS: [
      30000, // 1週目
      38000, // 2週目
      46000, // 3週目
      54000, // 4週目（以降継続プレイ用）
      62000, // 5週目
      70000, // 6週目
      78000, // 7週目
      85000, // 8週目以降
    ],

    /* 固定費・廃棄ロス */
    COSTS: {
      dailySupply: 800,     // 仕入れ固定費 / 日
      staffDailyWage: 600,  // 店員さん給料 / 日
      wastePerItem: 100,    // 廃棄ロス / 個
    },

    /* 評判（0〜100、0スタート、0まで下がる） */
    REPUTATION: {
      initial: 0,
      min: 0,
      max: 100,
      gainServedCustomer: 1,
      lossExpiredCustomer: -3,
      lossExpiredExpress: -5, // 4週目以降で使用
      dailyMinDelta: -10,
      dailyMaxDelta: 8,
      tiers: [
        { min: 0, max: 19, label: '通常営業', spawnScale: 1.0, highPriceBonusWeight: 0, desc: '客数は基準どおり（ペナルティなし）' },
        { min: 20, max: 39, label: '常連の兆し', spawnScale: 1.0, highPriceBonusWeight: 0, desc: '常連客が来るようになる（6週目解放後に反映）' },
        { min: 40, max: 59, label: '評判アップ', spawnScale: 1.1, highPriceBonusWeight: 0, desc: '客数 +10%（来店ペースUP）' },
        { min: 60, max: 79, label: '行列のできる店', spawnScale: 1.1, highPriceBonusWeight: 0, desc: '客数 +10%・特急客が増える（4週目解放後に反映）' },
        { min: 80, max: 100, label: '駅前No.1！', spawnScale: 1.2, highPriceBonusWeight: 10, desc: '客数 +20%・高単価客（鮭・天むす）が増える' },
      ],
    },

    /* 営業基本設定 */
    CUSTOMER_SLOTS: 3,
    CUSTOMER_AVATAR_COUNT: 4,
    DAY_NAMES: ['月', '火', '水', '木', '金'],

    RICE: {
      initial: 3,
      max: 6,
      cookTimeByLevel: [4.0, 3.0, 2.2, 1.5], // 炊飯器高速化 Lv0〜3
      cookYield: 3,
    },

    WORKBENCH: {
      baseCount: 3,
      maxCount: 4,
      rollTime: 1.2,
      wrapTime: 0.6,
      noriOffServeTime: 0.25, // 海苔なしで渡す際の仕上げ時間
      staffAutoWrapDelay: 0.8, // 店員さんが海苔あり注文を自動巻き開始するまでの待機秒数
    },

    /* 具材定義（既存4具材＋任意解放のツナマヨ。焼きおにぎりは5週目用に定義のみ保持） */
    INGREDIENTS: {
      ume: {
        id: 'ume',
        name: '梅',
        icon: '#icon-ume',
        price: 300,
        needsPrep: false,
        weight: 30,
        alwaysAvailable: true,
        isHighPrice: false,
      },
      konbu: {
        id: 'konbu',
        name: '昆布',
        icon: '#icon-konbu',
        price: 300,
        needsPrep: false,
        weight: 25,
        alwaysAvailable: true,
        isHighPrice: false,
      },
      salmon: {
        id: 'salmon',
        name: '鮭',
        icon: '#icon-salmon',
        price: 500,
        needsPrep: true,
        prepTime: 4.0,
        maxStock: 2,
        freshWindow: 5.0,
        weight: 25,
        prepLabel: '焼く',
        cookingLabel: '焼き中',
        makeEmptyLabel: '上で焼く',
        alwaysAvailable: true,
        isHighPrice: true,
      },
      tenmusu: {
        id: 'tenmusu',
        name: '天むす',
        icon: '#icon-tenmusu',
        price: 700,
        needsPrep: true,
        prepTime: 6.0,
        maxStock: 2,
        freshWindow: 5.0,
        weight: 20,
        prepLabel: '揚げる',
        cookingLabel: '揚げ中',
        makeEmptyLabel: '上で揚げる',
        alwaysAvailable: true,
        isHighPrice: true,
      },
      tunamayo: {
        id: 'tunamayo',
        name: 'ツナマヨ',
        icon: '#icon-tunamayo',
        price: 450,
        needsPrep: true,
        prepTime: 3.0,
        maxStock: 2,
        freshWindow: 5.0,
        weight: 22,
        prepLabel: '混ぜる',
        cookingLabel: '混ぜ中',
        makeEmptyLabel: '上で混ぜる',
        alwaysAvailable: false,
        unlockUpgrade: 'unlock_tunamayo',
        isHighPrice: false,
      },
      yakionigiri: {
        id: 'yakionigiri',
        name: '焼き',
        icon: '#icon-yakionigiri',
        price: 600,
        needsPrep: true,
        prepTime: 4.5,
        maxStock: 2,
        freshWindow: 5.0,
        weight: 18,
        prepLabel: '焼く',
        cookingLabel: '焼き中',
        makeEmptyLabel: '上で焼く',
        alwaysAvailable: false,
        unlockUpgrade: 'unlock_yakionigiri',
        isHighPrice: true,
        implemented: false,
      },
    },

    INGREDIENT_ORDER: ['ume', 'konbu', 'salmon', 'tenmusu', 'tunamayo'],
    PREP_INGREDIENTS: ['salmon', 'tenmusu', 'tunamayo'],
    MIN_ACTIVE_INGREDIENTS: 3,

    /* 売上・ボーナス（隠しルールなし：ボタン・説明でそのまま表示） */
    SALES: {
      freshBonus: 100, // できたて在庫から握って即提供したときの追加売上
      speedBonusPerSec: 0, // 透明性重視のため秒数ボーナスは0
      comboByLevel: [
        { maxMult: 1.2, stepEvery: 5, stepSize: 0.1 }, // Lv0（初期）
        { maxMult: 1.5, stepEvery: 3, stepSize: 0.1 }, // Lv1
        { maxMult: 2.0, stepEvery: 2, stepSize: 0.1 }, // Lv2
      ],
      largeSetBonusRate: 0.2, // 大盛り対応（2個セット注文の単価+20%）
      backwaterBonusRate: 0.3, // 背水の陣（作業台-1で売上+30%）
      warmCaseFreshWindow: 10.0, // 保温ケース購入後のできたて秒数
      defaultFreshWindow: 5.0,
    },

    /* 我慢時間延長（Lv0〜3） */
    PATIENCE_BONUS_BY_LEVEL: [0, 2.5, 5.0, 8.0],

    /* 営業フェーズ（90秒の起伏） */
    PHASES: [
      {
        name: '開店直後',
        start: 0,
        end: 20,
        maxCustomers: 2,
        patienceBase: 26,
        patienceJitter: 2,
        spawnDelay: 1.5,
      },
      {
        name: '混み始め',
        start: 20,
        end: 50,
        maxCustomers: 3,
        patienceBase: 21,
        patienceJitter: 2,
        spawnDelay: 1.05,
      },
      {
        name: '混雑中',
        start: 50,
        end: 80,
        maxCustomers: 3,
        patienceBase: 17.5,
        patienceJitter: 1.5,
        spawnDelay: 0.8,
      },
      {
        name: 'まもなく閉店！',
        start: 80,
        end: 90,
        maxCustomers: 3,
        patienceBase: 16,
        patienceJitter: 1.5,
        spawnDelay: 0.7,
      },
    ],

    /* 週ごとのオペレーション解禁（新操作は1週間に1つだけ） */
    WEEK_FEATURES: {
      1: {
        name: '基本営業（4具材）',
        newOp: null,
        doubleChance: 0,
        noriOffChance: 0,
        unlockHint: '炊飯器高速化・我慢時間延長などが買えます',
      },
      2: {
        name: '2個セット注文 追加',
        newOp: 'double',
        doubleChance: 0.3,
        noriOffChance: 0,
        unlockHint: '店員さん・仕込み予約・大盛り対応が解放！',
      },
      3: {
        name: '海苔なし注文 追加',
        newOp: 'noriOff',
        doubleChance: 0.3,
        noriOffChance: 0.25,
        unlockHint: '海苔なし注文を「海苔なし」ボタンで渡そう！',
      },
    },

    MAX_SAME_PREP_ORDERS: 2,
    TENMUSU_END_GUARD_TIME: 8,
    EMPTY_BOARD_SPAWN_DELAY: 0.35,
    DOUBLE_ORDER_PATIENCE_BONUS: 4.0,
    NORI_OFF_PATIENCE_BONUS: 1.5,

    COUNTDOWN_STEP_SEC: 0.65,
    COUNTDOWN_GO_SEC: 0.55,
    ENDING_CLOSE_SEC: 0.5,
    ENDING_DEPART_SEC: 0.85,
    EXPIRE_LEAVE_SEC: 0.65,

    WARNINGS: {
      rushAtRemaining: 30,
      finalAtRemaining: 10,
      customerWarnSec: 6,
      customerDangerSec: 3,
    },

    TOAST_HOLD_MS: 2400,
    MOOD_HOLD_SEC: 0.85,

    /* 強化定義（仕様書全14種・合計113,000円） */
    UPGRADES: [
      /* --- コツコツ系（認知負荷を下げる） --- */
      {
        id: 'rice_speed',
        category: 'steady',
        name: '炊飯器高速化',
        unlockWeek: 1,
        implemented: true,
        prices: [2500, 5000, 9000],
        meritByLevel: [
          '炊飯時間 4.0秒 → 3.0秒',
          '炊飯時間 3.0秒 → 2.2秒',
          '炊飯時間 2.2秒 → 1.5秒',
        ],
        demerit: 'なし',
      },
      {
        id: 'patience',
        category: 'steady',
        name: '客の我慢時間延長',
        unlockWeek: 1,
        implemented: true,
        prices: [2000, 4500, 8000],
        meritByLevel: [
          '待ち時間 +2.5秒',
          '待ち時間 合計+5.0秒',
          '待ち時間 合計+8.0秒',
        ],
        demerit: 'なし',
      },
      {
        id: 'staff_nori',
        category: 'steady',
        name: '店員さん（海苔自動巻き）',
        unlockWeek: 2,
        implemented: true,
        prices: [8000],
        meritByLevel: [
          '海苔あり注文のおにぎりを、握り完了0.8秒後に自動で海苔巻きして提供（海苔なし注文と作り置きは手動）',
        ],
        demerit: '給料 +600円/日（固定費が800円→1,400円/日）',
      },
      {
        id: 'prep_queue',
        category: 'steady',
        name: '仕込み予約',
        unlockWeek: 2,
        implemented: true,
        prices: [8000],
        meritByLevel: [
          '炊飯器・鮭・天むす・ツナマヨの仕込み中にもう1回タップで次を予約。完了と同時に自動スタート',
        ],
        demerit: 'なし',
      },
      {
        id: 'warm_case',
        category: 'steady',
        name: '保温ケース',
        unlockWeek: 1,
        implemented: true,
        prices: [4000],
        meritByLevel: [
          '仕込み具材（鮭・天むす・ツナマヨ）のできたて時間が 5.0秒 → 10.0秒 に延長（できたて+100円）',
        ],
        demerit: 'なし',
      },
      {
        id: 'menu_filter',
        category: 'steady',
        name: 'メニュー絞り込み',
        unlockWeek: 1,
        implemented: true,
        prices: [1500],
        meritByLevel: [
          '朝画面で1具材を「本日休止」にして注文に出なくできる（いつでも変更可能）',
        ],
        demerit: '休止した具材の売上チャンスが減る',
      },

      /* --- ゴリ押し系（上手い人が稼ぐ） --- */
      {
        id: 'price_up',
        category: 'push',
        name: '値上げ',
        unlockWeek: 4,
        implemented: false,
        prices: [5000, 9000],
        meritByLevel: [
          '単価 +10%（合計）',
          '単価 +20%（合計）',
        ],
        demerit: 'Lv1: 客の我慢 -8% ／ Lv2: 客の我慢 -15%',
      },
      {
        id: 'express_call',
        category: 'push',
        name: '特急客の呼び込み',
        unlockWeek: 4,
        implemented: false,
        prices: [6000],
        meritByLevel: ['高単価な特急客の出現頻度アップ'],
        demerit: '特急客を逃すと評判 -5（通常は-3）',
      },
      {
        id: 'combo_up',
        category: 'push',
        name: 'コンボ倍率アップ',
        unlockWeek: 1,
        implemented: true,
        prices: [4000, 8000],
        meritByLevel: [
          '最大倍率 ×1.2 → ×1.5（3連続ごと +0.1）',
          '最大倍率 ×1.5 → ×2.0（2連続ごと +0.1）',
        ],
        demerit: '廃棄・客逃げするとコンボが0に戻る',
      },
      {
        id: 'backwater',
        category: 'push',
        name: '背水の陣',
        unlockWeek: 1,
        implemented: true,
        prices: [7000],
        meritByLevel: ['ONの間、すべてのおにぎり売上 +30%（購入後も朝にON/OFF切替可）'],
        demerit: 'ONの間、作業台が -1台（3台→2台、4台購入済みなら4台→3台）',
      },
      {
        id: 'large_set',
        category: 'push',
        name: '大盛り対応',
        unlockWeek: 2,
        implemented: true,
        prices: [3500],
        meritByLevel: ['2個セット注文のおにぎり単価 +20%'],
        demerit: 'なし',
      },

      /* --- 共通 --- */
      {
        id: 'extra_bench',
        category: 'common',
        name: '作業台追加',
        unlockWeek: 1,
        implemented: true,
        prices: [10000],
        meritByLevel: ['作業台が 3台 → 4台 に増加（背水の陣ON中は3台）'],
        demerit: 'なし',
      },
      {
        id: 'unlock_tunamayo',
        category: 'common',
        name: 'ツナマヨ解放',
        unlockWeek: 1,
        implemented: true,
        prices: [3000],
        meritByLevel: ['新具材「ツナマヨ」（450円・混ぜ時間3.0秒・在庫最大2）を追加'],
        demerit: '具材が4種→5種に増え、注文の種類が増える',
      },
      {
        id: 'unlock_yakionigiri',
        category: 'common',
        name: '焼きおにぎり解放',
        unlockWeek: 5,
        implemented: false,
        prices: [5000],
        meritByLevel: ['新具材「焼きおにぎり」（600円）を追加'],
        demerit: '具材が増え、仕込みの種類が増える',
      },
    ],

    UPGRADE_CATEGORIES: [
      { id: 'steady', label: 'コツコツ系（安定・省力）' },
      { id: 'push', label: 'ゴリ押し系（高売上）' },
      { id: 'common', label: '共通（設備・メニュー）' },
    ],

    /* 返済クイックボタン */
    REPAY_AMOUNTS: [1000, 5000, 10000],

    /* 車両カラー（既存流用） */
    TRAIN_LIVERIES: [
      'yamanote',
      'keihin',
      'osaka-orange',
      'sobu',
      'hankyu',
      'keikyu-red',
      'nankai-southern',
      'shinkansen',
    ],
    RARE_TRAIN_LIVERY: 'doctor-yellow',
    RARE_TRAIN_CHANCE: 0.05,
  };

  global.MGMT_CONFIG = CONFIG;
})(window);
