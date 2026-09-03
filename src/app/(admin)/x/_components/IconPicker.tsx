'use client'

import { icons } from 'lucide-react'
import { labelClassName } from './formStyles'

const ICON_LIST = [
    'Code',
    'BookOpen',
    'Pen',
    'FileText',
    'Camera',
    'Music',
    'Globe',
    'Tag',
    'Layers',
    'Terminal',
    'Coffee',
    'Heart',
    'Star',
    'Zap',
    'Package',
    'Cpu',
    'Database',
    'Layout',
    'Image',
    'Video',
    'Mic',
    'Headphones',
    'Map',
    'Compass',
    'Feather',
    'Box',
    'Grid',
    'Hash',
    'Link',
    'Settings',
    'Eye',
    'Archive',
    'Folder',
    'Clock',
    'Calendar',
    'Lightbulb',
    'Flame',
    'Leaf',
    'Palette',
    'Wrench',
] as const

interface IconPickerProps {
    selected: string
    onChange: (icon: string) => void
}

export default function IconPicker({ selected, onChange }: IconPickerProps) {
    return (
        <div>
            <label className={labelClassName}>Icon</label>
            <div className="flex flex-wrap gap-1.5 mt-1 max-h-[200px] overflow-y-auto border border-line bg-bg p-3">
                {ICON_LIST.map((name) => {
                    const Icon = icons[name as keyof typeof icons]
                    const active = selected === name
                    return (
                        <button
                            key={name}
                            type="button"
                            title={name}
                            onClick={() => onChange(active ? '' : name)}
                            className={`flex min-w-[52px] flex-col items-center gap-1 px-2 py-1.5 border transition-colors ${
                                active
                                    ? 'bg-bg-hover text-accent border-accent'
                                    : 'bg-bg text-text-muted border-line hover:text-text-main hover:border-text-dim'
                            }`}
                        >
                            {Icon && <Icon size={16} />}
                            <span className="font-mono text-[9px] leading-none">
                                {name}
                            </span>
                        </button>
                    )
                })}
            </div>
            {selected && (
                <p className="mt-1.5 text-[11px] text-text-dim font-mono">
                    selected: {selected}
                </p>
            )}
        </div>
    )
}
