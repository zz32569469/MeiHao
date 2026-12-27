// 探索頁的聲音：全部用 WebAudio 當場合成，不用任何音檔。預設關，打開之後才建 AudioContext（要在使用者按下的當下）。
// 環境音：低沉的風（褐噪音過低通、慢慢起伏），夜晚多一點蟲鳴；腳步：短的濾波噪音，跑步重一點；
// 調查、門、地名浮現各一個短音。音量都壓低，不搶網頁本身。

/** @returns {AudioBuffer} */
function brownNoise(ctx, seconds) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.5;
  }
  return buf;
}

/** @returns {AudioBuffer} */
function whiteNoise(ctx, seconds) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function createSound() {
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {GainNode | null} */
  let master = null;
  /** @type {GainNode | null} */
  let crickets = null;
  let cricketTimer = 0;
  let night = false;
  let on = false;
  let white = /** @type {AudioBuffer | null} */ (null);

  const setup = () => {
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    white = whiteNoise(ctx, 1);

    // 風：褐噪音 → 低通 → 慢慢起伏的音量
    const wind = ctx.createBufferSource();
    wind.buffer = brownNoise(ctx, 6);
    wind.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(windGain.gain);
    wind.connect(lp).connect(windGain).connect(master);
    wind.start();
    lfo.start();

    crickets = ctx.createGain();
    crickets.gain.value = night ? 1 : 0;
    crickets.connect(master);
    const chirp = () => {
      if (!ctx || !crickets) return;
      cricketTimer = window.setTimeout(chirp, 700 + Math.random() * 2200);
      // 白天、關聲音、切到背景（音訊暫停中）時不建振盪器，只等下一次；不然回來時暫停期間排的蟲鳴會一起冒出來
      if (!night || !on || ctx.state !== "running") return;
      const t = ctx.currentTime;
      const f = 4200 + Math.random() * 700;
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        osc.frequency.value = f;
        const g = ctx.createGain();
        const t0 = t + i * 0.07;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(0.012, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
        osc.connect(g).connect(crickets);
        osc.start(t0);
        osc.stop(t0 + 0.06);
      }
    };
    chirp();
    return true;
  };

  /** 一段濾波噪音（腳步、門） */
  const noiseHit = (freq, q, peak, decay, delay = 0) => {
    if (!ctx || !master || !white || !on) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = white;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq * (0.9 + Math.random() * 0.2);
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(bp).connect(g).connect(master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.02);
  };

  /** 一個慢慢消失的音（調查、地名） */
  const tone = (freqs, peak, attack, decay, type = /** @type {OscillatorType} */ ("sine")) => {
    if (!ctx || !master || !on) return;
    const t = ctx.currentTime;
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak / freqs.length, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + attack + decay + 0.05);
    }
  };

  // 切到別的分頁、縮小視窗時整個音訊暫停，回來時聲音開著才接著播
  const onVisibility = () => {
    if (!ctx) return;
    if (document.hidden) {
      if (ctx.state === "running") ctx.suspend();
    } else if (on) ctx.resume();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    get on() {
      return on;
    },
    /** 要在使用者按下按鈕的當下呼叫（瀏覽器規定） */
    setOn(v) {
      on = v;
      if (v && !ctx && !setup()) {
        on = false;
        return false;
      }
      if (!ctx || !master) return on;
      if (v && !document.hidden) ctx.resume();
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(v ? 0.9 : 0, t + 0.4);
      // 關掉時等淡出完把整個音訊停下來，不在背景空轉
      if (!v) {
        const c = ctx;
        window.setTimeout(() => {
          if (!on && c.state === "running") c.suspend();
        }, 500);
      }
      return on;
    },
    setNight(v) {
      night = v;
      if (ctx && crickets) crickets.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.6);
    },
    step(kind) {
      if (kind === "run") noiseHit(700, 1.2, 0.18, 0.09);
      else noiseHit(520, 1.4, 0.1, 0.07);
    },
    /** 面前出現可以互動的東西 */
    notice() {
      tone([1318], 0.025, 0.01, 0.25);
    },
    inspect() {
      tone([392, 587], 0.07, 0.02, 1.2);
    },
    page() {
      tone([784], 0.025, 0.005, 0.18);
    },
    door() {
      noiseHit(180, 0.8, 0.35, 0.35);
      tone([98, 147], 0.08, 0.01, 0.6, "triangle");
    },
    /** 地名浮現 */
    area() {
      tone([65.4, 98, 130.8], 0.12, 0.8, 2.6);
    },
    destroy() {
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(cricketTimer);
      ctx?.close();
      ctx = null;
    },
  };
}
