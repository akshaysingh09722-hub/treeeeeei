(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};
  var ctx = null;
  var musicTimer = null;
  var musicStep = 0;
  var isPaused = false;

  // Cozy gentle pentatonic garden arpeggio (C major / A minor pastoral feel)
  var MUSIC_NOTES = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 349.23, 440.00, 587.33, 440.00, 349.23];

  function getSettings() {
    if (MM.State && MM.State.get()) {
      return MM.State.get().settings;
    }
    return { sfxMuted: false, musicMuted: false, sfxVolume: 0.75, musicVolume: 0.35 };
  }

  function ensureCtx() {
    if (ctx) {
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch (e) {
      return null;
    }
    return ctx;
  }

  function playTone(freq, duration, type, baseGain, delay) {
    var s = getSettings();
    if (s.sfxMuted || s.sfxVolume <= 0) return;
    var ac = ensureCtx();
    if (!ac) return;

    var vol = Math.max(0.001, (baseGain || 0.12) * s.sfxVolume);
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function tickMusic() {
    var s = getSettings();
    if (isPaused || document.hidden || s.musicMuted || s.musicVolume <= 0) return;
    var ac = ensureCtx();
    if (!ac || ac.state !== "running") return;

    var freq = MUSIC_NOTES[musicStep % MUSIC_NOTES.length];
    musicStep++;
    var vol = Math.max(0.001, 0.032 * s.musicVolume);
    var t0 = ac.currentTime;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.15);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 1.2);
  }

  var Sound = {
    unlock: function () {
      ensureCtx();
      this.startMusic();
    },
    setPaused: function (paused) {
      isPaused = !!paused;
    },
    startMusic: function () {
      if (musicTimer) return;
      musicTimer = setInterval(tickMusic, 950);
    },
    playClick: function () {
      playTone(580, 0.055, "sine", 0.08, 0);
    },
    playPickup: function () {
      playTone(440, 0.07, "triangle", 0.09, 0);
      playTone(560, 0.07, "sine", 0.07, 0.025);
    },
    playMove: function () {
      playTone(390, 0.08, "sine", 0.07, 0);
    },
    playSpawn: function () {
      playTone(360, 0.09, "triangle", 0.11, 0);
      playTone(520, 0.11, "sine", 0.09, 0.04);
    },
    playMerge: function (tier) {
      var base = 340 + Math.min(tier, 7) * 44;
      playTone(base, 0.14, "triangle", 0.14, 0);
      playTone(base * 1.25, 0.16, "sine", 0.12, 0.05);
      playTone(base * 1.5, 0.22, "sine", 0.11, 0.10);
      if (tier >= 5) {
        playTone(base * 2, 0.26, "triangle", 0.09, 0.15);
      }
    },
    playCoin: function () {
      playTone(987.77, 0.07, "sine", 0.08, 0);
      playTone(1318.51, 0.14, "sine", 0.08, 0.05);
    },
    playXP: function () {
      playTone(659.25, 0.08, "triangle", 0.06, 0);
      playTone(783.99, 0.11, "triangle", 0.06, 0.04);
    },
    playLevelUp: function () {
      [440, 554.37, 659.25, 880, 1108.73].forEach(function (f, i) {
        playTone(f, 0.26, "triangle", 0.12, i * 0.07);
      });
    },
    playReward: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        playTone(f, 0.18, "triangle", 0.11, i * 0.06);
      });
    },
    playError: function () {
      playTone(175, 0.12, "sawtooth", 0.07, 0);
      playTone(140, 0.14, "triangle", 0.06, 0.06);
    }
  };

  MM.Sound = Sound;
})(window);
