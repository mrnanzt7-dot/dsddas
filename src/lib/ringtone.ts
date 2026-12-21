class RingtoneController {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private mode: 'incoming' | 'outgoing' | null = null;
  private enabled = true;
  private volumeScale = 0.75; // 0..1

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public configure(opts: { enabled?: boolean; volumePercent?: number }) {
    if (typeof opts.enabled === 'boolean') {
      this.enabled = opts.enabled;
      if (!opts.enabled) this.stop();
    }
    if (typeof opts.volumePercent === 'number') {
      this.volumeScale = Math.max(0, Math.min(1, opts.volumePercent / 100));
    }
  }

  private playPulse(freqs: number[], durationSec: number, baseVolume: number) {
    if (!this.enabled || this.volumeScale <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const vol = Math.max(0.0005, baseVolume * this.volumeScale);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(vol, now + 0.03);
    master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    master.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    });
  }

  public playMessageChime() {
    this.playPulse([587.33, 880], 0.14, 0.04);
  }

  public playTestTone() {
    this.playPulse([523.25, 659.25], 0.25, 0.08);
    window.setTimeout(() => {
      this.playPulse([659.25, 783.99], 0.28, 0.08);
    }, 260);
  }

  public start(mode: 'incoming' | 'outgoing') {
    if (!this.enabled) return;
    if (this.mode === mode) return;
    this.stop();
    this.mode = mode;

    const ringOnce = () => {
      if (this.mode === 'incoming') {
        this.playPulse([523.25, 659.25], 0.35, 0.09);
        window.setTimeout(() => {
          if (this.mode === 'incoming') {
            this.playPulse([659.25, 783.99], 0.4, 0.09);
          }
        }, 420);
      } else if (this.mode === 'outgoing') {
        this.playPulse([440, 480], 0.9, 0.05);
      }
    };

    ringOnce();
    this.timer = window.setInterval(ringOnce, mode === 'incoming' ? 2400 : 3200);
  }

  public stop() {
    this.mode = null;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const ringtone = new RingtoneController();

export function sendDesktopNotification(
  title: string,
  body: string,
  opts?: { tag?: string; onClick?: () => void; requireInteraction?: boolean; vibrate?: number[] }
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const isCall = Boolean(opts?.tag?.startsWith('call-'));
  const notifOptions: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body,
    tag: opts?.tag,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    requireInteraction: opts?.requireInteraction ?? isCall,
    renotify: isCall,
    vibrate: opts?.vibrate ?? (isCall ? [300, 150, 300, 150, 400] : [120]),
  };

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (reg && typeof reg.showNotification === 'function') {
          return reg.showNotification(title, notifOptions);
        }
        throw new Error('no-sw-reg');
      })
      .catch(() => {
        try {
          const n = new Notification(title, {
            body,
            tag: opts?.tag,
            icon: '/pwa-192x192.png',
          });
          if (opts?.onClick) {
            n.onclick = () => {
              window.focus();
              opts.onClick?.();
              n.close();
            };
          }
        } catch {
          // Ignore blocked notification errors in embedded iframes
        }
      });
    return;
  }

  try {
    const n = new Notification(title, {
      body,
      tag: opts?.tag,
      icon: '/pwa-192x192.png',
    });
    if (opts?.onClick) {
      n.onclick = () => {
        window.focus();
        opts.onClick?.();
        n.close();
      };
    }
  } catch {
    // Ignore blocked notification errors in embedded iframes
  }
}
