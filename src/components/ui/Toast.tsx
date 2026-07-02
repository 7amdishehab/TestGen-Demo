import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { cn } from '../../utils/cn'
import {
    LuCircleCheck,
    LuCircleX,
    LuLoader,
    LuTriangleAlert,
    LuX,
} from 'react-icons/lu'

export type ToastVariant = 'success' | 'error' | 'loading' | 'warning'

type ToastProps = {
    variant: ToastVariant
    children: ReactNode
    className?: string
    /** Auto-dismiss after this many milliseconds (0 = never) */
    autoDismiss?: number
    onDismiss?: () => void
}

const variantConfig: Record<
    ToastVariant,
    { classes: string; Icon: React.ElementType; spin?: boolean }
> = {
    success: {
        classes:
            'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
        Icon: LuCircleCheck,
    },
    error: {
        classes: 'border-red-500/30 bg-red-500/10 text-red-200',
        Icon: LuCircleX,
    },
    warning: {
        classes: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-200',
        Icon: LuTriangleAlert,
    },
    loading: {
        classes:
            'border-(--landing-border) bg-(--landing-card) text-(--landing-muted)',
        Icon: LuLoader,
        spin: true,
    },
}

export function Toast({
    variant,
    children,
    className,
    autoDismiss = 0,
    onDismiss,
}: ToastProps) {
    const [visible, setVisible] = useState(true)
    const { classes, Icon, spin } = variantConfig[variant]

    useEffect(() => {
        if (!autoDismiss) return
        const timer = window.setTimeout(() => {
            setVisible(false)
            onDismiss?.()
        }, autoDismiss)
        return () => window.clearTimeout(timer)
    }, [autoDismiss, onDismiss])

    if (!visible) return null

    return (
        <div
            role={variant === 'error' ? 'alert' : 'status'}
            aria-live={variant === 'error' ? 'assertive' : 'polite'}
            className={cn(
                'flex items-start gap-3 rounded-[12px] border px-4 py-3 text-sm font-medium',
                'animate-in fade-in slide-in-from-top-1 duration-200',
                classes,
                className
            )}
        >
            <Icon
                size={16}
                aria-hidden="true"
                className={cn('mt-0.5 shrink-0', spin && 'animate-spin')}
            />
            <span className="min-w-0 flex-1 leading-snug">{children}</span>
            {onDismiss ? (
                <button
                    type="button"
                    aria-label="Dismiss"
                    className="shrink-0 opacity-60 hover:opacity-100 focus-visible:outline-none"
                    onClick={() => {
                        setVisible(false)
                        onDismiss()
                    }}
                >
                    <LuX size={14} />
                </button>
            ) : null}
        </div>
    )
}
