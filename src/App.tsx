import { labels, WEATHER, type Weather } from '../shared/weather'
import { studio } from './game/juice/Director'
import { useState, useEffect, lazy, Suspense } from 'react'
import {
  lab,
  PROTECTION,
  ENGINE_MULTIPLIER,
  CONTROL_WINDOW_BONUS,
  TURBO_BONUS,
  tuning,
} from './config/gameConfig'
import { Lab } from './components/Lab'
import { Race } from './components/Race'
import { history } from './game/core/telemetry'
import {
  TRACKS,
  UPGRADE_COST,
  VEHICLES,
  CAREER_EVENTS,
} from './config/gameConfig'
import { audio } from './game/audio/AudioEngine'
import { RaceEngine } from './game/core/RaceEngine'
import { trackPolyline, trackPose } from './game/racing/tracks'
import { useGameStore, vehicleOwned } from './store/useGameStore'
import type { AppView } from './store/useGameStore'
import type {
  CounterSpeed,
  Difficulty,
  RaceSettings,
  RaceSnapshot,
  TrackId,
  UpgradeKey,
  VehicleId,
} from './types/game'
import { ShowcaseCanvas } from './components/scene/RaceWorld'

const Multiplayer = lazy(() => import('./multiplayer/Multiplayer'))
const vehicleIds = Object.keys(VEHICLES) as VehicleId[]
const trackIds = Object.keys(TRACKS) as TrackId[]
const upgradeMeta: Record<UpgradeKey, { name: string; desc: string }> = {
  engine: { name: 'ENGINE', desc: 'Boost mesafesini artırır' },
  turbo: { name: 'TURBO', desc: '95–100 aralığında ek mesafe' },
  control: {
    name: 'CONTROL UNIT',
    desc: '91–100 sayım penceresini genişletir',
  },
  transmission: { name: 'TRANSMISSION', desc: 'Overload hız kaybını azaltır' },
}

function Button({
  children,
  onClick,
  className = '',
  disabled = false,
  type = 'button',
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  disabled?: boolean
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      className={`button ${className}`}
      disabled={disabled}
      onPointerEnter={() => audio.tone('hover')}
      onClick={() => {
        audio.tone('click')
        onClick?.()
      }}
    >
      {children}
    </button>
  )
}

function Shell({
  title,
  children,
  back = 'menu',
  wide = false,
}: {
  title: string
  children: React.ReactNode
  back?: AppView
  wide?: boolean
}) {
  const setView = useGameStore((s) => s.setView),
    coins = useGameStore((s) => s.profile.coins)
  return (
    <main className="screen shell">
      <div className="topbar">
        <Button className="ghost small" onClick={() => setView(back)}>
          ← BACK
        </Button>
        <div className="wordmark smallmark">
          <i />
          CHRONO <b>RACERS</b>
        </div>
        <div className="coin">◆ {coins.toLocaleString()}</div>
      </div>
      <section className={`panel-page ${wide ? 'wide' : ''}`}>
        <p className="eyebrow">CHRONO MOTORSPORT</p>
        <h1>{title}</h1>
        {children}
      </section>
    </main>
  )
}

function Menu() {
  const setView = useGameStore((s) => s.setView),
    stats = useGameStore((s) => s.profile.stats)
  return (
    <main className="screen menu-screen">
      <div className="menu-bg">
        <ShowcaseCanvas vehicleId="apex" />
      </div>
      <div className="menu-vignette" />
      <section className="menu-copy">
        <div className="logo">
          <span className="logo-clock">100</span>
          <div>
            <p>CHRONO</p>
            <h1>RACERS</h1>
          </div>
        </div>
        <p className="tagline">SAME TRACK. SAME CLOCK. ONE WINNER.</p>
        <div className="menu-actions">
          <Button className="primary mega" onClick={() => setView('setup')}>
            QUICK RACE <span>›</span>
          </Button>
          <Button className="friends-entry" onClick={() => setView('online')}>
            MULTIPLAYER <span>◉ ONLINE</span>
          </Button>
          <div className="menu-grid">
            <Button onClick={() => setView('career')}>CAREER</Button>
            <Button onClick={() => setView('garage')}>GARAGE</Button>
            <Button onClick={() => setView('practice')}>PRACTICE</Button>
            <Button onClick={() => setView('statistics')}>STATISTICS</Button>
          </div>
          <div className="menu-links">
            <Button className="link" onClick={() => setView('howto')}>
              HOW TO PLAY
            </Button>
            <Button className="link" onClick={() => setView('settings')}>
              SETTINGS
            </Button>
          </div>
        </div>
        <p className="career-line">
          {stats.races} races · {stats.wins} wins · {stats.perfects} perfect
          stops
        </p>
      </section>
      <div className="menu-badge">
        <b>V1.4.0</b>
        <span>WORLD EXPANSION</span>
      </div>
    </main>
  )
}

