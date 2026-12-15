// === REST TIMER MODULE ===
// Rest timer with sound + vibration, can be toggled on/off

const TimerModule = {
  remaining: 0,
  total: 0,
  endsAt: null,
  pausedRemainingMs: null,
  intervalId: null,
  isActive: false,
  isPaused: false,
  onCompleteCallback: null,
  onTickCallback: null,
  storageKey: 'gym_rest_timer',

  start(seconds, onTick, onComplete) {
    // Check if timer is enabled in settings
    const settings = DB.getSettings();
    if (!settings.timerEnabled) return;

    this.stop();
    this.total = seconds;
    this.endsAt = Date.now() + seconds * 1000;
    this.remaining = seconds;
    this.pausedRemainingMs = null;
    this.isActive = true;
    this.isPaused = false;
    this.onTickCallback = onTick;
    this.onCompleteCallback = onComplete;
    this.persist();

    if (onTick) onTick(this.remaining, this.total);
    this.runTicker();
  },

  runTicker() {
    if (this.intervalId) clearInterval(this.intervalId);
    // Wall-clock based: throttled intervals in a background/locked tab
    // cannot stretch the rest — remaining time is derived from endsAt.
    this.intervalId = setInterval(() => {
      if (!this.isActive || this.isPaused || !this.endsAt) return;
      this.remaining = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1000));
      if (this.onTickCallback) this.onTickCallback(this.remaining, this.total);
      if (this.remaining <= 0) {
        this.complete();
      }
    }, 200);
  },

  persist() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        endsAt: this.endsAt,
        total: this.total,
        pausedRemainingMs: this.pausedRemainingMs,
      }));
    } catch (e) {
      // Storage blocked/full: the timer still works for this page session.
    }
  },

  clearPersisted() {
    try { localStorage.removeItem(this.storageKey); } catch (e) { /* ignore */ }
  },

  // Re-attach a timer saved before a reload. Returns
  // 'restored' | 'paused' | 'expired' | null.
  restore(onTick, onComplete) {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(this.storageKey) || 'null'); } catch (e) { /* ignore */ }
    if (!saved || !Number.isFinite(saved.total) || saved.total <= 0) return null;

    this.onTickCallback = onTick;
    this.onCompleteCallback = onComplete;
    this.total = saved.total;

    if (Number.isFinite(saved.pausedRemainingMs)) {
      this.isPaused = true;
      this.isActive = true;
      this.endsAt = null;
      this.pausedRemainingMs = saved.pausedRemainingMs;
      this.remaining = Math.max(0, Math.ceil(this.pausedRemainingMs / 1000));
      if (onTick) onTick(this.remaining, this.total);
      return 'paused';
    }

    if (!Number.isFinite(saved.endsAt)) {
      this.clearPersisted();
      return null;
    }
    this.endsAt = saved.endsAt;
    this.remaining = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1000));
    if (this.remaining <= 0) {
      this.clearPersisted();
      return 'expired';
    }
    this.isActive = true;
    this.isPaused = false;
    this.pausedRemainingMs = null;
    if (onTick) onTick(this.remaining, this.total);
    this.runTicker();
    return 'restored';
  },

  pause() {
    if (!this.isActive || this.isPaused) return;
    this.isPaused = true;
    this.pausedRemainingMs = this.endsAt ? Math.max(0, this.endsAt - Date.now()) : this.remaining * 1000;
    this.endsAt = null;
    this.persist();
  },

  resume() {
    if (!this.isActive || !this.isPaused) return;
    this.isPaused = false;
    this.endsAt = Date.now() + (this.pausedRemainingMs != null ? this.pausedRemainingMs : this.remaining * 1000);
    this.pausedRemainingMs = null;
    this.persist();
    this.runTicker();
  },

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isActive = false;
    this.isPaused = false;
    this.endsAt = null;
    this.pausedRemainingMs = null;
    this.remaining = 0;
    this.clearPersisted();
  },

  adjust(deltaSeconds) {
    if (!this.isActive) return;
    this.total = Math.max(1, this.total + deltaSeconds);
    if (this.isPaused) {
      this.pausedRemainingMs = Math.max(0, (this.pausedRemainingMs || 0) + deltaSeconds * 1000);
      this.remaining = Math.ceil(this.pausedRemainingMs / 1000);
      this.persist();
      if (this.remaining <= 0) {
        this.complete();
        return;
      }
    } else if (this.endsAt) {
      this.endsAt += deltaSeconds * 1000;
      this.remaining = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1000));
      this.persist();
      if (this.remaining <= 0) {
        this.complete();
        return;
      }
    }
    if (this.onTickCallback) this.onTickCallback(this.remaining, this.total);
  },

  complete() {
    this.stop();
    this.playSound();
    this.vibrate();
    if (this.onCompleteCallback) this.onCompleteCallback();
  },

  playSound() {
    try {
      const ctx = this.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      [0, 0.2, 0.4].forEach(delay => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.15);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.15);
      });
    } catch (e) {
      console.error('Sound playback error:', e);
    }
  },

  vibrate() {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([200, 100, 200, 100, 200]);
      } catch (e) {
        // Ignore vibration errors
      }
    }
  },

  // Mobile browsers only allow audio after a user gesture. Create/resume the
  // context on the first tap so the end-of-rest beeps can actually play.
  unlockAudio() {
    try {
      if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    } catch (e) {
      // Audio unavailable (rare): timer still completes silently.
    }
  },

  format(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  },
};
