import { stat } from 'node:fs/promises'
import { glob } from 'node:fs/promises'
let total = 0
for await (const file of glob('dist/assets/*')) total += (await stat(file)).size
const mb = total / 1024 / 1024
console.log(
  JSON.stringify(
    {
      assetBytes: total,
      assetMB: +mb.toFixed(2),
      budgetMB: 2.5,
      passed: mb < 2.5,
    },
    null,
    2,
  ),
)
if (mb >= 2.5) process.exitCode = 1
