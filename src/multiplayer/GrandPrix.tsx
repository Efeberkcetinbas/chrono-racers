import { useEffect, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { audio } from '../game/audio/AudioEngine'
import { VehicleModel } from '../components/scene/VehicleModel'
import { TRACKS, VEHICLES } from '../config/gameConfig'
import { labels } from '../../shared/weather'
import { Honours } from '../components/Honours'
import type { Room, Standing } from '../../shared/protocol'
import type { Connection } from './connection'
import { useGameStore } from '../store/useGameStore'

function Camera({ reduced }: { reduced: boolean }) {
  useFrame(({ camera, clock, size }) => {
    const t = reduced ? 0 : clock.elapsedTime,
      sweep = Math.sin(t * 0.34)
    const distance =
      Math.max(9.3, 20 / (size.width / size.height)) +
      (reduced ? 0 : 3 * Math.exp(-t * 0.7))
    camera.position.set(sweep * 2.7, 3.45 + 0.32 * Math.cos(t * 0.54), distance)
    camera.lookAt(0, 1.45, 0)
  })
  return null
}
function Cup() {
  const gold = (
    <meshStandardMaterial color="#ffd06a" metalness={0.48} roughness={0.24} />
  )
  return (
    <group position={[0, 2.5, -0.85]}>
      <mesh>
        <cylinderGeometry args={[0.56, 0.21, 0.72, 32]} />
        {gold}
      </mesh>
      <mesh position={[0, -0.55, 0]}>
        <cylinderGeometry args={[0.095, 0.16, 0.42, 16]} />
        {gold}
      </mesh>
      <mesh position={[0, -0.78, 0]}>
        <cylinderGeometry args={[0.31, 0.41, 0.1, 24]} />
        {gold}
      </mesh>
      {[-1, 1].map((i) => (
        <mesh key={i} position={[i * 0.47, 0.04, 0]}>
          <torusGeometry args={[0.255, 0.055, 10, 32]} />
          {gold}
        </mesh>
      ))}
    </group>
  )
}
function Ceremony({ table }: { table: Standing[] }) {
  const reduced = useGameStore((s) => s.profile.settings.reducedMotion)
  useEffect(() => {
    audio.setMusic('VICTORY')
    audio.tone('crowd')
    return () => audio.setMusic('MENU')
  }, [])
  return (
    <div className="ceremony">
      <Canvas
        camera={{ fov: 24, position: [0, 4, 10] }}
        dpr={[1, 1.5]}
        gl={{ antialias: true }}
      >
        <Camera reduced={reduced} />
        <hemisphereLight args={['#fff', '#c1daff', 2]} />
        <directionalLight position={[4, 5, 4]} intensity={3} />
        <directionalLight
          color="#ffd376"
          position={[-5, 2, -3]}
          intensity={3}
        />
        <Cup />
        {table.slice(0, 3).map((p, i) => {
          const h = [1.12, 0.62, 0.36][i],
            x = [0, -3.06, 3.06][i]
          return (
            <group key={p.id} position={[x, 0, 0]}>
              <mesh position={[0, h / 2, 0]}>
                <cylinderGeometry args={[1.5, 1.48, h, 48]} />
                <meshStandardMaterial color="#193554" />
              </mesh>
              <mesh position={[0, h, 0]}>
                <cylinderGeometry args={[1.51, 1.51, 0.07, 48]} />
                <meshBasicMaterial
                  color={['#ffd241', '#bce6ff', '#ef8951'][i]}
                />
              </mesh>
              <group
                position={[0, h + 0.055, 0]}
                rotation={[0, [-0.64, 0.74, -0.74][i], 0]}
              >
                <VehicleModel
                  id={p.vehicleId}
                  cosmetics={p.cosmetics}
                  color={p.color}
                  scale={1.04}
                />
              </group>
            </group>
          )
        })}
      </Canvas>
      <div className="rostrum">
        {[1, 0, 2].map((i) => {
          const p = table[i]
          return (
            <div key={i}>
              {p && (
                <>
                  <b>
                    P{p.place}　{p.name}
                  </b>
                  <small>
                    {VEHICLES[p.vehicleId].name}　/　{p.points} PTS
                  </small>
                </>
              )}
            </div>
          )
        })}
      </div>
      {!reduced && (
        <div className="confetti">
          {Array.from({ length: 50 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  '--x': ((i * 37) % 100) + '%',
                  '--d': (i % 17) * 0.18 + 's',
                  '--c': ['#ffe083', '#fff', '#42e6bf'][i % 3],
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function Classification({
  r,
  l,
  leave,
}: {
  r: Room
  l: Connection
  leave: () => void
}) {
  const gp = r.series!,
    res = r.result!,
    next = gp.schedule[gp.index + 1],
    num = gp.index + 1
  const me = r.members.find((m) => m.id === l.ticket?.id)!,
    host = r.host === me.id
  const [last, setLast] = useState(false)
  const champs = gp.table
    .filter((p) => p.place === 1 && p.points)
    .map((p) => p.name)
  return (
    <main className="friends pit classification">
      <section className="pit-page standings">
        <div className="pit-label">
          CHRONO RACERS　 /　 GRAND PRIX 　 • 　 R{num} OF {gp.schedule.length}{' '}
          　 /　 {TRACKS[r.options.trackId].name}
        </div>
        {next ? (
          <>
            <h1>
              CHAMPIONSHIP <em>STANDINGS</em>
            </h1>
            <div className="next-track">
              <small>UP NEXT　/　{gp.schedule.length - num} LEFT</small>
              <strong>{TRACKS[next.trackId].name}</strong>
              <span>
                {labels[next.weather]}　·　{next.laps} LAP
                {next.laps > 1 ? 'S' : ''}　·　{next.speed}
              </span>
            </div>
          </>
        ) : (
          <>
            <h1>
              GRAND PRIX <em>{champs.length ? 'CHAMPION' : 'RESULTS'}</em>
            </h1>
            {champs.length > 0 && (
              <>
                <strong className="champ-name">{champs.join(' + ')}</strong>
                <Ceremony table={gp.table} />
              </>
            )}
          </>
        )}
        <nav className="gp-tabs">
          <button aria-pressed={!last} onClick={() => setLast(false)}>
            OVERALL
          </button>
          <button aria-pressed={last} onClick={() => setLast(true)}>
            R{num}　/　{res.photo ? 'PHOTO FINISH' : 'RACE RESULTS'}
          </button>
        </nav>
        <div className="results-scroll">
          <table>
            <thead>
              <tr>
                <th>POS</th>
                <th>DRIVER</th>
                {last ? (
                  <>
                    <th>TIME</th>
                    <th>BEST</th>
                    <th>FAIL</th>
                  </>
                ) : (
                  <>
                    <th>PTS</th>
                    <th>WINS</th>
                    <th>PODIUMS</th>
                    <th>R{num}</th>
                  </>
                )}
                <th>PERFECT</th>
                <th>PASSES</th>
                {next && <th>STATUS</th>}
              </tr>
            </thead>
            <tbody>
              {(last ? res.rows : gp.table).map((x) => {
                const p = gp.table.find((v) => v.id === x.id)!,
                  m = r.members.find((v) => v.id === p.id)
                const place = p.places[gp.index]
                  ? 'P' + p.places[gp.index]
                  : res.rows.some((d) => d.id === p.id)
                    ? 'DNF'
                    : '—'
                return (
                  <tr key={x.id} className={p.id === me.id ? 'mine' : ''}>
                    <td>{last ? place : p.place}</td>
                    <td>{p.name}</td>
                    {'time' in x ? (
                      <>
                        <td>
                          {x.time === null
                            ? 'DNF'
                            : (x.time / 1000).toFixed(3) + 's'}
                        </td>
                        <td>{x.best}</td>
                        <td>{x.overload}</td>
                      </>
                    ) : (
                      <>
                        <td>
                          <strong>{p.points}</strong>
                        </td>
                        <td>{p.places.filter((n) => n === 1).length}</td>
                        <td>{p.places.filter((n) => n && n <= 3).length}</td>
                        <td>{place}</td>
                      </>
                    )}
                    <td>{x.perfect}</td>
                    <td>{x.passes}</td>
                    {next && (
                      <td>
                        {m ? (
                          m.connected ? (
                            m.ready ? (
                              <em>READY</em>
                            ) : (
                              'WAIT'
                            )
                          ) : (
                            'OFFLINE'
                          )
                        ) : p.human ? (
                          'OUT'
                        ) : Number(p.id.slice(4)) < next.bots ? (
                          'BOT'
                        ) : (
                          '—'
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Honours items={res.awards} grid={gp.table} />
        <footer className="pit-actions">
          {l.error && <span>{l.error}</span>}
          {next ? (
            <>
              <button
                className="button ready-btn"
                onClick={() => l.act({ kind: 'ready', ready: !me.ready })}
              >
                {me.ready ? '✓ READY · CANCEL' : 'READY'}
              </button>
              {host && (
                <button
                  className="button primary"
                  disabled={!r.members.every((m) => m.connected && m.ready)}
                  onClick={() => l.act({ kind: 'next', raceId: r.raceId })}
                >
                  NEXT RACE ›
                </button>
              )}
            </>
          ) : host ? (
            <>
              <button
                className="button primary"
                onClick={() => l.act({ kind: 'rematch' })}
              >
                REMATCH
              </button>
              <button
                className="button"
                onClick={() => l.act({ kind: 'lobby' })}
              >
                BACK TO LOBBY
              </button>
            </>
          ) : (
            <span>Waiting for host</span>
          )}
          <button className="bare" onClick={leave}>
            LEAVE ROOM
          </button>
        </footer>
      </section>
    </main>
  )
}
