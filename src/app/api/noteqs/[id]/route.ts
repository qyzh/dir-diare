import { itemRoute } from '@/lib/content-api'
import { noteKind } from '@/lib/noteq'

export const { GET, PUT, DELETE } = itemRoute(noteKind)
