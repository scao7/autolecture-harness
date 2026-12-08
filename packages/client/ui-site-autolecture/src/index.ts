/**
 * autolecture.ai plugin, node half: the site's address for the browser half. The browser half ships through `exports["./client"]`.
 */
import type { Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'

/** The site whose pages the sidebar shows. */
export interface SiteConfig {
  /** e.g. https://autolecture.ai */
  site: Volatile<string>
  /** the site's front door, where the member's account and works are, when the console has an address of its own (e.g.
   * https://mcp.autolecture.ai); empty when the front door serves the console itself */
  front: Volatile<string>
}

export type Config = SiteConfig

/** The site's addresses, synced to the browser. */
export const Config = z.object({
  site: z.string().default('https://autolecture.ai').volatile(),
  front: z.string().default('').volatile(),
})

/** Host plugin body: this package contributes browser presentation only. */
export function apply(): void {}