function Setup({ practice = false }: { practice?: boolean }) {
  const settings = useGameStore((s) => s.raceSettings),
    update = useGameStore((s) => s.updateRace),
    setView = useGameStore((s) => s.setView),
    selected = useGameStore((s) => s.profile.selectedVehicle)
  const start = () => {
    update({
      mode: practice ? 'PRACTICE' : 'QUICK',
      vehicleId: selected,
      botCount: practice ? 1 : settings.botCount,
      laps: practice ? 1 : settings.laps,
      seed: Date.now(),
    })
    setView('race')
  }
  return (
    <Shell title={practice ? 'PRACTICE LAB' : 'QUICK RACE'}>
      <p className="lede">
        {practice
          ? 'Düşük baskılı tek turluk alanda sayacın ritmini öğren.'
          : 'Pisti, rakipleri ve sayım hızını seç; direksiyon yok, sadece zamanlama var.'}
      </p>
      <div className="setup-layout">
        <div>
          <div className="world-select">
            <h2>TRACK</h2>
            <label>
              WEATHER{' '}
              <select
                aria-label="Weather"
                value={settings.weather ?? 'local'}
                onChange={(event) =>
                  update({ weather: event.target.value as Weather })
                }
              >
                {WEATHER.map((w) => (
                  <option value={w} key={w}>
                    {labels[w]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="track-cards world-grid">
            {trackIds.map((id) => (
              <button
                key={id}
                className={`track-card ${settings.trackId === id ? 'selected' : ''}`}
                style={{ '--accent': TRACKS[id].accent } as React.CSSProperties}
                aria-pressed={settings.trackId === id}
                onClick={() => update({ trackId: id })}
              >
                <span className="track-art">
                  <svg viewBox="0 0 54 50">
                    <polyline
                      points={trackPolyline(id)}
                      fill="none"
                      stroke="#fff"
                      strokeWidth="3"
                    />
                  </svg>
                </span>
                <b>{TRACKS[id].name}</b>
                <small>
                  {TRACKS[id].length} M · {TRACKS[id].subtitle}
                </small>
              </button>
            ))}
          </div>
        </div>
        <div className="setup-options">
          <SelectRow
            label="DIFFICULTY"
            value={settings.difficulty}
            values={['EASY', 'NORMAL', 'HARD', 'EXPERT']}
            onChange={(v) => update({ difficulty: v as Difficulty })}
          />
          <SelectRow
            label="COUNTER SPEED"
            value={settings.counterSpeed}
            values={['BEGINNER', 'NORMAL', 'EXPERT', 'EXTREME']}
            onChange={(v) => update({ counterSpeed: v as CounterSpeed })}
          />
          {!practice && (
            <>
              <Stepper
                label="TOTAL CARS"
                value={settings.botCount + 1}
                min={2}
                max={10}
                onChange={(v) => update({ botCount: v - 1 })}
              />
              <Stepper
                label="LAPS"
                value={settings.laps}
                min={1}
                max={5}
                onChange={(v) => update({ laps: v })}
              />
              <label className="toggle">
                <span>
                  <b>EQUAL PERFORMANCE</b>
                  <small>Upgrades and vehicle bonuses disabled</small>
                </span>
                <input
                  type="checkbox"
                  checked={settings.equalPerformance}
                  onChange={(e) =>
                    update({ equalPerformance: e.target.checked })
                  }
                />
                <i />
              </label>
            </>
          )}
          <ToggleRow
            label="RHYTHM VARIATION"
            value={!!settings.variation}
            onChange={(v) => update({ variation: v })}
          />
          <ToggleRow
            label="TURBO EVERY 5TH ROUND"
            value={!!settings.turboRounds}
            onChange={(v) => update({ turboRounds: v })}
          />
        </div>
      </div>
      <Button className="primary start" onClick={start}>
        {practice ? 'START PRACTICE' : 'START RACE'} <span>›</span>
      </Button>
    </Shell>
  )
}

function SelectRow({
  label,
  value,
  values,
  onChange,
}: {
  label: string
  value: string
  values: string[]
  onChange: (v: string) => void
}) {
  return (
    <div className="option-row">
      <span>{label}</span>
      <div className="segmented">
        {values.map((v) => (
          <button
            key={v}
            className={value === v ? 'active' : ''}
            onClick={() => onChange(v)}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  )
}
function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}) {
  return (
    <div className="option-row">
      <span>{label}</span>
      <div className="stepper">
        <button disabled={value <= min} onClick={() => onChange(value - 1)}>
          −
        </button>
        <b>{value}</b>
        <button disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </button>
      </div>
    </div>
  )
}

function Garage() {
  const profile = useGameStore((s) => s.profile),
    buy = useGameStore((s) => s.buyVehicle),
    select = useGameStore((s) => s.selectVehicle),
    buyUpgrade = useGameStore((s) => s.buyUpgrade),
    [preview, setPreview] = useState<VehicleId>(profile.selectedVehicle),
    car = VEHICLES[preview],
    owned = vehicleOwned(profile, preview),
    levels = profile.upgrades[preview]
  return (
    <Shell title="GARAGE" wide>
      <div className="garage-layout">
        <div className="garage-stage">
          <ShowcaseCanvas vehicleId={preview} garage />
          <div className="stage-copy">
            <p>{car.className}</p>
            <h2>{car.name}</h2>
            <span>DRAG TO ROTATE / SCROLL TO ZOOM</span>
          </div>
        </div>
        <aside className="garage-panel">
          <div className="garage-tabs">
            {vehicleIds.map((id) => (
              <button
                key={id}
                className={preview === id ? 'active' : ''}
                onClick={() => setPreview(id)}
                style={{ '--car': VEHICLES[id].primary } as React.CSSProperties}
              >
                <i />
                {VEHICLES[id].name}
                <small>
                  {profile.ownedVehicles.includes(id)
                    ? 'OWNED'
                    : `◆ ${VEHICLES[id].price.toLocaleString()}`}
                </small>
              </button>
            ))}
          </div>
          <div className="car-stats">
            <Stat label="POWER" value={car.power * 80} />
            <Stat label="TURBO" value={35 + car.turbo * 8} />
            <Stat label="CONTROL" value={55 + car.control * 300} />
            <Stat label="RECOVERY" value={40 + car.reliability * 10} />
          </div>
          {owned ? (
            <>
              <Button
                className={`primary full ${profile.selectedVehicle === preview ? 'selected-car' : ''}`}
                disabled={profile.selectedVehicle === preview}
                onClick={() => {
                  select(preview)
                  audio.tone('select')
                }}
              >
                {profile.selectedVehicle === preview
                  ? 'SELECTED'
                  : 'SELECT VEHICLE'}
              </Button>
              <div className="upgrade-list">
                {(Object.keys(upgradeMeta) as UpgradeKey[]).map((key) => {
                  const level = levels[key],
                    cost = UPGRADE_COST[Math.min(5, level + 1)]
                  return (
                    <div className="upgrade" key={key}>
                      <div>
                        <b>{upgradeMeta[key].name}</b>
                        <small>
                          {upgradeMeta[key].desc} ·{' '}
                          {key === 'turbo'
                            ? '+' +
                              (
                                (TURBO_BONUS[level] + car.turbo) *
                                tuning.metres
                              ).toFixed(2) +
                              ' m'
                            : key === 'control'
                              ? '+' +
                                Math.round(
                                  100 *
                                    (CONTROL_WINDOW_BONUS[level] + car.control),
                                ) +
                                '%'
                              : key === 'engine'
                                ? '×' +
                                  (
                                    car.power * ENGINE_MULTIPLIER[level]
                                  ).toFixed(3)
                                : '-' +
                                  Math.round(
                                    100 *
                                      (PROTECTION[level] +
                                        car.reliability * 0.015),
                                  ) +
                                  '%'}
                        </small>
                        <span>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <i key={n} className={n <= level ? 'filled' : ''} />
                          ))}
                        </span>
                      </div>
                      <Button
                        className="small"
                        disabled={level === 5 || profile.coins < cost}
                        onClick={() => {
                          if (buyUpgrade(preview, key)) audio.tone('upgrade')
                        }}
                      >
                        {level === 5 ? 'MAX' : `◆ ${cost}`}
                      </Button>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <Button
              className="primary full"
              disabled={profile.coins < car.price}
              onClick={() => {
                if (buy(preview)) audio.tone('buy')
              }}
            >
              BUY · ◆ {car.price.toLocaleString()}
            </Button>
          )}
        </aside>
      </div>
    </Shell>
  )
}
function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="statbar">
      <span>{label}</span>
      <i>
        <b style={{ width: `${Math.min(100, value)}%` }} />
      </i>
    </div>
  )
}

function Career() {
  const profile = useGameStore((s) => s.profile),
    start = useGameStore((s) => s.startCareerEvent)
  return (
    <Shell title="CAREER TOUR">
      <p className="lede">
        Three leagues. Six events. Podium to complete. Win to unlock the next
        league.
      </p>
      <div className="league-list">
        {['ROOKIE LEAGUE', 'PRO LEAGUE', 'ELITE LEAGUE'].map((name, league) => (
          <section
            className={`league ${league > profile.career.unlockedLeague ? 'locked' : ''}`}
            key={name}
          >
            <header>
              <span>0{league + 1}</span>
              <div>
                <h2>{name}</h2>
                <p>
                  {league === 0
                    ? 'Learn the rhythm'
                    : league === 1
                      ? 'Master the pressure'
                      : 'Own the perfect moment'}
                </p>
              </div>
              <b>
                {league > profile.career.unlockedLeague ? 'LOCKED' : 'OPEN'}
              </b>
            </header>
            <div className="event-list">
              {CAREER_EVENTS.filter((e) => e.league === league).map((e) => (
                <button
                  key={e.id}
                  disabled={league > profile.career.unlockedLeague}
                  onClick={() => start(e.id)}
                >
                  <i style={{ background: TRACKS[e.trackId].accent }} />
                  <div>
                    <b>{e.name}</b>
                    <small>
                      {TRACKS[e.trackId].name} · {e.laps} LAPS · {e.difficulty}
                    </small>
                  </div>
                  <span>
                    {profile.career.completedEvents.includes(e.id)
                      ? '✓ COMPLETED'
                      : 'RACE'}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Shell>
  )
}

function Settings() {
  const settings = useGameStore((s) => s.profile.settings),
    update = useGameStore((s) => s.updateSettings),
    reset = useGameStore((s) => s.resetProgress)
  return (
    <Shell title="SETTINGS">
      <div className="settings-grid">
        <section>
          <h2>GAMEPLAY</h2>
          <SelectRow
            label="LANGUAGE"
            value={settings.language.toUpperCase()}
            values={['TR', 'EN']}
            onChange={(v) =>
              update({ language: v.toLowerCase() as 'tr' | 'en' })
            }
          />
          <SelectRow
            label="CAMERA"
            value={settings.cameraMode}
            values={['RACE', 'OVERVIEW']}
            onChange={(v) => update({ cameraMode: v as 'RACE' | 'OVERVIEW' })}
          />
          <ToggleRow
            label="CAMERA SHAKE"
            value={settings.cameraShake}
            onChange={(v) => update({ cameraShake: v })}
          />
          <ToggleRow
            label="SCREEN FLASH"
            value={settings.screenFlash}
            onChange={(v) => update({ screenFlash: v })}
          />
          <label className="slider">
            <span>
              EFFECT INTENSITY <b>{Math.round(settings.intensity * 100)}%</b>
            </span>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.1}
              value={settings.intensity}
              onChange={(ev) => update({ intensity: +ev.target.value })}
            />
          </label>
          <ToggleRow
            label="DYNAMIC FOV"
            value={settings.fovEffects}
            onChange={(v) => update({ fovEffects: v })}
          />
          <ToggleRow
            label="SPEED EFFECTS"
            value={settings.speedEffects}
            onChange={(v) => update({ speedEffects: v })}
          />
          <ToggleRow
            label="REDUCED MOTION"
            value={settings.reducedMotion}
            onChange={(v) => update({ reducedMotion: v })}
          />
          <ToggleRow
            label="VIBRATION"
            value={settings.vibration}
            onChange={(v) => update({ vibration: v })}
          />
        </section>
        <section>
          <h2>VIDEO</h2>
          <SelectRow
            label="QUALITY"
            value={settings.quality}
            values={['LOW', 'MEDIUM', 'HIGH', 'ULTRA']}
            onChange={(v) => update({ quality: v as typeof settings.quality })}
          />
          <ToggleRow
            label="ADAPTIVE QUALITY"
            value={settings.adaptiveQuality}
            onChange={(v) => update({ adaptiveQuality: v })}
          />
          <ToggleRow
            label="FPS COUNTER"
            value={settings.fps}
            onChange={(v) => update({ fps: v })}
          />
        </section>
        <section>
          <h2>AUDIO</h2>
          {(
            ['master', 'music', 'sfx', 'engine', 'ui', 'ambience'] as const
          ).map((k) => (
            <label className="slider" key={k}>
              <span>
                {k.toUpperCase()} <b>{Math.round(settings[k] * 100)}</b>
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step=".01"
                value={settings[k]}
                onChange={(e) => update({ [k]: Number(e.target.value) })}
              />
            </label>
          ))}
        </section>
        <section>
          <h2>DATA</h2>
          <p>
            Progress is stored locally in your browser with a versioned,
            sanitized save format.
          </p>
          <Button
            className="danger"
            onClick={() => {
              if (
                confirm(
                  'Reset all Chrono Racers progress? This cannot be undone.',
                )
              )
                reset()
            }}
          >
            RESET PROGRESS
          </Button>
        </section>
      </div>
      {lab && <Lab />}
    </Shell>
  )
}
function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="toggle compact">
      <span>
        <b>{label}</b>
      </span>
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i />
    </label>
  )
}

function Statistics() {
  const s = useGameStore((x) => x.profile.stats)
  return (
    <Shell title="DRIVER STATS">
      <div className="big-stats">
        <div>
          <b>{s.races}</b>
          <span>RACES</span>
        </div>
        <div>
          <b>{s.wins}</b>
          <span>WINS</span>
        </div>
        <div>
          <b>{s.podiums}</b>
          <span>PODIUMS</span>
        </div>
        <div className="gold">
          <b>{s.perfects}</b>
          <span>PERFECT 100</span>
        </div>
        <div>
          <b>{s.overloads}</b>
          <span>OVERLOADS</span>
        </div>
        <div>
          <b>◆ {s.coinsEarned}</b>
          <span>CAREER COINS</span>
        </div>
      </div>
      <p className="empty-note">
        Every stop is recorded after the finish line. Practice sessions also
        count toward timing mastery.
      </p>
    </Shell>
  )
}
function HowTo() {
  return (
    <Shell title="HOW TO RACE">
      <div className="how-grid">
        <section>
          <span>01</span>
          <h2>WATCH THE COUNTER</h2>
          <p>
            The meter climbs from 1 to 100. Cars keep racing. Boosts launch
            together when the window closes. Watch NEXT for rhythm changes.
          </p>
        </section>
        <section>
          <span>02</span>
          <h2>PRESS SPACE OR STOP</h2>
          <p>
            There is no steering, throttle or brake. Your one input locks the
            result.
          </p>
        </section>
        <section>
          <span>03</span>
          <h2>DON’T GO OVER</h2>
          <p>
            100 is fully valid. Anything beyond it is OVERLOAD and briefly cuts
            speed. Chain 90+ for combo calls.
          </p>
        </section>
        <section>
          <span>04</span>
          <h2>BUILD YOUR CAR</h2>
          <p>
            Engine, Turbo, Control Unit and Transmission change how timing
            becomes movement.
          </p>
        </section>
      </div>
      <div className="zones">
        <i className="weak">1–39 WEAK</i>
        <i className="good">40–69 GOOD</i>
        <i className="great">70–84 GREAT</i>
        <i className="excellent">85–94 EXCELLENT</i>
        <i className="insane">95–99 INSANE</i>
        <i className="perfect">100 PERFECT</i>
      </div>
    </Shell>
  )
}

function Results() {
  const data = useGameStore((s) => s.lastRace),
    setView = useGameStore((s) => s.setView),
    settings = useGameStore((s) => s.raceSettings)
  if (!data) return <Menu />
  return (
    <main className="screen results-screen">
      <div className="confetti">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={
              {
                '--x': `${(i * 37) % 100}%`,
                '--d': `${(i % 7) * 0.15}s`,
                '--c': ['#ff4545', '#ffc84d', '#28d7ee', '#38e58c'][i % 4],
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <section>
        <p className="eyebrow">{TRACKS[settings.trackId].name}</p>
        <h1>{data.rank === 1 ? 'VICTORY!' : 'RACE COMPLETE'}</h1>
        <p className="finish-time">
          {history[0]?.photoMs != null
            ? 'PHOTO FINISH  ·  ' + history[0].photoMs.toFixed(2) + ' ms  /  '
            : ''}
          {Math.floor(data.time / 60)}:
          {(data.time % 60).toFixed(2).padStart(5, '0')}
        </p>
        <div className="podium">
          {[1, 0, 2].map((index, stage) => {
            const e = data.ranking[index]
            if (!e) return null
            return (
              <div className={`podium-place p${index + 1}`} key={e.id}>
                <div className="podium-car">
                  <span className="mini-car" style={{ background: e.color }} />
                  <b>{e.name}</b>
                  <small>{VEHICLES[e.vehicleId].name}</small>
                </div>
                <i>
                  <b>{index + 1}</b>
                </i>
              </div>
            )
          })}
        </div>
        <div className="reward-card">
          <span>RACE REWARD</span>
          <b>◆ {data.reward}</b>
          <small>
            {data.player.stats.perfects} PERFECT · {data.player.stats.overloads}{' '}
            OVERLOAD · {data.player.stats.overtakes} OVERTAKES · +
            {data.player.boostMeters.toFixed(1)} M BOOST
          </small>
        </div>
        <div className="result-actions">
          <Button
            className="primary"
            onClick={() => {
              useGameStore.getState().updateRace({ seed: Date.now() })
              setView('race')
            }}
          >
            RETRY
          </Button>
          <Button onClick={() => setView('garage')}>GARAGE</Button>
          <Button onClick={() => setView('menu')}>MAIN MENU</Button>
        </div>
      </section>
    </main>
  )
}

export default function App() {
  const view = useGameStore((s) => (studio ? 'race' : s.view)),
    settings = useGameStore((s) => s.profile.settings)
  useEffect(() => {
    audio.configure(settings)
    if (!['garage', 'race', 'results'].includes(view)) audio.setMusic('MENU')
    if (view === 'garage') audio.setMusic('GARAGE')
    if (view === 'results') audio.tone('coin')
  }, [settings, view])
  const unlock = () => {
    audio
      .unlock()
      .then(() => {
        if (!studio) audio.configure(settings)
      })
      .catch(() => {})
  }
  return (
    <div
      className={settings.reducedMotion ? 'app reduced' : 'app'}
      onPointerDownCapture={unlock}
      onKeyDownCapture={unlock}
    >
      {view === 'menu' && <Menu />}
      {view === 'online' && (
        <Suspense fallback={<div className="topbar">MULTIPLAYER…</div>}>
          <Multiplayer />
        </Suspense>
      )}
      {view === 'setup' && <Setup />}
      {view === 'practice' && <Setup practice />}
      {view === 'garage' && <Garage />}
      {view === 'career' && <Career />}
      {view === 'settings' && <Settings />}
      {view === 'statistics' && <Statistics />}
      {view === 'howto' && <HowTo />}
      {view === 'race' && <Race />}
      {view === 'results' && <Results />}
    </div>
  )
}
