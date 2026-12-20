import { useState, useEffect, useMemo } from 'react'
import { useGameStore } from '../store/useGameStore'
import {
  VEHICLES,
  UPGRADE_COST,
  PROTECTION,
  ENGINE_MULTIPLIER,
  CONTROL_WINDOW_BONUS,
  TURBO_BONUS,
  tuning,
} from '../config/gameConfig'
import { VEHICLE_IDS, type VehicleId, type UpgradeKey } from '../types/game'
import {
  stock,
  choices,
  type Category,
  type Cosmetics,
} from '../../shared/cosmetics'
import { audio } from '../game/audio/AudioEngine'
import { rigs } from './scene/Chassis'
import Showroom from './scene/Showroom'
import './garage.css'
const classes = [
  'All',
  'Kart',
  'Formula',
  'Endurance',
  'GT',
  'Rally',
  'Classic',
  'Concept',
]
const tabs = ['Tuning', 'Design', 'Effects']
const colors = [
  '#f5f7fa',
  '#212c43',
  '#ff384b',
  '#ff7221',
  '#ffdb30',
  '#13dfa0',
  '#22c9ff',
  '#4857ff',
  '#a652f8',
  '#ff72aa',
]
function Icon({ id, paint }: { id: VehicleId; paint: string }) {
  const { family, roof, center, radius, wing, axle } = rigs[id]
  const open = family === 'Formula' || family === 'Kart',
    top = 26 - 22 * roof,
    k = 37 - center * 29
  return (
    <svg viewBox="0 0 76 32" width="61" aria-hidden="true">
      <path
        d={
          open
            ? 'M4 20L9 13 32 13 45 17 71 20 72 24H3Z'
            : `M5 22L6 14 14 13 ${k - 8} ${top}H${k + 7} L${k + 18} 13 67 15 72 22 68 25H6Z`
        }
        fill={paint}
      />
      <path
        d={`M${k - 14} 13 L${k - 7} ${top + 2}H${k + 5}L${k + 14} 13Z`}
        fill={open ? paint : '#253344'}
      />
      {wing > 0 && (
        <path
          d={`M8 17V${26 - wing * 22}H2h13`}
          stroke={paint}
          strokeWidth="2.7"
          fill="none"
        />
      )}
      {[-1, 1].map((s) => (
        <g key={s}>
          <circle
            cx={38 + axle * s * 29}
            cy="23"
            r={radius * 28}
            fill="#0b1220"
          />
          <circle
            cx={38 + axle * s * 29}
            cy="23"
            r={radius * 15}
            fill="#98acba"
          />
        </g>
      ))}
    </svg>
  )
}
export default function Garage() {
  const {
    profile,
    buyVehicle,
    buyUpgrade,
    selectVehicle,
    paintVehicle,
    setView,
  } = useGameStore()
  const [preview, pick] = useState(profile.selectedVehicle),
    [group, filter] = useState('All'),
    [tab, section] = useState(tabs[0])
  const [spin, rotate] = useState(!profile.settings.reducedMotion),
    [effect, show] = useState('nitro'),
    [rev, play] = useState(false)
  const owned = profile.ownedVehicles.includes(preview),
    levels = profile.upgrades[preview],
    car = VEHICLES[preview]
  const [draft, update] = useState(profile.cosmetics[preview] ?? stock(preview))
  const ids = useMemo(
    () =>
      VEHICLE_IDS.filter((id) => group === 'All' || rigs[id].family === group),
    [group],
  )
  function choose(id: VehicleId) {
    pick(id)
    update(profile.cosmetics[id] ?? stock(id))
    audio.tone('select')
  }
  function customize(p: Partial<Cosmetics>) {
    const next = { ...draft, ...p }
    update(next)
    if (owned) paintVehicle(preview, next)
  }
  useEffect(() => {
    if (!rev) return
    audio.preview(preview)
    const end = setTimeout(() => play(false), 1850)
    return () => {
      clearTimeout(end)
      audio.stopPreview()
    }
  }, [rev, preview])
  useEffect(() => {
    play(false)
    document
      .querySelector('.collection [aria-pressed=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [preview])
  function options(k: Category) {
    return (
      <label className="gtfield" key={k}>
        {k}
        <select
          aria-label={k}
          value={draft[k]}
          onFocus={() => show(k === 'victory' ? 'victory' : 'nitro')}
          onChange={(e) => {
            show(k === 'victory' ? 'victory' : 'nitro')
            customize({ [k]: e.target.value })
          }}
        >
          {choices[k].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    )
  }
  function swatches(k: 'primary' | 'secondary' | 'rim') {
    return (
      <div className="swatchrow" key={k}>
        <label>
          {k} <span>{draft[k]}</span>
        </label>
        <div>
          {colors.map((c) => (
            <button
              key={c}
              style={{ background: c }}
              aria-pressed={draft[k] === c}
              aria-label={k + ' ' + c}
              onClick={() => customize({ [k]: c })}
            />
          ))}
          <input
            aria-label={k}
            type="color"
            value={draft[k]}
            onChange={(ev) => customize({ [k]: ev.target.value })}
          />
        </div>
      </div>
    )
  }
  return (
    <main className="atelier">
      <header>
        <button className="button ghost small" onClick={() => setView('menu')}>
          ← BACK
        </button>
        <h1>GARAGE</h1>
        <span className="gtitle">
          CHRONO <em>RACERS</em>
        </span>
        <b className="coin">◆ {profile.coins.toLocaleString()}</b>
      </header>
      <div className="garage-grid">
        <aside className="collection">
          <div className="gh">
            <b>COLLECTION</b>
            <small>{profile.ownedVehicles.length} / 20</small>
          </div>
          <select
            aria-label="Vehicle class"
            value={group}
            onChange={(e) => {
              const g = e.target.value
              filter(g)
              if (g !== 'All' && rigs[preview].family !== g)
                choose(VEHICLE_IDS.find((id) => rigs[id].family === g)!)
            }}
          >
            {classes.map((g) => (
              <option key={g} value={g}>
                {g === 'All'
                  ? 'All classes'
                  : g === 'GT'
                    ? 'GT Racing'
                    : g === 'Rally'
                      ? 'Rally & Offroad'
                      : g}
              </option>
            ))}
          </select>
          <nav>
            {ids.map((id) => (
              <button
                key={id}
                data-id={id}
                aria-pressed={preview === id}
                onClick={() => choose(id)}
              >
                <Icon
                  id={id}
                  paint={profile.cosmetics[id]?.primary ?? VEHICLES[id].primary}
                />
                <span>
                  {VEHICLES[id].name}
                  <small>
                    {id === profile.selectedVehicle
                      ? '● SELECTED'
                      : profile.ownedVehicles.includes(id)
                        ? 'OWNED'
                        : '◆ ' + VEHICLES[id].price.toLocaleString()}
                  </small>
                </span>
              </button>
            ))}
          </nav>
        </aside>
        <section
          className="bay"
          data-vehicle={preview}
          style={{ '--body': draft.primary } as React.CSSProperties}
        >
          <div className="gname">
            <div>{car.className}</div>
            <h2>{car.name}</h2>
          </div>
          <span className="gnumber">#{draft.number}</span>
          <div className="dais">
            <Showroom
              id={preview}
              style={draft}
              spin={spin}
              effect={tab === 'Effects' ? effect : ''}
            />
          </div>
          <div className="gbottom">
            <small>DRAG TO ROTATE　/　SCROLL OR PINCH TO ZOOM</small>
            <div>
              <button aria-pressed={spin} onClick={() => rotate(!spin)}>
                {spin ? 'Ⅱ' : '▶'}　360°
              </button>
              <button
                className="listen"
                aria-pressed={rev}
                onClick={() => play(!rev)}
              >
                <i>▂▆▃▇▅</i>　{rev ? 'PLAYING' : 'REV ENGINE'}
              </button>
            </div>
          </div>
        </section>
        <aside className="specs">
          <div className="gsections">
            {tabs.map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  section(t)
                  show('nitro')
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="gscroll" key={tab}>
            {tab === 'Tuning' ? (
              <>
                <div className="gh">
                  <b>PERFORMANCE</b>
                  <small>{owned ? 'OWNED' : 'PREVIEW'}</small>
                </div>
                <div className="car-stats">
                  <Stat label="POWER" value={car.power * 80} />
                  <Stat label="TURBO" value={35 + car.turbo * 8} />
                  <Stat label="CONTROL" value={55 + car.control * 300} />
                  <Stat label="RECOVERY" value={40 + car.reliability * 10} />
                </div>
                <div className="gh">
                  <b>UPGRADES</b>
                  <small>LV. 1 – 5</small>
                </div>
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
                                      (CONTROL_WINDOW_BONUS[level] +
                                        car.control),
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
                              <i
                                key={n}
                                className={n <= level ? 'filled' : ''}
                              />
                            ))}
                          </span>
                        </div>
                        <button
                          className="button small"
                          disabled={
                            !owned || level === 5 || profile.coins < cost
                          }
                          onClick={() => {
                            if (buyUpgrade(preview, key)) audio.tone('upgrade')
                          }}
                        >
                          {level === 5 ? 'MAX' : `◆ ${cost}`}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="gh">
                  <b>{tab === 'Design' ? 'LIVERY STUDIO' : 'TRACK FX'}</b>
                  <small>{owned ? 'AUTO-SAVE' : 'PREVIEW'}</small>
                </div>
                {tab === 'Design' ? (
                  <>
                    {swatches('primary')}
                    {swatches('secondary')}
                    {options('finish')}
                    {options('livery')}
                    {options('wheels')}
                    {swatches('rim')}
                    <label className="gtfield">
                      Race number
                      <input
                        key={preview}
                        type="number"
                        aria-label="Race number"
                        min="1"
                        max="99"
                        defaultValue={draft.number}
                        onChange={(ev) => {
                          const n = Number(ev.target.value)
                          if (Number.isInteger(n) && n > 0 && n < 100)
                            customize({ number: n })
                        }}
                        onKeyDown={(ev) => {
                          if (ev.key === 'Enter') ev.currentTarget.blur()
                        }}
                        onBlur={(ev) => {
                          const value = Number(ev.target.value)
                          if (
                            Number.isInteger(value) &&
                            value >= 1 &&
                            value <= 99
                          )
                            customize({ number: value })
                          else ev.target.value = String(draft.number)
                        }}
                      />
                    </label>
                  </>
                ) : (
                  <>
                    {options('nitro')}
                    {options('trail')}
                    {options('victory')}
                    <div className="testfx">
                      {['nitro', 'victory'].map((k) => (
                        <button
                          key={k}
                          aria-pressed={effect === k}
                          onClick={() => show(k)}
                        >
                          ▶ {k}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <button
                  className="factory"
                  onClick={() => {
                    customize(stock(preview))
                    const number = document.querySelector<HTMLInputElement>(
                      '.gtfield input[type=number]',
                    )
                    if (number) number.value = String(stock(preview).number)
                  }}
                >
                  ↺　Restore factory style
                </button>
              </>
            )}
          </div>
          <div className="gbuy">
            <button
              className={
                'button full ' +
                (profile.selectedVehicle === preview
                  ? 'selected-car'
                  : 'primary')
              }
              disabled={
                owned
                  ? profile.selectedVehicle === preview
                  : profile.coins < car.price
              }
              onClick={() => {
                if (owned) {
                  selectVehicle(preview)
                  audio.tone('select')
                } else if (buyVehicle(preview)) {
                  paintVehicle(preview, draft)
                  audio.tone('buy')
                }
              }}
            >
              {owned
                ? profile.selectedVehicle === preview
                  ? '✓ SELECTED'
                  : 'SELECT VEHICLE'
                : 'BUY　◆ ' + car.price.toLocaleString()}
            </button>
          </div>
        </aside>
      </div>
    </main>
  )
}
const upgradeMeta: Record<UpgradeKey, { name: string; desc: string }> = {
  engine: { name: 'ENGINE', desc: 'Boost mesafesini artırır' },
  turbo: { name: 'TURBO', desc: '95–100 aralığında ek mesafe' },
  control: {
    name: 'CONTROL UNIT',
    desc: '91–100 sayım penceresini genişletir',
  },
  transmission: { name: 'TRANSMISSION', desc: 'Overload hız kaybını azaltır' },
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
