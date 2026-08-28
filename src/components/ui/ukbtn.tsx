import React, { MouseEventHandler } from 'react'

interface UKButtonProps extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onClick'
> {
    variant?: 'primary' | 'secondary' | 'outline' | 'error'
    size?: 'sm' | 'md' | 'lg'
    className?: string
    children: React.ReactNode
    onClick?: MouseEventHandler<HTMLButtonElement>
    type?: 'button' | 'submit' | 'reset'
}

const UKButton: React.FC<UKButtonProps> = ({
    variant = 'primary',
    size = 'md',
    className = '',
    children,
    onClick,
    disabled = false,
    type = 'button',
    ...props
}) => {
    const baseStyles =
        'inline-flex items-center justify-center border cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-40 font-mono tracking-widest uppercase will-change-transform active:scale-[0.98] transition-[background-color,border-color,color,transform,opacity] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]'

    const variants = {
        primary:
            'bg-accent border-accent-strong text-bg hover:bg-accent-strong',
        secondary:
            'bg-bg-card border-line text-text-main hover:bg-bg-hover hover:text-text-bright',
        outline:
            'bg-transparent border-line text-text-dim hover:border-text-muted hover:text-text-main',
        error: 'bg-danger-bg border-danger-line text-danger hover:bg-danger-hover-bg hover:border-danger-hover-line',
    }

    const sizes = {
        sm: 'h-8 min-w-8 px-3 text-[0.65rem]',
        md: 'h-9 px-4 text-xs',
        lg: 'h-11 px-6 text-sm',
    }

    return (
        <button
            type={type}
            className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
            onClick={onClick}
            disabled={disabled}
            {...props}
        >
            {children}
        </button>
    )
}

export default UKButton
