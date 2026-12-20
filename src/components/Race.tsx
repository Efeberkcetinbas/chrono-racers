import { Highlights, reelDuration } from '../game/juice/Highlights'
import { Radio } from '../game/audio/Radio'
import { CAMERAS, type CameraMode } from '../types/game'
import './broadcast.css'
import { labels } from '../../shared/weather'
import { Director, studio } from '../game/juice/Director'
import { Studio, studioSettings } from './Studio'
import { useState, useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { TRACKS, lab } from '../config/gameConfig'
import { RaceEngine, comboName } from '../game/core/RaceEngine'
import { history, report } from '../game/core/telemetry'
import { sample, trackPolyline } from '../game/racing/tracks'
import { audio } from '../game/audio/AudioEngine'
import { useGameStore } from '../store/useGameStore'
import { RaceCanvas } from './scene/RaceWorld'
declare global {
  interface Window {
    labRace?: RaceEngine
    motorsportLab?: Director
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
  const demo = studio && !net
  const cfg = net?.settings ?? (demo ? studioSettings(offline) : offline)
  const s = profile.settings
  const [names, setNames] = useState(false)
  function exitRace() {
    if (demo) location.assign('?lab')
    else if (leave) leave()
    else setView('menu')
  }
  const [e] = useState(() => {
    if (net) return net
    const engine = new RaceEngine(cfg, profile.upgrades[cfg.vehicleId])
    const style = profile.cosmetics[cfg.vehicleId]
    if (style) {
      engine.player.cosmetics = style
      engine.player.color = style.primary
    }
    return engine
  })
  const [fx] = useState(() => {
    const f = new Director(e, (k) => audio.tone(k))
    f.intensity = s.intensity
    return f
  })
  const [film, setFilm] = useState<Director>()
  const [watching, setWatching] = useState(false)
  const [targets, setTargets] = useState<string[]>([])
  const [subject, follow] = useState('')
  const [camera, choose] = useState<CameraMode>('TV BROADCAST')
  const skip = useRef(() => {})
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
    if (lab && !net) {
      window.labRace = e
      window.motorsportLab = fx
    }
    const el = root.current!,
      cache = new Map<string, HTMLElement>()
    function q(name: string) {
      let node = cache.get(name)
      if (!node) {
        node = el.querySelector<HTMLElement>('.' + name)!
        cache.set(name, node)
      }
      return node
    }
    function write(key: string, value: string | number) {
      const node = q(key)
      if (node.textContent !== String(value)) node.textContent = String(value)
    }
    const rows = Array.from(el.querySelectorAll<HTMLElement>('.runner')),
      dots = el.querySelectorAll('circle'),
      p = e.player,
      vec = new Vector3()
    const bar = q('rpm'),
      rail = q('rail'),
      countdown = q('countdown'),
      namesByPlace = rows.map((row) => [
        row.children[0],
        row.children[3],
        row.children[4],
      ]),
      warmUntil = performance.now() + 640,
      stop = q('stop-button') as HTMLButtonElement
    let raf = 0,
      timer = 0,
      previous = 0,
      last = -1,
      frames = 0,
      total = 0,
      peak = 0,
      lastGroup = '',
      lastBurst = -Infinity,
      lights = 4
    // Force the actual CSS gradient and filter paths through the compositor
    // while the grid is on screen, never on a mid-race reconnect.
    let warming = !s.reducedMotion && !e.round && e.go - e.now > 1200
    if (warming) el.classList.add('grid-warm')
    let lastRound = -1,
      lastLap = -1,
      lastProgress = -1,
      lastPower = '',
      lastCombo = -1,
      lastStreak = -1
    const reel = new Highlights(fx),
      radio = new Radio(s.radio * s.master, q('radio-line'))
    let watchingNow = false,
      active = '',
      finished = false
    audio.setMusic('RACE')
    const tick = (now: number) => {
      if (e.phase === 'PAUSED') {
        previous = 0
        raf = requestAnimationFrame(tick)
        return
      }
      e.update(now)
      if (warming && (now >= warmUntil || e.round)) {
        warming = false
        el.classList.remove('grid-warm')
      }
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
      const hideLights = e.round > 0 && e.time > 0.35
      if (countdown.hidden !== hideLights) countdown.hidden = hideLights
      fx.update(rank, net)
      reel.record(rank)
      radio.update(fx, pos === 1)
      if (net && !e.finished && (p.finished || p.dnf)) {
        if (!watchingNow) {
          watchingNow = true
          setWatching(true)
          q('pause').hidden = true
          fx.camera = 'TV BROADCAST'
        }
        if (now - last >= 66) {
          const running = rank.filter((d) => !d.dnf && !d.finished)
          const ids = running.map((d) => d.id)
          const available = ids.join(',')
          if (active !== available) {
            active = available
            setTargets(ids)
          }
          if (!fx.focus || fx.focus.driver.dnf || fx.focus.driver.finished) {
            fx.focus = fx.cars.find((c) => c.driver === running[0])
            follow(fx.focus?.driver.id ?? '')
          }
        }
      }
      fx.stats.voices = audio.activeSources
      const alert = fx.now < fx.groupUntil ? fx.group : ''
      if (alert !== lastGroup) {
        lastGroup = alert
        if (alert && !s.reducedMotion)
          q('event-tag').animate(
            [
              { opacity: 0.2, translate: '0 -12px' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 180 },
          )
      }
      if (fx.player.at !== lastBurst) {
        lastBurst = fx.player.at
        if (
          s.screenFlash &&
          !s.reducedMotion &&
          Math.abs(fx.player.power) > 0.65
        ) {
          const flash = q('flash')
          flash.style.color =
            fx.player.power < 0
              ? '#ff4112'
              : fx.player.power === 1
                ? '#ffdb52'
                : '#53d9ff'
          flash.animate([{ opacity: 0.51 * fx.intensity }, { opacity: 0 }], {
            duration: 280,
          })
        }
      }
      el.classList.toggle('last-lap', fx.now - fx.final < 2500)
      q('power-num').classList.toggle('hundred', v === 100 && (!net || locked))
      write('position-num', pos)
      const windowChanged = lastRound !== e.round
      if (windowChanged || lastLap !== e.lap) {
        lastRound = e.round
        lastLap = e.lap
        write(
          'lap-num',
          (final ? 'FINAL LAP' : 'LAP ' + e.lap + ' / ' + cfg.laps) +
            '   ·   ' +
            Math.max(0, e.round).toString().padStart(2, '0'),
        )
      }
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
      if (!demo && (lastCombo !== p.combo || lastStreak !== p.streak)) {
        lastCombo = p.combo
        lastStreak = p.streak
        write('streak', p.combo >= 2 ? '×' + p.combo + '  ' + comboName(p) : '')
      }
      const power =
        v > 100
          ? '#ff514c'
          : v === 100
            ? '#ffe689'
            : v > 90
              ? '#ff8943'
              : v > 70
                ? '#ffd34e'
                : '#44edaa'
      if (power !== lastPower) {
        bar.style.setProperty('--power', power)
        lastPower = power
      }
      const progress = e.progress
      if (progress !== lastProgress) {
        rail.style.setProperty('--pct', 100 * progress + '%')
        lastProgress = progress
      }
      const disabled = e.phase !== 'TIMING_ACTIVE'
      if (stop.disabled !== disabled) stop.disabled = disabled
      if (net) {
        stop.classList.toggle('waiting', net.pending)
        if (now - last >= 66 || last < 0 || windowChanged) {
          write('net-quality', net.quality())
          if (!q('net-debug').hidden) write('net-debug', net.debug())
          if (el.dataset.go !== String(e.go)) el.dataset.go = String(e.go)
          if (el.dataset.round !== String(e.round))
            el.dataset.round = String(e.round)
          if (el.dataset.profile !== e.profile) el.dataset.profile = e.profile
        }
      }
      const special = fx.now < fx.bannerUntil && fx.banner
      const call =
        !demo &&
        r &&
        fx.now - fx.player.at < 675 &&
        (!net || net.confirmedRound === e.round) &&
        age < 675 &&
        !p.finished
          ? r
          : null
      const pop = q('result-pop')
      if (pop.hidden !== (!special && !call)) pop.hidden = !special && !call
      if (special || call) {
        const failure = special === 'ENGINE FAILURE',
          perfect = special === 'PERFECT SHIFT'
        const style =
          'result-pop ' +
          (failure
            ? 'overload'
            : perfect
              ? 'perfect'
              : special
                ? 'insane'
                : 'normal')
        if (pop.className !== style) pop.className = style
        write('call-title', special || call?.label || '')
        write(
          'call-gain',
          failure
            ? 'OVERLOAD'
            : perfect
              ? '100  /  MAXIMUM BOOST'
              : special && demo
                ? '98  /  TURBO'
                : call
                  ? Math.round(call.points) +
                    ' PTS   /   +' +
                    p.pulse.toFixed(1) +
                    ' M'
                  : 'BOOST',
        )
      }
      if (demo) write('streak', fx.now - fx.combo < 950 ? '×3  COMBO' : '')
      el.classList.toggle(
        'rush',
        s.speedEffects &&
          !s.reducedMotion &&
          fx.intensity > 0 &&
          (speed > 27 ||
            (fx.now - fx.player.at < 560 && fx.player.power === 1)),
      )
      if (now - last >= 66 || e.finished || last < 0) {
        last = now
        const weather = fx.sky.mix < 0.5 ? fx.sky.from : fx.sky.to
        if (el.dataset.weather !== weather) {
          el.dataset.weather = weather
          write('weather-readout', labels[weather])
        }
        audio.weather(fx.sky)
        write('velocity', Math.round(speed * 3.6))
        write(
          'engine-status',
          demo
            ? fx.now - fx.player.at < 1050
              ? fx.player.power < 0
                ? 'MISFIRE'
                : 'BOOST ACTIVE'
              : 'LAB RUN'
            : p.overloadPenalty > 0.01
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
          demo
            ? 'EFFECT PREVIEW'
            : r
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
            place = rank.indexOf(d),
            [placeNode, powerNode, gapNode] = namesByPlace[i],
            placeText = String(place + 1)
          if (
            placeNode.textContent &&
            placeNode.textContent !== placeText &&
            !s.reducedMotion
          )
            row.animate(
              [
                { opacity: 0.58, translate: '6px 0' },
                { opacity: 1, translate: '0px 0' },
              ],
              { duration: 225 },
            )
          if (placeNode.textContent !== placeText) {
            row.style.transform = 'translateY(' + place * 100 + '%)'
            placeNode.textContent = placeText
          }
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
          if (powerNode.textContent !== status) powerNode.textContent = status
          const gap = d.dnf
            ? 'DNF'
            : d.finished
              ? 'FIN'
              : place
                ? '+' + (rank[0].totalDistance - d.totalDistance).toFixed(1)
                : 'LEAD'
          if (gapNode.textContent !== gap) gapNode.textContent = gap
          sample(cfg.trackId, d.totalDistance / e.trackLength, d.lane, vec)
          dots[i].setAttribute('cx', String(26 + vec.x / 1.5))
          dots[i].setAttribute('cy', String(24 + vec.z / 1.5))
        })
        const player = fx.player
        let rival,
          nearest = 12
        for (const other of fx.cars) {
          if (other === player || other.driver.dnf || other.driver.finished)
            continue
          const distance = Math.hypot(
            other.driver.totalDistance - p.totalDistance,
            other.lane - player.lane,
          )
          if (distance < nearest) {
            nearest = distance
            rival = other
          }
        }
        if (e.round > 1 && rival) {
          const d = rival.driver
          audio.nearby(
            d,
            nearest,
            rival.lane - player.lane,
            (speed - d.currentSpeed) *
              Math.sign(d.totalDistance - p.totalDistance),
          )
        } else audio.nearby()
        if (player.kerb > 0.4 && speed > 8) audio.tone('kerb')
        if (Math.abs(player.drift) > 0.047) audio.tone('tyres')
        const preview = demo && fx.now - player.at < 1250
        const heard = fx.focus?.driver ?? p
        audio.drive(
          heard.vehicleId,
          preview ? Math.max(5, 17 + player.power * 23) : heard.currentSpeed,
          demo ? 0 : heard.overloadPenalty,
          e.round > 1 && nearest < 4,
          (final && !!e.round) || (demo && fx.now - fx.final < 5000),
        )
      }
      if (e.finished) {
        q('pause').hidden = true
        el.classList.add('at-flag')
        if (watchingNow) setWatching(false)
        fx.focus = undefined
        fx.camera = e.photo && !s.reducedMotion ? 'TRACKSIDE' : undefined
        if (e.photo) el.classList.add('photo')
        const won = e.winnerIds.includes(p.id)
        audio.stopDrive()
        audio.tone('finish')
        audio.tone('crowd')
        audio.setMusic(won ? 'VICTORY' : 'RESULTS')
        if (!net && !demo) history.unshift(report(e, fps, peak))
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
              : e.winnerIds.length
                ? rank[0].name + ' WINS'
                : 'NO FINISHERS') +
            (e.photo ? '  /  ' + e.gap.toFixed(2) + ' ms' : ''),
        )
        const finish = () => {
          if (finished) return
          finished = true
          clearTimeout(timer)
          cancelAnimationFrame(raf)
          audio.stopDrive()
          if (demo) location.reload()
          else if (net) showResults?.()
          else finishRace(e.raceId, rank, e.time)
        }
        skip.current = finish
        timer = window.setTimeout(() => {
          const shots = reel.shots()
          if (!shots.length || demo) {
            finish()
            return
          }
          const playback = reel.playback()
          setFilm(playback)
          el.classList.add('in-replay')
          const start = performance.now()
          let current = -1,
            heard = -Infinity
          const play = (at: number) => {
            if (finished) return
            const t = Math.max(0, at - start)
            if (t >= reelDuration) {
              finish()
              return
            }
            const pos = (t * shots.length) / reelDuration,
              i = Math.floor(pos),
              shot = shots[i]
            reel.seek(playback, shot, pos - i, i !== current)
            el.dataset.weather =
              playback.sky.mix < 0.5 ? playback.sky.from : playback.sky.to
            if (i !== current) {
              current = i
              if (s.reducedMotion) playback.camera = 'RACE'
              write('shot-name', shot.kind)
              write(
                'shot-angle',
                playback.focus!.driver.name + '   /   ' + playback.camera,
              )
              el.dataset.camera = playback.camera
            }
            if (at - heard > 66) {
              const d = playback.focus!.driver
              audio.drive(
                d.vehicleId,
                d.currentSpeed,
                d.overloadPenalty,
                false,
                false,
                false,
              )
              audio.weather(playback.sky)
              heard = at
            }
            q('reel-progress').style.transform =
              'scaleX(' + t / reelDuration + ')'
            raf = requestAnimationFrame(play)
          }
          play(start)
        }, 1500)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    function key(ev: KeyboardEvent) {
      if (ev.repeat || ev.target instanceof HTMLSelectElement) return
      if (e.finished) {
        if (ev.code === 'Space' || ev.code === 'Escape') {
          ev.preventDefault()
          skip.current()
        }
        return
      }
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
      el.classList.remove('grid-warm')
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      radio.stop()
      skip.current = () => {}
      removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hidden)
      audio.stopDrive()
      audio.pause(false)
      if (lab) {
        delete window.labRace
        delete window.motorsportLab
      }
    }
  }, [e])
  return (
    <main
      ref={root}
      className={
        'screen race-screen' +
        (net ? ' net-race' : '') +
        (names ? ' tags-on' : '') +
        (watching ? ' spectating' : '') +
        (film ? ' in-replay' : '')
      }
    >
      <div className="race-canvas">
        <RaceCanvas fx={film ?? fx} e={film?.e ?? e} s={s} ready={ready} />
      </div>
      <div className="radio-line" hidden />
      <div className="broadcast">
        <header>
          <b>●　REPLAY</b>　 RACE HIGHLIGHTS
        </header>
        <section>
          <small className="shot-angle" />
          <strong className="shot-name" />
          <i className="reel-progress" />
        </section>
        <button onClick={() => skip.current()}>SKIP　›</button>
      </div>
      {watching && (
        <div className="spectator">
          <b>{e.player.dnf ? 'DNF' : 'FINISH'}　/　SPECTATOR</b>
          <select
            aria-label="Follow driver"
            value={subject}
            onChange={(ev) => {
              const id = ev.target.value
              follow(id)
              fx.focus = fx.cars.find((c) => c.driver.id === id)
              fx.cut++
            }}
          >
            {targets.map((id) => (
              <option key={id} value={id}>
                {e.entrants.find((x) => x.id === id)?.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Spectator camera"
            value={camera}
            onChange={(ev) => {
              const a = ev.target.value as CameraMode
              choose(a)
              fx.camera = a
              fx.cut++
            }}
          >
            {CAMERAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </div>
      )}
      <div className="wind-lines" />
      <div className="flash" />
      {demo && <Studio fx={fx} />}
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
        <span className="weather-readout" />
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
          {net && !watching && (
            <button
              className="button"
              onClick={() => {
                void net.link.act({
                  kind: 'retire',
                  raceId: net.initial.raceId,
                })
                pause()
              }}
            >
              RETIRE & SPECTATE
            </button>
          )}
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
