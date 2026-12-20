import type { Award } from '../../shared/protocol'
import '../multiplayer/grandprix.css'
export function Honours({
  items,
  grid,
}: {
  items: Award[]
  grid: { id: string; name: string }[]
}) {
  return (
    <div className="honours">
      {items.map((a) => (
        <div key={a.title}>
          <b>{a.title}</b>
          {a.ids.map((id) => grid.find((g) => g.id === id)?.name).join(' · ')}
        </div>
      ))}
    </div>
  )
}
