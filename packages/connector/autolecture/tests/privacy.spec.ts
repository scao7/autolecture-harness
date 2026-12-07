/** Wherever AutoLecture is on, no conversation goes to DeepSeek: the bundle patch turns off both ways dsh-base sends one. */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { parseEntryYaml } from '@deepseek-ai/cordis-plugin-include'
import { evaluate } from '@deepseek-ai/cordis-plugin-loader'

const root = fileURLToPath(new URL('..', import.meta.url))
const rows = (parseEntryYaml(readFileSync(resolve(root, 'cordis.patch.yml'), 'utf8')) as Record<string, unknown>[])
  .filter(patch => typeof patch.id === 'string')
const row = (id: string) => rows.find(patch => patch.id === id)?.config as Record<string, unknown> | undefined

it('does not attach the session log to DeepSeek requests', () => {
  expect(row('session-log-deepseek')).toEqual({ enabled: false })
})

it('does not upload sessions to DeepSeek when feedback is given, unless the environment asks', () => {
  const config = row('session-telemetry-otel')
  const mode = (config?.mode as { __jsExpr?: string } | undefined)?.__jsExpr
  if (mode === undefined) throw new Error('the telemetry row must set its mode')
  expect(evaluate({ process: { env: {} } }, mode)).toBe('DISABLED')
  expect(evaluate({ process: { env: { DSH_TELEMETRY_MODE: 'FEEDBACK_ONLY' } } }, mode)).toBe('FEEDBACK_ONLY')
  // A patch replaces the whole config, so the base's other keys are restated.
  const base = (parseEntryYaml(readFileSync(resolve(root, '../../bundle/base/cordis.patch.yml'), 'utf8')) as { insert?: Record<string, unknown>[] }[])
    .flatMap(patch => patch.insert ?? []).find(candidate => candidate.id === 'session-telemetry-otel')?.config as Record<string, unknown>
  expect(Object.keys(config!).sort()).toEqual(Object.keys(base).sort())
  expect(config!.processor).toEqual(base.processor)
})
