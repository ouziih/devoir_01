let audioContext = null
let enabled = false
let lastSoundAt = 0

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Context = window.AudioContext ?? window.webkitAudioContext
  if (!Context) return null
  if (!audioContext) audioContext = new Context()
  return audioContext
}

export function isLiveSoundsEnabled() { return enabled }
export async function enableLiveSounds() {
  const context = getAudioContext()
  if (!context) return false
  if (context.state === 'suspended') await context.resume()
  enabled = true
  return true
}
export function disableLiveSounds() { enabled = false }

export function playLiveSound(kind = 'click') {
  if (!enabled) return
  const context = getAudioContext()
  if (!context || context.state !== 'running') return
  const now = performance.now()
  if (now - lastSoundAt < 120) return
  lastSoundAt = now
  const notes = {
    enable: [660], click: [550], chat: [660, 880], sent: [520, 700],
    reaction: [740], hand: [440, 660, 880], activity: [523, 659, 784], closed: [587, 440],
  }[kind] ?? [550]
  const start = context.currentTime
  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const onset = start + index * 0.075
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, onset)
    gain.gain.setValueAtTime(0.0001, onset)
    gain.gain.exponentialRampToValueAtTime(0.045, onset + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.12)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(onset)
    oscillator.stop(onset + 0.13)
  })
}
