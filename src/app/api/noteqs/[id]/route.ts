import { itemRoute } from '@/lib/server/http/content-api'
import { noteKind } from '@/lib/server/content/notes'

export const { GET, PUT, DELETE } = itemRoute(noteKind)
