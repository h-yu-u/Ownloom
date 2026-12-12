import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
const errors = []
const limits = { '.ts': 350, '.vue': 320, '.py': 400, '.rs': 400 }
// Late-result ownership goes through shared/lib/ownership.ts, not a hand-rolled counter.
const ownershipCounter = /\blet\s+(\w*(?:[Ee]poch|[Gg]eneration))\s*=\s*0\b/g
const ownershipCounterExemptions = new Set([
  // A high-water mark of the generation the native shell reports, not an owner token.
  'apps/desktop/src/platform/runtime-bridge.ts',
  // A render-key prefix for streamed Markdown, not an owner token.
  'apps/desktop/src/shared/ui/MarkdownContent.vue',
])
async function inspect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await inspect(path)
    else {
      const extension = Object.keys(limits).find((suffix) => path.endsWith(suffix))
      if (
        !extension ||
        /\.spec\.ts$|\.d\.ts$|\/protocol\/generated\/|\/domain\/generated\//.test(path)
      )
        continue
      const source = await readFile(path, 'utf8')
      const length = source.trimEnd().split('\n').length
      if (length > limits[extension])
        errors.push(`${path}: ${length} lines exceeds ${limits[extension]}`)
      if (path.startsWith('apps/desktop/src/') && !ownershipCounterExemptions.has(path))
        for (const match of source.matchAll(ownershipCounter))
          errors.push(
            `${path}: bare ownership counter \`${match[1]}\`; use Ownership from shared/lib`,
          )
    }
  }
}
for (const path of [
  'apps/desktop/src',
  'apps/desktop/src-tauri/src',
  'packages/api-client/src',
  'services/runtime/src',
  'services/coding-agent/src',
])
  await inspect(path)
const publicStyles = await readdir('apps/desktop/src/shared/styles')
for (const name of publicStyles.filter((name) => name.endsWith('.css'))) {
  const source = await readFile(join('apps/desktop/src/shared/styles', name), 'utf8')
  if (/\.(?:chat-|image-|inspector-|composer|message-|model-select)/.test(source))
    errors.push(`${name}: public styles contain feature selectors`)
}
if (errors.length) {
  process.stderr.write(`${errors.join('\n')}\n`)
  process.exitCode = 1
} else process.stdout.write('Production source length and style ownership checks passed.\n')
