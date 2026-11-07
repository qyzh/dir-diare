/**
 * Browser calls to a Post's kudos endpoint. Every call resolves to what
 * happened, never throws: the button only needs to know whether to keep its
 * optimistic state, roll back, or roll back and cool down.
 */
export type KudosResult =
    | { kind: 'ok'; kudos: number; sent: boolean }
    | { kind: 'rate-limited' }
    | { kind: 'failed' }

type Fetch = (input: string, init?: RequestInit) => Promise<Response>

const kudosPath = (slug: string) =>
    `/api/posts/${encodeURIComponent(slug)}/kudos`

async function call(
    slug: string,
    init: RequestInit | undefined,
    fetchImpl: Fetch
): Promise<KudosResult> {
    try {
        const res = await fetchImpl(kudosPath(slug), init)
        if (res.status === 429) return { kind: 'rate-limited' }
        if (!res.ok) return { kind: 'failed' }
        const data = (await res.json()) as { kudos?: unknown; sent?: unknown }
        return {
            kind: 'ok',
            kudos: typeof data.kudos === 'number' ? data.kudos : 0,
            sent: Boolean(data.sent),
        }
    } catch {
        return { kind: 'failed' }
    }
}

/** The count and whether this reader has given kudos. */
export function fetchKudos(slug: string, fetchImpl: Fetch = fetch) {
    return call(slug, undefined, fetchImpl)
}

/** Gives kudos, or takes it back when already given. */
export function sendKudosToggle(slug: string, fetchImpl: Fetch = fetch) {
    return call(slug, { method: 'POST' }, fetchImpl)
}
