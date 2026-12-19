import { useEffect, useState } from 'react'
import { audio, effects, musicStates } from '../game/audio/AudioEngine'
import {
  anchors,
  COUNTER_MS,
  mix,
  tuning,
  VEHICLES,
} from '../config/gameConfig'
import { useGameStore } from '../store/useGameStore'
import { history } from '../game/core/telemetry'
import type {
  VehicleId,
  CounterSpeed,
  Difficulty,
  Quality,
} from '../types/game'
export function Lab() {
  const {
    raceSettings: r,
    profile,
    updateRace,
    updateSettings,
    setView,
  } = useGameStore()
  const [speed, setSpeed] = useState(13),
    [id, setCar] = useState<VehicleId>(),
    [, paint] = useState(0)
  useEffect(() => {
    const t = setInterval(() => paint((n) => n + 1), 200)
    return () => {
      clearInterval(t)
      audio.stopDrive()
    }
  }, [])
  useEffect(() => {
    if (id) audio.drive(id, speed, 0, false, false, false)
    else audio.stopDrive()
  }, [speed, id])
  function slider(
    label: string,
    v: number,
    min: number,
    max: number,
    step: number,
    change: (n: number) => void,
  ) {
    return (
      <label key={label}>
        {label} <output>{+v.toFixed(3)}</output>
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={v}
          onChange={(event) => {
            change(+event.target.value)
            paint((n) => n + 1)
          }}
        />
      </label>
    )
  }
  const options = {
    base: [8, 22, 0.5],
    duration: [0.8, 2.2, 0.05],
    loss: [0.15, 0.55, 0.01],
    penaltySeconds: [0.6, 1.5, 0.05],
    combo: [0, 0.05, 0.01],
    metres: [0.08, 0.22, 0.005],
    height: [9, 25, 1],
    fov: [32, 66, 1],
    particles: [0, 24, 1],
    split1: [45, 74, 1],
    split2: [78, 95, 1],
  }
  return (
    <section className="lab">
      <h2>MOTORSPORT LAB</h2>
      <button onClick={() => location.assign('?lab&studio')}>
        OPEN EFFECT STUDIO · 10 CARS
      </button>
      <h2>GAMEPLAY LAB · ISOLATED SAVE</h2>
      <div>
        {(Object.keys(options) as (keyof typeof options)[]).map((k) =>
          slider(
            k,
            tuning[k],
            options[k][0],
            options[k][1],
            options[k][2],
            (v) => (tuning[k] = v),
          ),
        )}
      </div>
      <div>
        {(Object.keys(COUNTER_MS) as CounterSpeed[]).map((k) => (
          <button key={k} onClick={() => updateRace({ counterSpeed: k })}>
            {k === r.counterSpeed ? '✓ ' : ''}
            {k}
          </button>
        ))}
        {COUNTER_MS[r.counterSpeed].map((v, i) =>
          slider(
            'ms ' + (i + 1),
            v,
            14,
            65,
            1,
            (n) => (COUNTER_MS[r.counterSpeed][i] = n),
          ),
        )}
      </div>
      <div>
        {anchors
          .slice(1)
          .map((v, i) =>
            slider(
              'Power ' + v,
              tuning.curve[i + 1],
              tuning.curve[i] + 1,
              (tuning.curve[i + 2] ?? 221) - 1,
              1,
              (n) => (tuning.curve[i + 1] = n),
            ),
          )}
      </div>
      <div>
        {(['EASY', 'NORMAL', 'HARD', 'EXPERT'] as Difficulty[]).map((d) => (
          <button key={d} onClick={() => updateRace({ difficulty: d })}>
            {r.difficulty === d ? '✓ ' : ''}
            {d}
          </button>
        ))}
        {(['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as Quality[]).map((q) => (
          <button key={q} onClick={() => updateSettings({ quality: q })}>
            {profile.settings.quality === q ? '✓ ' : ''}
            {q}
          </button>
        ))}
        <button
          onClick={() =>
            updateSettings({ cameraShake: !profile.settings.cameraShake })
          }
        >
          Shake {String(profile.settings.cameraShake)}
        </button>
        <button onClick={() => setView('setup')}>TEST RACE</button>
      </div>
      <h2>
        AUDIO LAB · {audio.activeSources} VOICES · {audio.state}
      </h2>
      <div>
        {effects.map((k) => (
          <button key={k} onClick={() => audio.tone(k)}>
            {k}
          </button>
        ))}
      </div>
      <div>
        {musicStates.map((k) => (
          <button key={k} onClick={() => audio.setMusic(k)}>
            {k}
          </button>
        ))}
      </div>
      <div>
        {(Object.keys(VEHICLES) as VehicleId[]).map((k) => (
          <button key={k} onClick={() => setCar(k)}>
            {k}
          </button>
        ))}
        <button onClick={() => setCar(undefined)}>Engine off</button>
        {slider('m/s', speed, 0, 48, 1, setSpeed)}
      </div>
      <div>
        {(Object.keys(mix) as (keyof typeof mix)[]).map((k) =>
          slider(k, profile.settings[k], 0, 1, 0.01, (v) =>
            updateSettings({ [k]: v }),
          ),
        )}
      </div>
      <h2>
        LOCAL TELEMETRY · {history.length} RUNS · AVG{' '}
        {(
          history.reduce((a, x) => a + x.seconds, 0) / (history.length || 1)
        ).toFixed(2)}{' '}
        S
      </h2>
      <pre>{JSON.stringify(history, null, 2)}</pre>
    </section>
  )
}
