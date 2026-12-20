import { WEATHER, labels, type Weather } from '../../shared/weather'
import {
  useEffect,
  useState,
  useSyncExternalStore,
  useMemo,
  useRef,
} from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as T from 'three'
import { Connection, invite, saved } from './connection'
import { OnlineView } from './OnlineView'
import { useGameStore } from '../store/useGameStore'
import { Race } from '../components/Race'
import { ShowcaseCanvas } from '../components/scene/RaceWorld'
import { VehicleModel } from '../components/scene/VehicleModel'
import { buildRoadGeometry, trackPose } from '../game/racing/tracks'
import { TRACKS, VEHICLES } from '../config/gameConfig'
import {
  ONLINE_MS,
  type Room,
  type Options,
  type Act,
} from '../../shared/protocol'
import type { TrackId, VehicleId } from '../types/game'
import './friends.css'
import { Honours } from '../components/Honours'
import { Classification } from './GrandPrix'
import './grandprix.css'

const roomQuery = () =>
  new URLSearchParams(location.search).get('room')?.toUpperCase() ?? ''
const cars = Object.keys(VEHICLES) as VehicleId[]
function Course({ id }: { id: TrackId }) {
  const geo = useMemo(() => buildRoadGeometry(id), [id])
  useEffect(() => () => geo.dispose(), [geo])
  const ref = useRef<T.Group>(null)
  useFrame(({ clock }) => {
    const p = trackPose(id, (clock.elapsedTime / 17) % 1)
    ref.current!.position.copy(p.point)
    ref.current!.rotation.y = p.angle
  })
  return (
    <>
      <mesh geometry={geo}>
        <meshBasicMaterial color={TRACKS[id].accent} side={T.DoubleSide} />
      </mesh>
      <mesh geometry={geo} position={[0, -1.4, 0]}>
        <meshBasicMaterial color="#426481" side={T.DoubleSide} />
      </mesh>
      {Array.from({ length: 34 }, (_, i) => {
        const p = trackPose(id, i / 34)
        return (
          <mesh key={i} position={p.point} rotation={[0, p.angle, 0]}>
            <boxGeometry args={[0.27, 0.22, 2]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        )
      })}
      <group ref={ref}>
        <mesh position={[0, 1, 0]}>
          <sphereGeometry args={[2.25, 12, 8]} />
          <meshBasicMaterial color="white" />
        </mesh>
      </group>
    </>
  )
}
function Preview({
  id,
  car,
  style,
}: {
  id: TrackId
  car: VehicleId
  style?: import('../../shared/cosmetics').Cosmetics
}) {
  return (
    <div className="pit-preview">
      <Canvas
        orthographic
        camera={{ position: [25, 75, 55], zoom: 1.8, near: 0.1, far: 220 }}
        dpr={[1, 1.3]}
      >
        <Course id={id} />
      </Canvas>
      <Canvas camera={{ position: [4, 2.2, 5], fov: 36 }} dpr={[1, 1.3]}>
        <hemisphereLight args={['#fff', '#b9d4e5', 2]} />
        <directionalLight position={[2, 5, 4]} intensity={2.8} />
        <group position={[0, -0.55, 0]}>
          <VehicleModel cosmetics={style} id={car} scale={1.55} />
        </group>
      </Canvas>
    </div>
  )
}
function Hub({ l, back }: { l: Connection; back: () => void }) {
  const [name, setName] = useState(localStorage.getItem('chrono-pilot') ?? '')
  const [code, setCode] = useState(roomQuery)
  const [busy, setBusy] = useState(false)
  const ticket = saved()
  const disabled = busy || !l.connected
  async function enter(a: Act) {
    if (busy) return
    setBusy(true)
    const p = useGameStore.getState().profile
    const r = await l.act(
      a.kind === 'create' || a.kind === 'join'
        ? {
            ...a,
            vehicleId: p.selectedVehicle,
            cosmetics: p.cosmetics[p.selectedVehicle],
          }
        : a,
    )
    if (r.ticket && a.kind !== 'resume')
      localStorage.setItem('chrono-pilot', name.trim())
    setBusy(false)
  }
  return (
    <main className="friends hub">
      <div className="hub-car">
        <ShowcaseCanvas vehicleId="storm" />
      </div>
      <section className="hub-panel">
        <button className="bare" onClick={back}>
          ‹ BACK
        </button>
        <div className="pit-label">CHRONO RACERS　/　01　ONLINE</div>
        <h1>
          FRIENDS
          <br />
          <em>ON TRACK</em>
        </h1>
        <div
          className={'server-line ' + (l.connected ? 'ok' : '')}
          role="status"
        >
          {l.status ||
            (l.connected ? 'Sunucu hazır · Özel oda' : 'Bağlantı yok')}
        </div>
        <label>
          PİLOT ADI
          <input
            placeholder="2–20 karakter"
            maxLength={20}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !disabled)
                void enter(
                  code
                    ? { kind: 'join', code, name }
                    : { kind: 'create', name },
                )
            }}
          />
        </label>
        <button
          className="button primary create"
          disabled={disabled}
          onClick={() => enter({ kind: 'create', name })}
        >
          CREATE ROOM <b>＋</b>
        </button>
        <div className="join-line">
          <input
            aria-label="Oda kodu"
            maxLength={6}
            value={code}
            placeholder="KOD"
            onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !disabled)
                void enter({ kind: 'join', name, code })
            }}
          />
          <button
            className="button"
            disabled={disabled}
            onClick={() => enter({ kind: 'join', name, code })}
          >
            JOIN ROOM
          </button>
        </div>
        {ticket && (
          <button
            className="bare"
            disabled={disabled}
            onClick={() => enter({ kind: 'resume', ...ticket })}
          >
            RECONNECT · {ticket.code}
          </button>
        )}
        {l.error && (
          <div role="alert" className="pit-error">
            {l.error}
          </div>
        )}
        {!l.connected && (
          <div className="retry-row">
            <button className="bare" onClick={() => l.open()}>
              Tekrar dene
            </button>
            <button
              className="bare"
              onClick={() => {
                back()
                useGameStore.getState().setView('setup')
              }}
            >
              Botlarla yarış ›
            </button>
          </div>
        )}
        <p>
          Özel odalar sunucu yeniden başladığında silinir. Bağlantı kesilirse 30
          saniye içinde geri dönebilirsin.
        </p>
      </section>
    </main>
  )
}
function Lobby({
  r,
  l,
  id,
  leave,
}: {
  r: Room
  l: Connection
  id: string
  leave: () => void
}) {
  const [edit, setEdit] = useState(0)
  const gp = r.series,
    locked = !!gp?.locked,
    leg = locked ? gp.index : gp?.schedule[edit] ? edit : 0
  const o = gp?.schedule[leg] ?? r.options,
    me = r.members.find((x) => x.id === id)!,
    host = r.host === id
  const [copied, setCopied] = useState(''),
    [manual, setManual] = useState('')
  const act = (a: Act) => void l.act(a)
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
      setTimeout(() => setCopied(''), 1800)
    } catch {
      setManual(value)
    }
  }
  const patch = (p: Partial<Options>) =>
    act({ kind: 'settings', patch: p, leg })
  const choice = (
    label: string,
    k: keyof Options,
    values: (string | number)[],
  ) => {
    return (
      <label>
        {label}
        <select
          aria-label={label}
          disabled={!host || locked}
          value={String(o[k])}
          onChange={(ev) =>
            patch({
              [k]:
                typeof o[k] === 'number'
                  ? Number(ev.target.value)
                  : ev.target.value,
            })
          }
        >
          {values.map((v) => (
            <option key={v} value={v}>
              {k === 'trackId'
                ? TRACKS[v as TrackId].name
                : k === 'weather'
                  ? labels[v as Weather]
                  : v}
            </option>
          ))}
        </select>
      </label>
    )
  }
  const range = (a: number, b: number) =>
    Array.from({ length: b - a + 1 }, (_, i) => i + a)
  const canStart =
    (locked ||
      (r.grid.length >= 2 &&
        !gp?.schedule.some((x) => x.bots + r.members.length < 2))) &&
    r.members.every((m) => m.connected && m.ready)
  const cycle = (direction: number) => {
    const vehicleId =
      cars[(cars.indexOf(me.vehicleId) + direction + cars.length) % cars.length]
    act({
      kind: 'car',
      vehicleId,
      cosmetics: useGameStore.getState().profile.cosmetics[vehicleId],
    })
  }
  return (
    <main className="friends pit">
      <div className="pit-page gp-page">
        <header className="pit-top">
          <div>
            <div className="pit-label">CHRONO RACERS　/　PRIVATE</div>
            <h1>
              RACE <em>LOBBY</em>
            </h1>
          </div>
          <div className="invite">
            <button
              aria-label="Oda kodunu kopyala"
              onClick={() => copy(r.code)}
            >
              <small>{copied === r.code ? 'KOPYALANDI' : 'ODA KODU'}</small>
              <b>{r.code}</b>
            </button>
            <button onClick={() => copy(invite(r.code))}>
              {copied === invite(r.code) ? '✓ KOPYALANDI' : '↗ DAVETİ KOPYALA'}
            </button>
          </div>
          <button className="bare" onClick={leave}>
            LEAVE ROOM ×
          </button>
        </header>
        {manual && (
          <input readOnly value={manual} onFocus={(e) => e.target.select()} />
        )}
        <div className="calendar">
          <select
            aria-label="Format"
            disabled={!host || locked}
            value={gp?.schedule.length ?? 1}
            onChange={(ev) => {
              setEdit(0)
              act({
                kind: 'format',
                count: Number(ev.target.value) as 1 | 3 | 5 | 10,
              })
            }}
          >
            <option value="1">Single Race</option>
            {[3, 5, 10].map((n) => (
              <option key={n} value={n}>
                {n} Race Championship
              </option>
            ))}
          </select>
          {gp && (
            <nav aria-label="Calendar">
              {gp.schedule.map((x, i) => (
                <button
                  title={TRACKS[x.trackId].name}
                  disabled={locked}
                  aria-pressed={i === leg}
                  key={i}
                  onClick={() => setEdit(i)}
                >
                  {String(i + 1).padStart(2, '0')}
                </button>
              ))}
            </nav>
          )}
          {host && !locked && (
            <button
              className="shuffle"
              onClick={() => {
                setEdit(0)
                act({
                  kind: 'format',
                  count: (gp?.schedule.length ?? 3) as 3 | 5 | 10,
                  random: true,
                })
              }}
            >
              ⤨　RANDOM CHAMPIONSHIP
            </button>
          )}
        </div>
        <div className="pit-main">
          <section className="pit-settings">
            <header>
              <b>
                {gp && <em>R{leg + 1}　</em>}
                {TRACKS[o.trackId].name}
              </b>
              <small>{TRACKS[o.trackId].length} M</small>
            </header>
            <Preview id={o.trackId} car={me.vehicleId} style={me.cosmetics} />
            <div className="car-choice">
              <button
                disabled={locked}
                aria-label="Önceki araç"
                onClick={() => cycle(-1)}
              >
                ‹
              </button>
              <b>{VEHICLES[me.vehicleId].name}</b>
              <button
                disabled={locked}
                aria-label="Sonraki araç"
                onClick={() => cycle(1)}
              >
                ›
              </button>
            </div>
            <div className="pit-options">
              {choice('Pist', 'trackId', Object.keys(TRACKS))}
              {choice('Hava', 'weather', [...WEATHER])}
              {choice('Tur', 'laps', range(1, 5))}
              {choice('Sayaç', 'speed', Object.keys(ONLINE_MS))}
              {choice('Kapasite', 'max', range(Math.max(2, r.grid.length), 10))}
              {choice('Bot zorluğu', 'difficulty', [
                'EASY',
                'NORMAL',
                'HARD',
                'EXPERT',
              ])}
              {choice('Bot sayısı', 'bots', range(0, o.max - r.members.length))}
            </div>
            <label className="turbo-line">
              <input
                type="checkbox"
                disabled={!host || locked}
                checked={o.turboRounds}
                onChange={(e) => patch({ turboRounds: e.target.checked })}
              />{' '}
              TURBO ROUND <span>EQUAL PERFORMANCE</span>
            </label>
            {host &&
              r.members.some((m) => m.ping > 120) &&
              o.speed !== 'FRIENDLY' && (
                <p>Yüksek ping algılandı. FRIENDLY sayacını deneyin.</p>
              )}
          </section>
          <section className="grid-list">
            <header>
              <b>STARTING GRID</b>
              <small>
                {r.members.length} PİLOT　 {o.bots} BOT　 {r.grid.length}/
                {o.max}
              </small>
            </header>
            {r.grid.map((g, i) => {
              const m = r.members.find((x) => x.id === g.id)
              return (
                <div
                  key={g.id}
                  className={'pilot ' + (g.id === id ? 'self' : '')}
                >
                  <small>{String(i + 1).padStart(2, '0')}</small>
                  <i style={{ background: g.color }} />
                  <div>
                    <b>
                      {r.host === g.id ? '♛ ' : ''}
                      {g.name}
                      {id === g.id ? ' · SEN' : ''}
                    </b>
                    <small>
                      {VEHICLES[g.vehicleId].name} {m ? '' : '· BOT'}
                    </small>
                  </div>
                  <small>
                    {!m
                      ? 'BOT'
                      : m.connected
                        ? m.ping < 0
                          ? 'SYNC'
                          : '● ' + m.ping + ' ms'
                        : 'KOPTU'}
                  </small>
                  <strong className={!m || m.ready ? 'is-ready' : ''}>
                    {!m || m.ready ? 'READY' : 'NOT READY'}
                  </strong>
                  {host && !locked && m && m.id !== id && (
                    <button
                      aria-label={m.name + ' çıkar'}
                      onClick={() => act({ kind: 'kick', id: g.id })}
                    >
                      ×
                    </button>
                  )}
                </div>
              )
            })}
            <p>
              {(!canStart && r.notice) ||
                (gp
                  ? locked
                    ? 'Takvim kilitli. Tekrar hazır olun.'
                    : 'Her yarış için yukarıdan bir etap seçin. Her etapta en az iki araç gerekli.'
                  : r.grid.length < 2
                    ? 'Arkadaşını davet et veya bir bot ekle.'
                    : 'Oda dolduğunda yeni pilot bir botun yerini alır.')}
            </p>
            {gp && (
              <div className="gp-route">
                {gp.schedule.map((stage, i) => (
                  <button
                    key={i}
                    disabled={locked}
                    onClick={() => setEdit(i)}
                    aria-pressed={i === leg}
                  >
                    <span>R{i + 1}</span>
                    <b>{TRACKS[stage.trackId].name}</b>
                    <small>{labels[stage.weather]}</small>
                    <small>
                      {stage.laps}L · {stage.bots} BOT
                    </small>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
        <footer className="pit-actions">
          <span>
            {l.error ||
              (canStart
                ? 'Tüm pilotlar hazır.'
                : host
                  ? 'Başlatmak için herkes hazır olmalı.'
                  : 'Oda sahibi yarışı başlatacak.')}
          </span>
          <button
            className={'button ready-btn ' + (me.ready ? 'armed' : '')}
            onClick={() => act({ kind: 'ready', ready: !me.ready })}
          >
            {me.ready ? '✓ HAZIRIM · İPTAL' : 'READY'}
          </button>
          {host && (
            <button
              className="button primary"
              disabled={!canStart}
              onClick={() => act({ kind: 'start' })}
            >
              START RACE ›
            </button>
          )}
        </footer>
      </div>
    </main>
  )
}
const time = (n: number) =>
  Math.floor(n / 60000) + ':' + ((n % 60000) / 1000).toFixed(3).padStart(6, '0')
function Podium({
  l,
  r,
  leave,
}: {
  l: Connection
  r: Room
  leave: () => void
}) {
  if (r.series) return <Classification r={r} l={l} leave={leave} />
  const result = r.result!,
    slot = (id: string) => r.grid.find((x) => x.id === id)!
  return (
    <main className="friends pit">
      <section className="pit-page standings">
        <div className="pit-label">
          {TRACKS[r.options.trackId].name}　/　{r.code}
        </div>
        <h1>
          {result.winners.length > 1
            ? 'DEAD HEAT'
            : result.photo
              ? 'PHOTO FINISH'
              : 'RACE RESULTS'}
        </h1>
        <div className="net-podium">
          {[1, 0, 2].map((i) => {
            const row = result.rows[i]
            if (!row || row.dnf) return null
            const car = slot(row.id)
            return (
              <div className={'place-' + i} key={row.id}>
                <i style={{ background: car.color }} />
                <b>
                  {result.winners.includes(row.id) ? '♛ ' : ''}
                  {car.name}
                </b>
                <strong>{result.winners.includes(row.id) ? 1 : i + 1}</strong>
              </div>
            )
          })}
        </div>
        <div className="results-scroll">
          <table>
            <thead>
              <tr>
                {[
                  '#',
                  'PİLOT',
                  'ARAÇ',
                  'SÜRE',
                  'FARK',
                  'EN İYİ',
                  'PERFECT',
                  'OL',
                  'SOLLAMA',
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, i) => (
                <tr key={row.id}>
                  <td>{result.winners.includes(row.id) ? 1 : i + 1}</td>
                  <td>{slot(row.id).name}</td>
                  <td>{VEHICLES[slot(row.id).vehicleId].name}</td>
                  <td>{row.time == null ? 'DNF' : time(row.time)}</td>
                  <td>
                    {row.gap == null ? '—' : '+' + (row.gap / 1000).toFixed(3)}
                  </td>
                  <td>{row.best}</td>
                  <td>{row.perfect}</td>
                  <td>{row.overload}</td>
                  <td>{row.passes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Honours items={result.awards} grid={r.grid} />
        <footer className="pit-actions">
          <button
            className="button primary"
            onClick={() => l.act({ kind: 'rematch' })}
          >
            REMATCH
          </button>
          <button className="button" onClick={() => l.act({ kind: 'lobby' })}>
            BACK TO LOBBY
          </button>
          <button className="bare" onClick={leave}>
            LEAVE ROOM
          </button>
        </footer>
      </section>
    </main>
  )
}
function Track({
  r,
  l,
  id,
  leave,
}: {
  r: Room
  l: Connection
  id: string
  leave: () => void
}) {
  const [view] = useState(() => new OnlineView(l, r, id))
  const [done, setDone] = useState(!!r.result)
  const [mounted, setMounted] = useState(false)
  const hasResult = !!r.result
  useEffect(() => {
    if (hasResult) {
      // A backgrounded tab may not receive animation frames.
      const timer = setTimeout(() => setDone(true), 16000)
      return () => clearTimeout(timer)
    }
  }, [hasResult])
  const loading = ['LOADING', 'SYNCING'].includes(r.phase)
  const me = r.members.find((m) => m.id === id)
  useEffect(() => {
    if (loading && !me?.loaded && mounted && l.online)
      void l.act({ kind: 'loaded', raceId: r.raceId })
  }, [mounted, me?.loaded, loading, r.raceId, l.online])
  if (done && r.result) return <Podium l={l} r={r} leave={leave} />
  return (
    <>
      <Race
        net={view}
        leave={leave}
        ready={() => setMounted(true)}
        showResults={() => setDone(true)}
      />
      {loading && (
        <div className="pit-loading">
          <h1>{r.phase === 'SYNCING' ? 'SYNCING' : 'LOADING'}</h1>
          <p>
            {TRACKS[r.options.trackId].name} ·{' '}
            {r.members.filter((x) => x.loaded).length}/{r.members.length} PİLOT
          </p>
          <button className="bare" onClick={leave}>
            LEAVE ROOM
          </button>
        </div>
      )}
    </>
  )
}
export default function Multiplayer() {
  const [l] = useState(() => new Connection())
  useSyncExternalStore(l.subscribe, l.value)
  useEffect(() => {
    l.open()
    return () => l.close()
  }, [l])
  const back = () => {
    window.history.replaceState(
      {},
      '',
      location.pathname +
        (new URLSearchParams(location.search).has('lab') ? '?lab' : ''),
    )
    useGameStore.getState().setView('menu')
  }
  const leave = async () => {
    if (l.online) await l.act({ kind: 'leave' })
    l.forget('')
    back()
  }
  const r = l.room,
    id = l.ticket?.id
  if (!r || !id || !r.members.some((m) => m.id === id))
    return <Hub l={l} back={back} />
  return (
    <>
      {r.raceId ? (
        <Track key={r.raceId} r={r} l={l} id={id} leave={leave} />
      ) : (
        <Lobby r={r} l={l} id={id} leave={leave} />
      )}
      {!l.connected && (
        <div className="reconnecting">
          {l.status || 'Saat eşitleniyor…'}{' '}
          <button className="bare" onClick={leave}>
            Çık
          </button>
        </div>
      )}
    </>
  )
}
