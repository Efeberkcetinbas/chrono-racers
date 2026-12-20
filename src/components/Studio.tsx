import { WEATHER, labels, type Weather } from '../../shared/weather'
import { useState } from 'react'
import { audio } from '../game/audio/AudioEngine'
import { TRACKS, VEHICLES } from '../config/gameConfig'
import type { RaceSettings, TrackId, VehicleId } from '../types/game'
import { previews, type Director } from '../game/juice/Director'
export function studioSettings(base: RaceSettings): RaceSettings {
  const q = new URLSearchParams(location.search)
  const track = q.get('track') as TrackId,
    car = q.get('car') as VehicleId
  const weather = q.get('weather') as Weather
  return {
    ...base,
    weather: WEATHER.includes(weather) ? weather : base.weather,
    mode: 'QUICK',
    botCount: 9,
    laps: 5,
    seed: 1234,
    trackId: Object.hasOwn(TRACKS, track) ? track : 'sunset-circuit',
    vehicleId: Object.hasOwn(VEHICLES, car) ? car : 'apex',
  }
}
export function Studio({ fx }: { fx: Director }) {
  const [grid, all] = useState(false)
  const cfg = fx.e.settings
  const change = (track: string, car: string) =>
    location.assign(
      '?lab&studio&track=' +
        track +
        '&car=' +
        car +
        '&weather=' +
        (cfg.weather ?? 'local'),
    )
  return (
    <details className="studio" open>
      <summary>MOTORSPORT LAB</summary>
      <select
        aria-label="Circuit"
        value={cfg.trackId}
        onChange={(ev) => change(ev.target.value, cfg.vehicleId)}
      >
        {Object.entries(TRACKS).map(([k, t]) => (
          <option key={k} value={k}>
            {t.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Engine"
        value={cfg.vehicleId}
        onChange={(ev) => change(cfg.trackId, ev.target.value)}
      >
        {Object.entries(VEHICLES).map(([k, t]) => (
          <option key={k} value={k}>
            {t.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Weather"
        value={cfg.weather ?? 'local'}
        onChange={(ev) =>
          location.assign(
            '?lab&studio&track=' +
              cfg.trackId +
              '&car=' +
              cfg.vehicleId +
              '&weather=' +
              ev.target.value,
          )
        }
      >
        {WEATHER.map((w) => (
          <option key={w} value={w}>
            {labels[w]}
          </option>
        ))}
      </select>
      <label>
        <input
          type="checkbox"
          checked={grid}
          onChange={() => {
            fx.pack = !grid
            all(!grid)
          }}
        />{' '}
        ALL 10 · PERFECT / OVERLOAD
      </label>
      <div>
        {previews.map((k) => (
          <button key={k} onClick={() => fx.preview(k, grid)}>
            {(
              {
                insane: 'Insane Boost',
                battle: 'Wheel to Wheel',
                nitro: 'Nitro flames',
                tyres: 'Tyre smoke',
                final: 'Final lap',
                recovery: 'Engine recovery',
                gear: 'Gear shift',
              } as Record<string, string>
            )[k] ?? k}
          </button>
        ))}
      </div>
      {(['intensity', 'height', 'fov', 'master', 'engine'] as const).map(
        (k) => {
          const sound = k === 'master' || k === 'engine'
          return (
            <label key={k}>
              {k}
              <input
                type="range"
                step={sound || k === 'intensity' ? 0.05 : 1}
                min={k === 'height' ? 5 : k === 'fov' ? 32 : 0}
                max={k === 'height' ? 38 : k === 'fov' ? 66 : sound ? 1 : 1.5}
                defaultValue={sound ? audio.levels[k] : fx[k]}
                onChange={(ev) => {
                  const v = +ev.target.value
                  if (sound) audio.configure({ [k]: v })
                  else fx[k] = v
                }}
              />
            </label>
          )
        },
      )}
    </details>
  )
}
