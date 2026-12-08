/**
 * Using AutoLecture from one's own agent, as a section of Settings: the MCP address, and for each agent (Claude Code, Codex, Claude on
 * the web or desktop) what the website's home page says under 怎么接入, read as data from `<site>/connect.json`. The layout is the
 * Remote connection section's: a title, a line, then one card per way.
 */
import type { ReactNode } from 'react'
import { Button, IconApiOutlineRegular, useClipboardCopy } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Quiet, useJson } from './Page.tsx'
import css from './Connect.module.css'

/** The section's id in Settings: the account menu opens Settings at it. */
export const CONNECT = 'autolecture-connect'

/** Words of the section. */
export interface ConnectWords {
  /** the section's name in Settings, and the account menu's way to it */
  connect: string
  /** what it is for */
  intro: string
  /** the MCP address's card */
  address: string
  /** copies */
  copy: string
  /** after copying */
  copied: string
  /** above what to paste into an agent, `{name}` the agent */
  paste: string
  /** opens Claude's page that adds the connector */
  addToClaude: string
  /** while the instructions are on their way */
  loading: string
  /** when they could not be read */
  failed: string
  /** reads them again */
  retry: string
}

/** What `/connect.json` gives: the steps are the website's words, plain text. */
interface Connect {
  mcp: string
  agents: Array<{ key: string; name: string; say?: string; link?: string; steps: string[] }>
}

/**
 * A copy button for some text.
 * @param props.text - what it copies.
 * @param props.words - its two labels.
 * @returns the button.
 */
function Copy({ text, words }: { text: string; words: [string, string] }): ReactNode {
  const { copied, onCopy } = useClipboardCopy(text)
  return <Button variant="outline" size="sm" onClick={onCopy}>{copied ? words[1] : words[0]}</Button>
}

/**
 * The section for Settings.
 * @param site - the website's address, without a trailing slash.
 * @param words - the section's words, read at each render.
 * @returns the section.
 */
export function connectSection(site: string, words: () => ConnectWords): () => ReactNode {
  return function ConnectSection(): ReactNode {
    const w = words()
    const [got, retry] = useJson<Connect>(`${site}/connect.json`)
    const copy: [string, string] = [w.copy, w.copied]
    let body: ReactNode
    if (got.state === 'loading') body = <Quiet text={w.loading} />
    else if (got.state === 'failed') body = <Quiet text={w.failed} retry={[w.retry, retry]} />
    else {
      const { mcp, agents } = got.value
      body = <>
        <section className={css.card} aria-label={w.address}>
          <h3 className={css.cardTitle}>{w.address}</h3>
          <div className={css.row}>
            <div className={css.field}><code className={css.address}>{mcp}</code></div>
            <Copy text={mcp} words={copy} />
          </div>
        </section>
        {agents.map(a => <section key={a.key} className={css.card} aria-label={a.name}>
          <div className={css.cardHead}>
            <h3 className={css.cardTitle}>{a.name}</h3>
            {a.link !== undefined && <Button variant="primary" size="sm"
              onClick={() => { window.open(a.link, '_blank', 'noopener') }}>{w.addToClaude}</Button>}
          </div>
          {a.say !== undefined && <div className={css.say}>
            <div className={css.sayHead}>
              <p className={css.note}>{w.paste.replace('{name}', a.name)}</p>
              <Copy text={a.say} words={copy} />
            </div>
            <pre className={css.text}>{a.say}</pre>
          </div>}
          <ol className={css.steps}>{a.steps.map(s => <li key={s}>{s}</li>)}</ol>
        </section>)}
      </>
    }
    return <section className={css.section} aria-label={w.connect}>
      <h2 className={css.title}>{w.connect}</h2>
      <p className={css.intro}>{w.intro}</p>
      {body}
    </section>
  }
}

/**
 * The section's icon in Settings' list.
 * @param props.size - the list's icon size.
 * @returns the icon.
 */
export function ConnectIcon({ size }: { size: number }): ReactNode {
  return <IconApiOutlineRegular size={size} />
}
