'use client'

import { useEffect, useState } from 'react'

/** False on the server and the first client render; portals wait for true. */
export function useMounted(): boolean {
    const [mounted, setMounted] = useState(false)
    useEffect(() => setMounted(true), [])
    return mounted
}
