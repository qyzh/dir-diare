import { collectionRoute } from '@/lib/server/http/content-api'
import { noteKind } from '@/lib/server/content/notes'

export const { GET, POST } = collectionRoute(noteKind)
