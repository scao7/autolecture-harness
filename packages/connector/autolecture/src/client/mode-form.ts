/** The staged form of where AutoLecture runs, over the plugin's Host settings. */
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import {
  SettingsFormModel, settingsTextField,
  type SettingsFieldState, type SettingsFormActions, type SettingsFormScope, type SettingsFormShell,
} from '@deepseek-ai/dsh-client-ui-primitives/client'

/** The fields of the plugin's Config that Settings serves. */
export interface AutoLectureSettings {
  /** Where AutoLecture's tools run. */
  mode?: 'cloud' | 'local'
  /** The program that starts al-mcp on this computer. */
  command?: string
}

/** What the row page renders. */
export interface ModeFormState extends SettingsFormShell {
  /** Draft `cloud` or `local`. */
  mode: SettingsFieldState
  /** Draft start command. */
  command: SettingsFieldState
}

/** The registration-side face the row page's slot entry injects. */
export interface ModeFormFace extends SettingsFormActions {
  hooks: {
    /** Form snapshot, bound by the renderer as `useModeForm`. */
    modeForm: SnapshotStore<ModeFormState>
  }
}

/** Stages the mode and the start command until the reader saves them. */
export class ModeForm {
  private readonly form: SettingsFormModel<AutoLectureSettings>
  private readonly store: SnapshotStore<ModeFormState>

  /** @param scope - the Host-backed configuration form of the AutoLecture row. */
  constructor(scope: SettingsFormScope<AutoLectureSettings>) {
    this.form = new SettingsFormModel(scope, [{
      field: 'mode',
      format: value => value === 'local' ? 'local' : 'cloud',
      parse: text => text === 'local' || text === 'cloud' ? { kind: 'set', value: text } : undefined,
    }, settingsTextField('command')])
    this.store = this.form.bind(() => ({ ...this.form.shell(), mode: this.form.field('mode'), command: this.form.field('command') }))
  }

  /**
   * Build the face the row page's slot registration injects.
   * @returns the form snapshot and its edit, save and discard actions.
   */
  inject(): ModeFormFace { return { hooks: { modeForm: this.store }, ...this.form.actions() } }

  /** Release the form's subscription to the accepted values. */
  dispose(): void { this.form.dispose() }
}
