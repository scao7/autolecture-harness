/**
 * AutoLecture brand plugin, node half: its one setting, the name beside the sidebar mark. The browser half ships through
 * `exports["./client"]`.
 */
import type { Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'

/** The brand's setting; the browser receives it through its synced Config. */
export interface BrandConfig {
  /** The name beside the sidebar mark; unset, the product name (the dictionary's brand.localBuild, AutoLecture Harness). */
  name?: Volatile<string>
}

/** The brand's setting. */
export type Config = BrandConfig

/** The brand's setting, live in the browser. */
export const Config = z.object({
  name: z.string().volatile(),
})

/** Host plugin body — this package contributes browser presentation only. */
export function apply(): void {}
