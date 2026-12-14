import 'dotenv/config'
import { host } from './game'
const production = process.env.NODE_ENV === 'production'
const origins =
  process.env.ALLOWED_ORIGINS?.split(',')
    .map((s) => s.trim())
    .filter(Boolean) ?? []
if (!production)
  for (const h of ['localhost', '127.0.0.1'])
    for (const p of [4174, 5173, 4173, 4182])
      origins.push('http://' + h + ':' + p)
if (
  !origins.length ||
  origins.some(
    (s) => new URL(s).origin !== s || (production && !s.startsWith('https://')),
  )
)
  throw Error('Invalid ALLOWED_ORIGINS')
const game = host({ origins, production })
const port = Number(process.env.PORT || 3001)
game.http.listen(port, production ? '0.0.0.0' : '127.0.0.1', () =>
  console.log('Chrono Racers online · ' + port),
)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => void game.close())
