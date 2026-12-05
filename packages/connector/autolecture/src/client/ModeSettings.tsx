/** The AutoLecture row's page on the Plugins page: where AutoLecture runs, and the command that starts it here. */
import { useId } from 'react'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import { SegmentedControl, SettingsForm, SettingsValueField } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { NS } from './locales.ts'
import type { ModeFormFace } from './mode-form.ts'
import css from './ModeSettings.module.css'

/** Props the renderer binds for the row page. */
export type ModeSettingsProps = PropsRuntime<'plugins.row.config'> & PropsLocale<typeof NS> & InjectFace<ModeFormFace>

/**
 * Render the choice between the cloud and this computer with the start command, or the row's one-line summary.
 * @param props - the view the Plugins page asks for, locale copy, the staged form, and its actions.
 * @returns the form, or the summary line.
 */
export function ModeSettings(props: ModeSettingsProps) {
  const { t } = props
  const id = useId()
  const state = props.useModeForm(snapshot => snapshot)
  if (props.view === 'summary') return t('summary')
  const disabled = !state.writable || state.saving
  const mode = state.mode.text === 'local' ? 'local' : 'cloud'
  return (
    <SettingsForm
      labels={{ unavailable: t('unavailable'), readOnly: t('readOnly'), saveFailed: t('saveFailed'), save: t('save'), saving: t('saving') }}
      state={state} onSave={props.save} onDiscard={props.discard}
    >
      <div className={css.row}>
        <div className={css.text}>
          <span className={css.title}>{t('mode.title')}</span>
          <p className={css.description}>{t(mode === 'local' ? 'mode.localHint' : 'mode.cloudHint')}</p>
        </div>
        <SegmentedControl
          id={`${id}-mode`} className={css.control} value={mode} label={t('mode.title')} disabled={disabled}
          options={[{ value: 'cloud', label: t('mode.cloud') }, { value: 'local', label: t('mode.local') }]}
          onChange={(next) => { props.edit('mode', next) }}
        />
      </div>
      <SettingsValueField
        id={`${id}-command`}
        label={t('command.label')}
        hint={t('command.hint')}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('command.invalid')}
        placeholder="al-mcp"
        disabled={disabled}
        {...state.command}
        onEdit={(text) => { props.edit('command', text) }}
        onReset={() => { props.resetField('command') }}
      />
    </SettingsForm>
  )
}
