/** The AutoLecture (this computer) row's page on the Plugins page: the command that starts al-mcp here. */
import { useId } from 'react'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import { SettingsForm, SettingsValueField } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { NS } from './locales.ts'
import type { CommandFormFace } from './command-form.ts'

/** Props the renderer binds for the row page. */
export type CommandSettingsProps = PropsRuntime<'plugins.row.config'> & PropsLocale<typeof NS> & InjectFace<CommandFormFace>

/**
 * Render the start command's field, or the row's one-line summary.
 * @param props - the view the Plugins page asks for, locale copy, the staged form, and its actions.
 * @returns the form, or the summary line.
 */
export function CommandSettings(props: CommandSettingsProps) {
  const { t } = props
  const id = useId()
  const state = props.useCommandForm(snapshot => snapshot)
  if (props.view === 'summary') return t('summary')
  return (
    <SettingsForm
      labels={{ unavailable: t('unavailable'), readOnly: t('readOnly'), saveFailed: t('saveFailed'), save: t('save'), saving: t('saving') }}
      state={state} onSave={props.save} onDiscard={props.discard}
    >
      <SettingsValueField
        id={`${id}-command`}
        label={t('command.label')}
        hint={t('command.hint')}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('command.invalid')}
        placeholder="al-mcp"
        disabled={!state.writable || state.saving}
        {...state.command}
        onEdit={(text) => { props.edit('command', text) }}
        onReset={() => { props.resetField('command') }}
      />
    </SettingsForm>
  )
}
