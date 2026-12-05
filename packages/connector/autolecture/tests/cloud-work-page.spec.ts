/** Which address the cloud work page accepts, and that the command's text and the tab's address carry only the film's name. */

import { expect, it } from 'vitest'
import { pickWorkPage } from '../src/cloud-work-page.ts'
import { cloudWorkPageFilm, cloudWorkPageText, workPageAddress, workPageFilm, workPageResource } from '../src/shared.ts'

const SERVER = 'https://mcp.example.test/mcp'
const VIEW = 'https://mcp.example.test/v/sealed-part/%E8%AF%95%E7%89%87/'
const FILMS = 'https://mcp.example.test/v/sealed-part/'

it('takes the film\'s view address from the answer, not the list that follows it', () => {
  const said = `the canvas of 试片, to show inside this app: ${VIEW}\nIt opens with no sign-in.\nThe list of the user's films: ${FILMS}\n`
  expect(pickWorkPage(said, SERVER, '试片')).toEqual({ url: VIEW })
  expect(pickWorkPage(`the user's films, to show inside this app: ${FILMS}\n`, SERVER, '')).toEqual({ url: FILMS })
})

it('says the server does not offer the page when the answer is the signed-in address', () => {
  const said = 'the canvas of 试片: https://mcp.example.test/me/c/%E8%AF%95%E7%89%87/ — the user opens it in a browser, signed in'
  const answer = pickWorkPage(said, SERVER, '试片')
  expect(answer).toEqual({
    refused: 'The AutoLecture server does not offer a work page that can be shown here yet.\nOpen it in your own browser, signed in: https://mcp.example.test/me/c/%E8%AF%95%E7%89%87/',
  })
  expect(pickWorkPage('the canvas of .: https://mcp.example.test/me/c/./ — signed in', SERVER, '')).toEqual({
    refused: 'The AutoLecture server does not offer a work page that can be shown here yet.',
  })
})

it('refuses a view address on another server', () => {
  const answer = pickWorkPage('to show inside this app: https://elsewhere.example.test/v/sealed-part/film/\n', SERVER, 'film')
  expect('refused' in answer).toBe(true)
  expect(JSON.stringify(answer)).not.toContain('sealed-part')
})

it('names the film, and no address, in the command text and the tab address', () => {
  for (const film of ['试片', 'my films/second film', '']) {
    expect(cloudWorkPageFilm(cloudWorkPageText(film))).toBe(film)
    expect(workPageFilm(workPageResource(film))).toBe(film)
    expect(workPageAddress(cloudWorkPageText(film))).toBeUndefined()
  }
  expect(cloudWorkPageFilm('Work page of demo-film: http://127.0.0.1:52978/')).toBeUndefined()
  expect(workPageFilm('dsh-resource://file/session/s1/notes.md')).toBeUndefined()
})
