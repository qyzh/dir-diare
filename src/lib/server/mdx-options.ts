import 'server-only'

import { mdxOptionsWithImageMeta } from '../shared/mdx'
import { getImageMeta } from './storage/images'

/** Published rendering and the editor preview both compile with this. */
export const serverMdxOptions = mdxOptionsWithImageMeta(getImageMeta)
