import { useState, useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { TRACKS, lab, tuning } from '../config/gameConfig'
import { RaceEngine, comboName } from '../game/core/RaceEngine'
import { history, report } from '../game/core/telemetry'
import { sample, trackPolyline } from '../game/racing/tracks'
import { audio } from '../game/audio/AudioEngine'
import { useGameStore } from '../store/useGameStore'
import { RaceCanvas } from './scene/RaceWorld'
declare global {
  interface Window {
    labRace?: RaceEngine
  }
}
import type { OnlineView } from '../multiplayer/OnlineView'
export function Race({
  net,
  leave,
  ready,
  showResults,
}: {
  net?: OnlineView
  leave?: () => void
  ready?: () => void
  showResults?: () => void
} = {}) {
  const { raceSettings: offline, profile, finishRace, setView } = useGameStore()
  const cfg = net?.settings ?? offline
  const s = profile.settings
  const [names, setNames] = useState(false)
  function exitRace() {
    if (leave) leave()
    else setView('menu')
  }
  const [e] = useState(
    () => net ?? new RaceEngine(cfg, profile.upgrades[cfg.vehicleId]),
  )
  const root = useRef<HTMLElement>(null)
  const press = (timestamp: number) => {
    if (net && !root.current!.querySelector<HTMLElement>('.pause')!.hidden)
      return
    if (e.stop(timestamp)) {
      audio.tone('stop')
      if (s.vibration) navigator.vibrate?.(15)
    }
  }
  function pause() {
    if (e.finished) return
    if (net) {
      const node = root.current!.querySelector<HTMLElement>('.pause')!
      node.hidden = !node.hidden
      return
    }
    if (e.phase === 'PAUSED') e.resume()
    else e.pause()
    audio.pause(e.phase === 'PAUSED')
    root.current!.querySelector<HTMLElement>('.pause')!.hidden =
      e.phase !== 'PAUSED'
  }
  useEffect(() => {
    if (lab && !net) window.labRace = e
    const el = root.current!,
      q = (name: string) => el.querySelector<HTMLElement>('.' + name)!
    const cache = new Map<string, HTMLElement>()
    function write(key: string, value: string | number) {
      let node = cache.get(key)
      if (!node) {
        node = q(key)
        cache.set(key, node)
      }
      if (node.textContent !== String(value)) node.textContent = String(value)
    }
    const rows = Array.from(el.querySelectorAll<HTMLElement>('.runner')),
      dots = el.querySelectorAll('circle'),
      p = e.player,
      vec = new Vector3()
    const bar = q('rpm'),
      stop = q('stop-button') as HTMLButtonElement
    let raf = 0,
      timer = 0,
      previous = 0,
      last = -1,
      frames = 0,
      total = 0,
      peak = 0,
      round = 0,
      lastPass = -Infinity,
      lap = 0,
      lights = 4
    audio.setMusic('RACE')
    const tick = (now: number) => {
      if (e.phase === 'PAUSED') {
        previous = 0
        raf = requestAnimationFrame(tick)
        return
      }
      e.update(now)
      if (previous && e.round) {
        total += now - previous
        frames++
      }
      previous = now
      const rank = e.ranking,
        pos = rank.indexOf(p) + 1,
        v = e.counterValue,
        age = e.elapsed,
        locked = p.roundLocked,
        r = p.applied,
        final = e.lap === cfg.laps
      const fps = Math.round((frames * 1000) / Math.max(1, total))
      const speed = p.currentSpeed
      peak = Math.max(peak, audio.activeSources)
      if (lights !== e.countdown) {
        lights = e.countdown
        audio.tone(lights ? 'countdown' : 'go')
        write('lights', lights || 'GO!')
      }
      q('countdown').hidden = e.round > 0 && e.time > 0.35
      if ((net?.confirmedRound ?? e.round) !== round) {
        round = net?.confirmedRound ?? e.round
        if (r && (!net || (!p.finished && e.elapsed < 1000))) {
          audio.tone(
            r.overloaded
              ? 'overload'
              : r.value === 100
                ? 'perfect'
                : r.value >= 95
                  ? 'insane'
                  : r.value >= 85
                    ? 'boost'
                    : r.value >= 70
                      ? 'great'
                      : r.value >= 40
                        ? 'good'
                        : 'weak',
          )
          if (comboName(p) && p.combo <= 5) audio.tone('combo')
        }
      }
      if (e.passAt !== lastPass) {
        lastPass = e.passAt
        audio.tone('overtake')
      }
      if (e.round && lap !== e.lap) {
        lap = e.lap
        if (final) audio.tone('final')
      }
      const alert =
        e.now - e.leaderAt < 960
          ? net
            ? 'NEW LEADER · ' + net.leaderName
            : 'OVERTAKE  /  NEW LEADER'
          : e.now - e.passAt < 930
            ? 'OVERTAKE'
            : ''
      write('position-num', pos)
      write(
        'lap-num',
        (final ? 'FINAL LAP' : 'LAP ' + e.lap + ' / ' + cfg.laps) +
          '   ·   ' +
          Math.max(0, e.round).toString().padStart(2, '0'),
      )
      write('power-num', v > 100 ? '!' : v)
      write(
        'power-tag',
        net && p.finished
          ? 'FINISH'
          : net?.pending
            ? 'PENDING'
            : net && v > 100
              ? 'WAIT'
              : locked
                ? v > 100
                  ? 'OVERLOAD'
                  : 'LOCKED'
                : v === 100
                  ? 'PERFECT'
                  : v > 90
                    ? 'RISK'
                    : 'POWER',
      )
      write('active-rhythm', e.profile)
      write(
        'up-next',
        net && p.finished
          ? 'FINISH · DİĞER PİLOTLAR BEKLENİYOR'
          : !e.finished && e.round && e.resolveAt - e.now < 800
            ? 'NEXT  /  ' + e.next
            : locked && !e.finished
              ? v > 100
                ? 'MISFIRE'
                : 'BOOST QUEUED'
              : '',
      )
      write('event-tag', net && net.until > e.now ? net.message : alert)
      write('streak', p.combo >= 2 ? '×' + p.combo + '  ' + comboName(p) : '')
      bar.style.setProperty(
        '--power',
        v > 100
          ? '#ff514c'
          : v === 100
            ? '#ffe689'
            : v > 90
              ? '#ff8943'
              : v > 70
                ? '#ffd34e'
                : '#44edaa',
      )
      bar.style.setProperty('--pct', 100 * e.progress + '%')
      stop.disabled = e.phase !== 'TIMING_ACTIVE'
      if (net) {
        stop.classList.toggle('waiting', net.pending)
        write('net-quality', net.quality())
        if (!q('net-debug').hidden) write('net-debug', net.debug())
        el.dataset.round = String(e.round)
        el.dataset.go = String(e.go)
        el.dataset.profile = e.profile
      }
      const showLock = !net && locked && e.now - e.lockedAt < 390
      const showBoost =
        r &&
        (!net || !p.finished) &&
        age < 850 &&
        (!net || net.confirmedRound === e.round)
      const call = showLock ? p.lastResult : showBoost ? r : null
      const pop = q('result-pop')
      pop.hidden = !call
      if (call) {
        pop.className = 'result-pop ' + call.label.toLowerCase()
        write(
          'call-title',
          call.label === 'PERFECT'
            ? 'PERFECT SHIFT'
            : call.label === 'INSANE'
              ? 'INSANE BOOST'
              : call.label,
        )
        write(
          'call-gain',
          call.overloaded
            ? '−' +
                Math.round(call.penalty * 100) +
                '%  /  ' +
                tuning.penaltySeconds +
                ' S'
            : Math.round(call.points) +
                ' PTS   /   +' +
                (showLock ? call.totalDistance : p.pulse).toFixed(1) +
                ' M',
        )
      }
      el.classList.toggle(
        'rush',
        s.speedEffects && !s.reducedMotion && speed > 27,
      )
      if (now - last >= 66 || e.finished || last < 0) {
        last = now
        write('velocity', Math.round(speed * 3.6))
        write(
          'engine-status',
          p.overloadPenalty > 0.01
            ? 'MISFIRE'
            : p.boostEnergy > 0.01
              ? 'BOOST ACTIVE'
              : e.round
                ? 'CRUISE'
                : 'GRID',
        )
        if (s.fps) write('metric', fps + ' FPS')
        write(
          'gain',
          r
            ? r.overloaded
              ? 'OVERLOAD'
              : r.points.toFixed(0) + ' PTS   +' + p.pulse.toFixed(1) + ' M'
            : '',
        )
        q('race-fill').style.width =
          (100 * p.totalDistance) / e.totalRaceDistance + '%'
        el.dataset.metres = p.totalDistance.toFixed(3)
        e.entrants.forEach((d, i) => {
          const row = rows[i],
            place = rank.indexOf(d)
          if (
            row.children[0].textContent &&
            row.children[0].textContent !== String(place + 1) &&
            !s.reducedMotion
          )
            row.animate(
              [
                { opacity: 0.58, marginLeft: '6px' },
                { opacity: 1, marginLeft: '0px' },
              ],
              { duration: 225 },
            )
          row.style.transform = 'translateY(' + place * 100 + '%)'
          if (row.children[0].textContent !== String(place + 1))
            row.children[0].textContent = String(place + 1)
          const status =
            net && d.roundLocked && d.lastResult && !d.lastResult.overloaded
              ? String(d.lastResult.rawValue)
              : d.overloadPenalty > 0.01
                ? '!'
                : d.boostEnergy > 0.01
                  ? '» ' + (d.applied?.rawValue || '')
                  : d.applied?.overloaded
                    ? 'OL'
                    : String(d.applied?.rawValue ?? '–')
          if (row.children[3].textContent !== status)
            row.children[3].textContent = status
          const gap = d.dnf
            ? 'DNF'
            : d.finished
              ? 'FIN'
              : place
                ? '+' + (rank[0].totalDistance - d.totalDistance).toFixed(1)
                : 'LEAD'
          if (row.children[4].textContent !== gap)
            row.children[4].textContent = gap
          sample(cfg.trackId, d.totalDistance / e.trackLength, d.lane, vec)
          dots[i].setAttribute('cx', String(26 + vec.x / 1.5))
          dots[i].setAttribute('cy', String(24 + vec.z / 1.5))
        })
        audio.drive(
          p.vehicleId,
          speed,
          p.overloadPenalty,
          e.round > 1 &&
            rank.some(
              (b) => b !== p && Math.abs(b.totalDistance - p.totalDistance) < 4,
            ),
          final && !!e.round,
        )
      }
      if (e.finished) {
        const won = e.winnerIds.includes(p.id)
        audio.stopDrive()
        audio.tone('finish')
        audio.tone('crowd')
        audio.setMusic(won ? 'VICTORY' : 'RESULTS')
        if (!net) history.unshift(report(e, fps, peak))
        history.splice(30)
        q('flag').hidden = false
        write(
          'flag-title',
          e.photo ? 'PHOTO FINISH' : won ? 'VICTORY' : 'FINISH',
        )
        write(
          'flag-gap',
          (e.winnerIds.length > 1
            ? 'TIE  ·  ' +
              rank
                .filter((d) => e.winnerIds.includes(d.id))
                .map((d) => d.name)
                .join(' + ')
            : won
              ? 'YOU WIN'
              : rank[0].name + ' WINS') +
            (e.photo ? '  /  ' + e.gap.toFixed(2) + ' ms' : ''),
        )
        timer = window.setTimeout(
          () => (net ? showResults?.() : finishRace(e.raceId, rank, e.time)),
          1850,
        )
        return
      }
      raf = requestAnimationFrame(tick)
    }
    function key(ev: KeyboardEvent) {
      if (ev.repeat) return
      if (ev.code === 'Space') {
        ev.preventDefault()
        press(ev.timeStamp)
      }
      if (ev.code === 'Escape') pause()
    }
    const hidden = () => {
      if (!net && document.hidden && e.phase !== 'PAUSED') pause()
    }
    addEventListener('keydown', key)
    document.addEventListener('visibilitychange', hidden)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hidden)
      audio.stopDrive()
      audio.pause(false)
      if (lab) delete window.labRace
    }
  }, [e])
  return (
    <main
      ref={root}
      className={
        net
          ? 'screen race-screen net-race ' + (names ? 'tags-on' : '')
          : 'screen race-screen'
      }
    >
      <div className="race-canvas">
        <RaceCanvas e={e} s={s} ready={ready} />
      </div>
      <div className="wind-lines" />
      <header className="ribbon">
        <b className="position-num">1</b>
        <span>/{e.entrants.length}</span>
        <div>
          {TRACKS[cfg.trackId].name}
          <strong className="lap-num" />
          <i>
            <i className="race-fill" />
          </i>
        </div>
      </header>
      {net && <pre className="net-debug" hidden />}
      <div className="race-actions">
        {net && (
          <>
            <button
              className="net-quality"
              title="Network debug"
              onClick={() => {
                const n =
                  root.current!.querySelector<HTMLElement>('.net-debug')!
                n.hidden = !n.hidden
              }}
            />
            <button
              title="Pilot adları"
              onClick={() => {
                e.showNames = !names
                setNames((v) => !v)
              }}
            >
              ID
            </button>
          </>
        )}
        {s.fps && <span className="metric" />}
        <button aria-label="Pause" onClick={pause}>
          Ⅱ
        </button>
        <button aria-label="Exit race" onClick={exitRace}>
          ×
        </button>
      </div>
      <aside
        className="board"
        style={{ '--count': e.entrants.length } as React.CSSProperties}
      >
        <header>
          LIVE <span>GAP / M</span>
        </header>
        {e.entrants.map((d) => (
          <div
            key={d.id}
            className={'runner ' + (d === e.player ? 'human' : '')}
          >
            <b />
            <i style={{ background: d.color }} />
            <strong title={d.name}>
              {net && !d.human ? 'BOT ' : ''}
              {d.name}
            </strong>
            <small />
            <span />
          </div>
        ))}
      </aside>
      <div className="course">
        <svg viewBox="0 0 54 50">
          <polyline
            points={trackPolyline(cfg.trackId)}
            fill="none"
            stroke="#d3e6f2"
            strokeWidth="1.6"
          />
          {e.entrants.map((d) => (
            <circle
              key={d.id}
              r={d === e.player ? 2.1 : 1.1}
              fill={d.color}
              stroke="#121a2a"
              strokeWidth=".45"
            />
          ))}
        </svg>
      </div>
      <div className="event-tag" />
      <div className="streak" />
      <section className="rpm">
        <div className="rpm-speed">
          <div>
            <b className="velocity" /> KM/H
          </div>
          <strong className="engine-status" />
          <span className="gain" />
        </div>
        <div className="readout">
          <b className="power-num">1</b>
          <small className="power-tag" />
        </div>
        <div className="dial">
          <header>
            <b className="active-rhythm" />
            <span className="up-next" />
          </header>
          <div className="rail">
            <i />
            <b />
          </div>
          <footer>
            <span>01</span>
            <span>70</span>
            <span>90</span>
            <span>100</span>
          </footer>
        </div>
        <button
          className="stop-button"
          onPointerDown={(ev) => {
            ev.preventDefault()
            if (ev.isPrimary && ev.button === 0) press(ev.timeStamp)
          }}
        >
          <span>STOP</span>
          <small>SPACE</small>
        </button>
      </section>
      <div className="result-pop" hidden>
        <b className="call-title" />
        <span className="call-gain" />
      </div>
      <div className="countdown">
        <small>GET READY</small>
        <b className="lights">3</b>
      </div>
      <div className="pause" hidden>
        <div>
          <p>{net ? 'FRIENDS ON TRACK' : 'FULL THROTTLE'}</p>
          <h2>{net ? 'YARIŞ DEVAM EDİYOR' : 'RACE PAUSED'}</h2>
          <button className="button primary" onClick={pause}>
            RESUME
          </button>
          <button className="button" onClick={exitRace}>
            {net ? 'LEAVE ROOM' : 'QUIT TO MENU'}
          </button>
        </div>
      </div>
      <div className="flag" hidden>
        <b className="flag-title" />
        <span className="flag-gap" />
      </div>
    </main>
  )
}
