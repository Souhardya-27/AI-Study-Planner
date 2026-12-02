// Web Audio API Synthesizer for pleasant UI sound effects without external audio files

class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;

    // Check localStorage for sound setting
    try {
      const settings = localStorage.getItem("studypilot_settings");
      if (settings) {
        const parsed = JSON.parse(settings);
        if (parsed.soundEnabled !== undefined) {
          this.enabled = parsed.soundEnabled;
        }
      }
    } catch {
      this.enabled = true;
    }
  }

  initCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playTone(freq, type = "sine", duration = 0.15, gainVal = 0.1) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.debug("Audio play skipped:", e);
    }
  }

  // Pleasant double chime on task completion
  playSuccess() {
    if (!this.enabled) return;
    this.playTone(523.25, "triangle", 0.12, 0.12); // C5
    setTimeout(() => this.playTone(659.25, "triangle", 0.18, 0.12), 100); // E5
    setTimeout(() => this.playTone(783.99, "sine", 0.35, 0.15), 200); // G5
  }

  // Subtle tap sound for buttons/navigation
  playClick() {
    if (!this.enabled) return;
    this.playTone(400, "sine", 0.05, 0.04);
  }

  // Cheerful alert for Pomodoro finish
  playTimerAlert() {
    if (!this.enabled) return;
    const notes = [587.33, 739.99, 880, 1174.66]; // D5, F#5, A5, D6
    notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, "sine", 0.3, 0.18), i * 150);
    });
  }

  // Toggle audio on/off
  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

export const sounds = new SoundManager();
export default sounds;
