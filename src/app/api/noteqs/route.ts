import { collectionRoute } from '@/lib/content-api'
import { noteKind } from '@/lib/noteq'

export const { GET, POST } = collectionRoute(noteKind)
