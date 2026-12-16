const FONT_SCALES = ["sm", "md", "lg", "xl"];
const SKINS = ["editorial", "universitario", "acervo"];

const THEME_COLORS = {
  editorial: { light: "#14384E", dark: "#0F2433" },
  universitario: { light: "#5D1727", dark: "#360E18" },
  acervo: { light: "#183B2C", dark: "#0F241B" }
};

export class A11yAudioManager {
  constructor(initialPrefs) {
    this._prefs = { ...initialPrefs };
    this._audioCtx = null;
    this.aplicarPreferencias();
  }

  aplicarPreferencias() {
    const root = document.documentElement;
    const skin = SKINS.includes(this._prefs.skin) ? this._prefs.skin : "editorial";
    root.setAttribute("data-skin", skin);

    if (this._prefs.theme === "light" || this._prefs.theme === "dark") {
      root.setAttribute("data-theme", this._prefs.theme);
    } else {
      root.removeAttribute("data-theme");
    }

    const scale = FONT_SCALES.includes(this._prefs.fontScale) ? this._prefs.fontScale : "md";
    root.setAttribute("data-font-scale", scale);

    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const efetivo = this._prefs.theme === "auto" ? (prefersDark ? "dark" : "light") : this._prefs.theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", THEME_COLORS[skin][efetivo === "dark" ? "dark" : "light"]);
    }
  }

  atualizarPrefs(nextPrefs) {
    this._prefs = { ...this._prefs, ...nextPrefs };
    this.aplicarPreferencias();
    if (this._prefs.ttsMuted) {
      this.pararLeitura();
    }
  }

  alterarFonte(delta) {
    const idx = FONT_SCALES.indexOf(this._prefs.fontScale || "md");
    const nextIdx = Math.max(0, Math.min(FONT_SCALES.length - 1, idx + delta));
    return FONT_SCALES[nextIdx];
  }

  alternarTema() {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const atualEfetivo = this._prefs.theme === "auto" ? (prefersDark ? "dark" : "light") : this._prefs.theme;
    return atualEfetivo === "dark" ? "light" : "dark";
  }

  falar(texto) {
    if (this._prefs.ttsMuted || !("speechSynthesis" in window) || !texto) return false;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(texto);
      utter.lang = "pt-BR";
      utter.rate = 1;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }

  pararLeitura() {
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignora erro de cancelamento em navegadores sem voz ativa
      }
    }
  }

  tocarFeedback(tipo) {
    if (!this._prefs.soundEnabled) return;

    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      if (tipo === "correct" || tipo === "wrong") {
        navigator.vibrate(25);
      }
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this._audioCtx) {
        this._audioCtx = new AudioCtx();
      }
      if (this._audioCtx.state === "suspended") {
        this._audioCtx.resume();
      }

      const now = this._audioCtx.currentTime;
      const osc = this._audioCtx.createOscillator();
      const gain = this._audioCtx.createGain();

      const presets = {
        correct: { freqStart: 523.25, freqEnd: 659.25, dur: 0.14, wave: "sine" },
        wrong: { freqStart: 260, freqEnd: 196, dur: 0.18, wave: "triangle" },
        hint: { freqStart: 440, freqEnd: 493.88, dur: 0.1, wave: "sine" },
        flip: { freqStart: 392, freqEnd: 440, dur: 0.08, wave: "sine" },
        bell: { freqStart: 659.25, freqEnd: 880, dur: 0.35, wave: "sine" }
      };

      const cfg = presets[tipo] || presets.hint;
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(cfg.freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(cfg.freqEnd, now + cfg.dur);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.dur);

      osc.connect(gain);
      gain.connect(this._audioCtx.destination);
      osc.start(now);
      osc.stop(now + cfg.dur);
    } catch {
      // Silencioso caso política de autoplay bloqueie o contexto
    }
  }
}
