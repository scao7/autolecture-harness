/** Conversation plugin configuration shared by the Host and Client faces; types only. */
import type { Volatile } from '@deepseek-ai/cordis'
import type { BusyEnterBehavior } from './submission-settings.ts'

/** Live preferences; the browser receives every field through its synced Config. */
export interface ConversationConfig {
  /** Enter key behavior while a turn is running. */
  busyEnter: Volatile<BusyEnterBehavior>
  /** Maximum generic-file uploads allowed to run concurrently in browser Workers. */
  maxConcurrentFileUploads: Volatile<number>
  /**
   * The conversation without the machinery, for a deployment that gives everyone one Workspace and few commands: the blank-session
   * Hero has no preview badge and no Workspace chip once the Session has a Workspace, the composer's placeholders do not point at /
   * and @, and the composer has no context meter (compaction keeps the conversation going by itself).
   */
  plain: Volatile<boolean>
}
