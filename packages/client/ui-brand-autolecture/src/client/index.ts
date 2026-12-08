/** AutoLecture occupants of the sidebar brand slots and the home hero mark; replaces ui-brand-official in this build. */
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { SyncedConfig } from '@deepseek-ai/dsh-client-config/types'
import type { BrandConfig } from '../index.ts'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import { AutoLectureMark, nameOf } from './Brand.tsx'

/** Required service: the UI slot registry. */
export const inject = ['slots']

/**
 * Fill the sidebar mark and name, and the home hero mark, with AutoLecture artwork.
 * @param ctx - Client root context.
 * @param config - the brand's setting: the name beside the mark.
 */
export function apply(ctx: ClientContext, config: SyncedConfig<BrandConfig>): void {
  const Name = nameOf(config.name)
  ctx.slots.inject('sidebar.brand.mark', () =>
    ctx.slots.inject('sidebar.brand.name', function* () {
      yield ctx.slots.register({ name: 'sidebar.brand.mark' }, AutoLectureMark)
      yield ctx.slots.register({ name: 'sidebar.brand.name', locale: 'common' }, Name)
    }))
  ctx.slots.inject('conversation.hero.brand.mark', () =>
    ctx.slots.register({ name: 'conversation.hero.brand.mark' }, AutoLectureMark))
}
