'use client'

import { ThemeProvider } from 'next-themes'
import {
    DEFAULT_THEME,
    THEME_IDS,
    THEME_STORAGE_KEY,
} from '@/lib/shared/themes'

export default function Providers({ children }: { children: React.ReactNode }) {
    return (
        <ThemeProvider
            attribute="data-theme"
            themes={THEME_IDS}
            defaultTheme={DEFAULT_THEME}
            enableSystem={false}
            enableColorScheme={false}
            storageKey={THEME_STORAGE_KEY}
        >
            {children}
        </ThemeProvider>
    )
}
