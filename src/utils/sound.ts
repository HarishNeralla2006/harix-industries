// Subtle Web Audio API synthesizer for holographic HUD feedback (muted by default)

let audioCtx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctx) return null
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

export type SfxType = 'hover' | 'focus' | 'reset' | 'tick'

export function playHudSfx(type: SfxType, enabled: boolean): void {
  if (!enabled) return
  const ctx = getContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.connect(gain)
  gain.connect(ctx.destination)

  if (type === 'hover') {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(680, now)
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.045)
    gain.gain.setValueAtTime(0.025, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
    osc.start(now)
    osc.stop(now + 0.06)
  } else if (type === 'focus') {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(340, now)
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14)
    gain.gain.setValueAtTime(0.05, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17)
    osc.start(now)
    osc.stop(now + 0.18)
  } else if (type === 'reset') {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(620, now)
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.14)
    gain.gain.setValueAtTime(0.04, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    osc.start(now)
    osc.stop(now + 0.17)
  } else {
    osc.type = 'square'
    osc.frequency.setValueAtTime(1040, now)
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.03)
    gain.gain.setValueAtTime(0.02, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)
    osc.start(now)
    osc.stop(now + 0.045)
  }
}
