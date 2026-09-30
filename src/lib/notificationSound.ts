// Synthesized audio alert utilizing browser Web Audio API
class SoundFX {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playChime(category: 'important_event' | 'new_feature' | 'recommendation' = 'important_event') {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const gainNode = ctx.createGain();
      gainNode.connect(ctx.destination);

      if (category === 'important_event') {
        // High-priority dual tone chime (F5 -> A5)
        this.playTone(ctx, gainNode, 698.46, now, 0.12, 0.15);
        this.playTone(ctx, gainNode, 880.00, now + 0.1, 0.22, 0.18);
      } else if (category === 'new_feature') {
        // Futuristic ascending triad (C5 -> E5 -> G5)
        this.playTone(ctx, gainNode, 523.25, now, 0.1, 0.12);
        this.playTone(ctx, gainNode, 659.25, now + 0.08, 0.1, 0.12);
        this.playTone(ctx, gainNode, 783.99, now + 0.16, 0.22, 0.15);
      } else {
        // Warm subtle ambient harmonic (D5 -> G5)
        this.playTone(ctx, gainNode, 587.33, now, 0.12, 0.12);
        this.playTone(ctx, gainNode, 783.99, now + 0.1, 0.2, 0.14);
      }
    } catch (e) {
      console.warn('Audio chime warning:', e);
    }
  }

  private playTone(ctx: AudioContext, gainNode: GainNode, freq: number, startTime: number, duration: number, peakVol: number) {
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.exponentialRampToValueAtTime(peakVol, startTime + 0.02);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(noteGain);
    noteGain.connect(gainNode);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}

export const soundFX = new SoundFX();
