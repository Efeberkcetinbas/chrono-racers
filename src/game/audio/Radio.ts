import type { Director } from '../juice/Director'
const lines = [
  'Wheel to wheel!',
  'Engine recovered!',
  "You're in the lead!",
  'Rain incoming!',
  'Final lap!',
  'Perfect boost!',
  'Engine malfunction!',
  'What a finish!',
]
// Play only on-device voices. Never submit pilot names or text to an external service.
export class Radio {
  private previous = new Float64Array(8).fill(-Infinity)
  private sent = new Float64Array(8).fill(-Infinity)
  private until = 0
  private priority = -1
  private incoming = false
  private own?: SpeechSynthesisUtterance
  private synth =
    typeof window === 'undefined' ? undefined : window.speechSynthesis
  constructor(
    private level: number,
    private label: HTMLElement,
  ) {
    if (level > 0) this.synth?.getVoices()
  }
  update(f: Director, leading: boolean) {
    if (!(this.level > 0) || f.now < 0) return
    const t = f.now,
      wet = f.sky.to === 'rain' && f.sky.from !== 'rain' && f.sky.mix > 0
    let choice = -1
    for (let i = 0; i < lines.length; i++) {
      const stamp =
        i === 0
          ? f.battle
          : i === 1
            ? f.recovered
            : i === 2
              ? f.leader
              : i === 3
                ? wet && !this.incoming
                  ? t
                  : -Infinity
                : i === 4
                  ? f.final
                  : i === 5
                    ? f.player.power === 1
                      ? f.player.at
                      : -Infinity
                    : i === 6
                      ? f.player.power < 0
                        ? f.player.at
                        : -Infinity
                      : f.e.finished
                        ? t
                        : -Infinity
      if (stamp <= this.previous[i]) continue
      this.previous[i] = stamp
      if ((i !== 2 || leading) && t - stamp < 550 && t - this.sent[i] > 5700)
        choice = i
    }
    this.incoming = wet
    if (t >= this.until) this.label.hidden = true
    if (
      choice < 0 ||
      (t < this.until &&
        choice !== 7 &&
        (choice <= this.priority || this.until - t > 1250))
    )
      return
    this.priority = choice
    this.sent[choice] = t
    this.until = t + 2550
    this.label.hidden = false
    this.label.textContent = 'PIT RADIO   /   ' + lines[choice]
    const synth = this.synth
    if (!synth) return
    const voices = synth
      .getVoices()
      .filter((v) => v.localService && /^en[-_]/i.test(v.lang))
    const voice =
      voices.find((v) => /natural|premium|enhanced/i.test(v.name)) ?? voices[0]
    if (!voice) return
    if (synth.speaking && !this.own) return
    this.stop()
    const u = (this.own = new SpeechSynthesisUtterance(lines[choice]))
    u.voice = voice
    u.lang = voice.lang
    u.rate = 1.06
    u.volume = Math.min(1, this.level)
    u.onend = u.onerror = () => {
      if (this.own === u) this.own = undefined
    }
    synth.speak(u)
  }
  stop() {
    if (this.own) this.synth?.cancel()
    this.own = undefined
  }
}
