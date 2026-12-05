/** The staged form of the command that starts al-mcp, over the plugin's Host settings. */
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import {
  SettingsFormModel, settingsTextField,
  type SettingsFieldState, type SettingsFormActions, type SettingsFormScope, type SettingsFormShell,
} from '@deepseek-ai/dsh-client-ui-primitives/client'

/** The field of the plugin's Config that Settings serves. */
export interface AutoLectureLocalSettings {
  /** The program that starts al-mcp on this computer. */
  command?: string
}

/** What the row page renders. */
export interface CommandFormState extends SettingsFormShell {
  /** Draft start command. */
  command: SettingsFieldState
}

/** The registration-side face the row page's slot entry injects. */
export interface CommandFormFace extends SettingsFormActions {
  hooks: {
    /** Form snapshot, bound by the renderer as `useCommandForm`. */
    commandForm: SnapshotStore<CommandFormState>
  }
}

/** Stages the start command until the reader saves it. */
export class CommandForm {
  private readonly form: SettingsFormModel<AutoLectureLocalSettings>
  private readonly store: SnapshotStore<CommandFormState>

  /** @param scope - the Host-backed configuration form of the AutoLecture (this computer) row. */
  constructor(scope: SettingsFormScope<AutoLectureLocalSettings>) {
    this.form = new SettingsFormModel(scope, [settingsTextField('command')])
    this.store = this.form.bind(() => ({ ...this.form.shell(), command: this.form.field('command') }))
  }

  /**
   * Build the face the row page's slot registration injects.
   * @returns the form snapshot and its edit, save and discard actions.
   */
  inject(): CommandFormFace { return { hooks: { commandForm: this.store }, ...this.form.actions() } }

  /** Release the form's subscription to the accepted values. */
  dispose(): void { this.form.dispose() }
}
