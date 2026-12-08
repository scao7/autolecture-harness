/**
 * The website's front door, where the member's account and works are. It serves the console at `<front>/me/agent/`, or the console has
 * an address of its own on the same site (`front` in the profile names the front door then). Either way its data is read with the
 * member's cookie; at another address its pages in a frame are dressed, and say where they are, by messages (its `framed.js`).
 */

/** The front door as the pages of this plugin reach it. */
export interface Front {
  /**
   * @param path - one of its paths, such as `/me/who`.
   * @returns that path's address.
   */
  url(path: string): string
  /** its origin: the only one its framed pages' messages are taken from, and sent to */
  readonly origin: string
  /** its data is read with the member's cookie */
  readonly credentials: RequestCredentials
  /** whether it is at another address than the console's */
  readonly apart: boolean
}

/**
 * @param front - its address from the profile, '' when it serves the console itself.
 * @returns the front door.
 */
export function frontDoor(front: string): Front {
  const base = front.replace(/\/+$/u, '')
  if (base === '') return { url: path => path, origin: location.origin, credentials: 'same-origin', apart: false }
  const origin = new URL(base).origin
  return { url: path => base + path, origin, credentials: 'include', apart: origin !== location.origin }
}
