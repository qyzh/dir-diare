import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement as IconSvgObject } from '@hugeicons/react'
import {
    InformationCircleIcon,
    Alert02Icon,
    Cancel01Icon,
    Tick01Icon,
    FireIcon,
} from '@hugeicons/core-free-icons'

type CalloutType = 'info' | 'warning' | 'error' | 'success' | 'important'

interface UKCalloutProps {
    type?: CalloutType
    children: React.ReactNode
    className?: string
}

interface CalloutConfig {
    icon: IconSvgObject
    bgColor: string
    borderColor: string
    iconColor: string
    textColor: string
}

const calloutConfig: Record<CalloutType, CalloutConfig> = {
    info: {
        icon: InformationCircleIcon,
        bgColor: 'bg-bg-card',
        borderColor: 'border-line',
        iconColor: 'text-text-mid',
        textColor: 'text-text-main',
    },
    warning: {
        icon: Alert02Icon,
        bgColor: 'bg-bg-card',
        borderColor: 'border-line',
        iconColor: 'text-accent',
        textColor: 'text-text-main',
    },
    error: {
        icon: Cancel01Icon,
        bgColor: 'bg-bg-card',
        borderColor: 'border-line',
        iconColor: 'text-[#b05a48]',
        textColor: 'text-text-main',
    },
    success: {
        icon: Tick01Icon,
        bgColor: 'bg-bg-card',
        borderColor: 'border-line',
        iconColor: 'text-[#798771]',
        textColor: 'text-text-main',
    },
    important: {
        icon: FireIcon,
        bgColor: 'bg-bg-card',
        borderColor: 'border-text-muted',
        iconColor: 'text-text-bright',
        textColor: 'text-text-bright',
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
            className={`my-6 flex border-l-2 border-y border-r ${borderColor} ${bgColor} rounded-sm font-body ${className}`}
        >
            <div
                className={`flex items-start px-4 py-4 border-r border-line bg-[rgba(10,8,5,0.2)]`}
            >
                <HugeiconsIcon
                    icon={Icon}
                    size={20}
                    className={`shrink-0 ${iconColor} mt-[2px]`}
                />
            </div>
            <div
                className={`flex-1 text-[0.925rem] leading-relaxed px-5 py-4 ${textColor}`}
            >
                {children}
            </div>
        </div>
    )
}
