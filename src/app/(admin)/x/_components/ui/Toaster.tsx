'use client'

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import {
    CancelCircleIcon,
    CheckmarkCircle02Icon,
    InformationCircleIcon,
} from '@hugeicons/core-free-icons'

type ToastKind = 'success' | 'danger' | 'info'

interface ToastItem {
    id: number
    kind: ToastKind
    message: string
}

interface ToastContextValue {
    toast: (kind: ToastKind, message: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

/** Access the admin toast system: `const { toast } = useToast()` */
export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext)
    if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
    return ctx
}

const KIND_STYLES: Record<ToastKind, { icon: IconSvgObject; color: string }> = {
    success: { icon: CheckmarkCircle02Icon, color: 'text-success-bright' },
    danger: { icon: CancelCircleIcon, color: 'text-danger' },
    info: { icon: InformationCircleIcon, color: 'text-accent' },
}

export default function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([])
    const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
        new Map()
    )

    useEffect(() => {
        const timers = timersRef.current
        return () => {
            timers.forEach((timer) => clearTimeout(timer))
            timers.clear()
        }
    }, [])

    const dismiss = useCallback((id: number) => {
        setItems((prev) => prev.filter((t) => t.id !== id))
        const timer = timersRef.current.get(id)
        if (timer) {
            clearTimeout(timer)
            timersRef.current.delete(id)
        }
    }, [])

    const toast = useCallback(
        (kind: ToastKind, message: string) => {
            const id = Date.now() + Math.random()
            // keep at most 3 visible — drop oldest
            setItems((prev) => [...prev.slice(-2), { id, kind, message }])
            const timer = setTimeout(() => dismiss(id), 4000)
            timersRef.current.set(id, timer)
        },
        [dismiss]
    )

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            {/* Viewport: top-center on mobile (clear of bottom nav),
                bottom-right on desktop */}
            <div
                aria-live="polite"
                className="pointer-events-none fixed inset-x-0 top-16 z-[200] flex flex-col items-center gap-2 px-4 md:inset-x-auto md:bottom-6 md:right-6 md:top-auto md:items-end"
            >
                {items.map((item) => {
                    const { icon: Icon, color } = KIND_STYLES[item.kind]
                    const isSuccess = item.kind === 'success'
                    return (
                        <div
                            key={item.id}
                            role="status"
                            className="t-toast is-open pointer-events-auto flex w-full max-w-sm items-start gap-2.5 border border-line bg-bg-card px-4 py-3 shadow-lg shadow-black/30 md:w-auto"
                        >
                            {isSuccess ? (
                                <span
                                    className="t-success-check mt-px shrink-0"
                                    data-state="in"
                                    aria-hidden="true"
                                >
                                    <svg
                                        width="15"
                                        height="15"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.75"
                                        className={color}
                                    >
                                        <path
                                            d="M20 6L9 17l-5-5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </span>
                            ) : (
                                <HugeiconsIcon
                                    icon={Icon}
                                    size={15}
                                    className={`${color} mt-px shrink-0`}
                                />
                            )}
                            <p className="min-w-0 flex-1 break-words font-mono text-xs leading-relaxed text-text-main">
                                {item.message}
                            </p>
                            <button
                                type="button"
                                onClick={() => dismiss(item.id)}
                                aria-label="Dismiss notification"
                                className="-m-1 shrink-0 cursor-pointer p-1 text-text-dim transition-colors duration-[var(--duration-quick)] ease-[var(--ease-smooth-out)] hover:text-text-main"
                            >
                                <HugeiconsIcon
                                    icon={CancelCircleIcon}
                                    size={13}
                                />
                            </button>
                        </div>
                    )
                })}
            </div>
        </ToastContext.Provider>
    )
}
