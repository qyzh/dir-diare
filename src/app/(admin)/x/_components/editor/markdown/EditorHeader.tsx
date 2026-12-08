import { HugeiconsIcon } from '@hugeicons/react'
import { Image01Icon, ImageUploadIcon } from '@hugeicons/core-free-icons'

const tabBtnClass =
    'cursor-pointer bg-transparent border-0 border-b-2 font-mono text-xs transition-colors duration-150 pointer-coarse:min-h-11'

/** Top bar: tab switcher + image upload. Right slot varies by context. */
export default function EditorHeader({
    tab,
    onTabChange,
    isUploading,
    onUploadOpen,
    onPickerOpen,
    rightSlot,
}: {
    tab: 'write' | 'preview'
    onTabChange: (t: 'write' | 'preview') => void
    isUploading: boolean
    onUploadOpen: () => void
    onPickerOpen?: () => void
    rightSlot?: React.ReactNode
}) {
    return (
        <div className="flex items-center border-b border-line bg-bg">
            {(['write', 'preview'] as const).map((t) => (
                <button
                    key={t}
                    type="button"
                    onClick={() => onTabChange(t)}
                    className={`${tabBtnClass} px-4 py-2 ${tab === t ? 'text-accent border-accent' : 'text-text-dim border-transparent'}`}
                >
                    {t}
                </button>
            ))}
            <button
                type="button"
                onClick={onUploadOpen}
                disabled={isUploading}
                title={isUploading ? 'Uploading...' : 'Upload image'}
                className="flex items-center gap-[5px] cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-2.5 py-2 font-mono text-xs text-text-dim transition-colors duration-150 hover:text-text-mid disabled:opacity-50"
            >
                <HugeiconsIcon icon={ImageUploadIcon} size={13} />
                {isUploading ? 'uploading...' : ''}
            </button>
            {onPickerOpen && (
                <button
                    type="button"
                    onClick={onPickerOpen}
                    title="Select from uploaded images"
                    className="flex items-center gap-[5px] cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-2.5 py-2 font-mono text-xs text-text-dim transition-colors duration-150 hover:text-text-mid"
                >
                    <HugeiconsIcon icon={Image01Icon} size={13} />
                    pick
                </button>
            )}
            {rightSlot}
        </div>
    )
}
