import {
    BadgeAlert,
    AlertTriangle,
    XCircle,
    CheckCircle,
    Flame,
    type LucideIcon,
} from 'lucide-react'

type CalloutType = 'info' | 'warning' | 'error' | 'success' | 'important'

interface UKCalloutProps {
    type?: CalloutType
    children: React.ReactNode
    className?: string
}

interface CalloutConfig {
    icon: LucideIcon
    bgColor: string
    borderColor: string
    iconColor: string
    textColor: string
}

const calloutConfig: Record<CalloutType, CalloutConfig> = {
    info: {
        icon: BadgeAlert,
        bgColor: 'bg-[var(--bg-card)]',
        borderColor: 'border-[var(--line)]',
        iconColor: 'text-[var(--text-mid)]',
        textColor: 'text-[var(--text-main)]',
    },
    warning: {
        icon: AlertTriangle,
        bgColor: 'bg-[var(--bg-card)]',
        borderColor: 'border-[var(--line)]',
        iconColor: 'text-[#d7ba6d]',
        textColor: 'text-[var(--text-main)]',
    },
    error: {
        icon: XCircle,
        bgColor: 'bg-[var(--bg-card)]',
        borderColor: 'border-[var(--line)]',
        iconColor: 'text-[#b05a48]',
        textColor: 'text-[var(--text-main)]',
    },
    success: {
        icon: CheckCircle,
        bgColor: 'bg-[var(--bg-card)]',
        borderColor: 'border-[var(--line)]',
        iconColor: 'text-[#798771]',
        textColor: 'text-[var(--text-main)]',
    },
    important: {
        icon: Flame,
        bgColor: 'bg-[var(--bg-card)]',
        borderColor: 'border-[var(--text-muted)]',
        iconColor: 'text-[var(--text-bright)]',
        textColor: 'text-[var(--text-bright)]',
    },
}

export default function UKCallout({
    type = 'info',
    children,
    className = '',
}: UKCalloutProps) {
    const {
        icon: Icon,
        bgColor,
        borderColor,
        iconColor,
        textColor,
    } = calloutConfig[type]

    return (
        <div
            className={`my-6 flex border-l-2 border-y border-r ${borderColor} ${bgColor} rounded-sm ${className}`}
            style={{ 
                fontFamily: 'var(--font-body)',
            }}
        >
            <div className={`flex items-start px-4 py-4 border-r border-[var(--line)] bg-[rgba(10,8,5,0.2)]`}>
                <Icon className={`w-5 h-5 shrink-0 ${iconColor} mt-[2px]`} />
            </div>
            <div
                className={`flex-1 text-[0.925rem] leading-relaxed px-5 py-4 ${textColor}`}
            >
                {children}
            </div>
        </div>
    )
}
