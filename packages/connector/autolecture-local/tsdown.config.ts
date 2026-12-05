/** Build the AutoLecture (this computer) plugin's Host and browser entry points. */
import { clientBundle } from '../../client/tsdown.client.ts'

export default clientBundle(import.meta.dirname, ['lib/types/index.js'], { hostPhase: true })
