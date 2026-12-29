/* =========================================================
 * Web Audio 効果音シンセ＋和風ポップBGM（外部音源ゼロ）
 * 既存Cloudflare版のSoundFXをベースに経営版SEを追加
 * ========================================================= */
(function (global) {
  'use strict';

  const SoundFX = (() => {
    let ctx = null;
    // 'all': BGM+SE / 'se': SEのみ / 'mute': 完全無音
    let soundMode = 'all';
    let bgmTimerId = null;
    let bgmStep = 0;
    let bgmTempoLevel = 0;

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
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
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

    function tone({ freq, endFreq = null, type = 'sine', start = 0, duration = 0.12, gain = 0.15 }) {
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
        if (mel > 0) tone({ freq: mel, type: 'triangle', duration: dur, gain: 0.034 });
        if (bass > 0) tone({ freq: bass, type: 'sine', duration: dur * 1.1, gain: 0.03 });
      }
      bgmStep = (bgmStep + 1) % BGM_MELODY.length;
      bgmTimerId = global.setTimeout(scheduleNextBgmStep, stepMs);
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
      startBgm() {
        if (bgmTimerId !== null) return;
        bgmStep = 0;
        bgmTempoLevel = 0;
        ensureContext();
        bgmTimerId = global.setTimeout(scheduleNextBgmStep, 120);
      },
      stopBgm() {
        if (bgmTimerId !== null) {
          global.clearTimeout(bgmTimerId);
          bgmTimerId = null;
        }
      },
      setBgmTempoLevel(level) {
        bgmTempoLevel = Math.max(0, Math.min(2, level));
      },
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
      playNoriOffStart() {
        tone({ freq: 660, endFreq: 990, type: 'triangle', duration: 0.08, gain: 0.12 });
      },
      playServe(combo, isFresh) {
        const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
        const root = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
        tone({ freq: root, type: 'triangle', duration: 0.11, gain: 0.16 });
        tone({ freq: root * 1.25, type: 'triangle', start: 0.055, duration: 0.14, gain: 0.16 });
        if (isFresh) tone({ freq: root * 1.5, type: 'sine', start: 0.1, duration: 0.22, gain: 0.14 });
      },
      playPrepStart() {
        tone({ freq: 300, endFreq: 420, type: 'sawtooth', duration: 0.08, gain: 0.07 });
      },
      playPrepDone() {
        tone({ freq: 740, type: 'sine', duration: 0.08, gain: 0.13 });
        tone({ freq: 1110, type: 'sine', start: 0.07, duration: 0.16, gain: 0.13 });
      },
      playReserve() {
        tone({ freq: 523.25, type: 'sine', duration: 0.06, gain: 0.1 });
        tone({ freq: 659.25, type: 'sine', start: 0.05, duration: 0.08, gain: 0.1 });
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
      playFinish() {
        tone({ freq: 523.25, type: 'triangle', duration: 0.16, gain: 0.14 });
        tone({ freq: 659.25, type: 'triangle', start: 0.12, duration: 0.16, gain: 0.14 });
        tone({ freq: 783.99, type: 'triangle', start: 0.24, duration: 0.18, gain: 0.14 });
        tone({ freq: 1046.5, type: 'triangle', start: 0.36, duration: 0.36, gain: 0.16 });
      },
      playBuy() {
        tone({ freq: 880, type: 'triangle', duration: 0.08, gain: 0.14 });
        tone({ freq: 1174.66, type: 'triangle', start: 0.07, duration: 0.16, gain: 0.15 });
      },
      playRepay() {
        tone({ freq: 659.25, type: 'sine', duration: 0.08, gain: 0.13 });
        tone({ freq: 987.77, type: 'sine', start: 0.06, duration: 0.1, gain: 0.14 });
        tone({ freq: 1318.5, type: 'triangle', start: 0.12, duration: 0.2, gain: 0.15 });
      },
      playGoalClear() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((f, idx) => {
          tone({ freq: f, type: 'triangle', start: idx * 0.1, duration: 0.26, gain: 0.16 });
        });
      },
    };
  })();

  global.SoundFX = SoundFX;
})(window);
