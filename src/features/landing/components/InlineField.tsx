import type { FocusEvent, InputHTMLAttributes, ReactNode } from 'react'
import { forwardRef, useId, useState } from 'react'
import { cn } from '../../../utils/cn'

type InlineFieldProps = {
    label: string
    leftIcon?: ReactNode
    rightSlot?: ReactNode
    className?: string
    error?: string
    hint?: string
    /** When true, show the error even if the field wasn't touched (e.g. after form submit) */
    showError?: boolean
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>

export const InlineField = forwardRef<HTMLInputElement, InlineFieldProps>(
    function InlineField(
        {
            label,
            leftIcon,
            rightSlot,
            className,
            error,
            hint,
            showError,
            ...inputProps
        },
        ref
    ) {
        const id = useId()
        const hasLabel = Boolean(label && label.trim().length > 0)
        const hintId = hint ? `${id}-hint` : undefined
        const errorId = error ? `${id}-error` : undefined
        const describedBy =
            [hintId, errorId].filter(Boolean).join(' ') || undefined
        const [touched, setTouched] = useState(false)

        const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
            setTouched(true)
            if (typeof inputProps.onBlur === 'function') inputProps.onBlur(e)
        }

        const showFieldError = Boolean(error && (touched || showError))

        return (
            <div className="flex flex-col gap-2">
                <div
                    className={cn(
                        'flex w-full items-center gap-3 rounded-xl border bg-(--landing-card) px-3 py-2 transition-colors',
                        showFieldError
                            ? 'border-red-400/70 focus-within:ring-2 focus-within:ring-red-400/50 focus-within:ring-offset-1 focus-within:ring-offset-(--landing-card)'
                            : 'border-[#2d3547] focus-within:border-(--landing-primary)/50 focus-within:ring-2 focus-within:ring-(--landing-primary)/30 focus-within:ring-offset-1 focus-within:ring-offset-(--landing-card)',
                        className
                    )}
                >
                    {leftIcon ? (
                        <span
                            className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-(--landing-border) bg-(--landing-background)/40 text-(--landing-muted)"
                            aria-hidden="true"
                        >
                            {leftIcon}
                        </span>
                    ) : null}

                    <div className="flex min-w-0 flex-1 flex-col">
                        {hasLabel ? (
                            <label
                                htmlFor={id}
                                className="mb-0.5 text-[11px] text-(--landing-subtle)"
                            >
                                {label}
                            </label>
                        ) : null}

                        <input
                            ref={ref}
                            id={id}
                            aria-invalid={showFieldError ? 'true' : 'false'}
                            aria-describedby={describedBy}
                            {...inputProps}
                            onBlur={handleBlur}
                            className={cn(
                                'w-full min-w-0 bg-transparent text-xs text-(--landing-text) placeholder:text-(--landing-subtle) focus-visible:outline-none',
                                hasLabel ? 'py-1' : 'py-1.5'
                            )}
                        />
                    </div>

                    {rightSlot ? (
                        <div className="shrink-0">{rightSlot}</div>
                    ) : null}
                </div>

                {hint ? (
                    <p
                        id={hintId}
                        className="text-[11px] text-(--landing-subtle)"
                    >
                        {hint}
                    </p>
                ) : null}

                {showFieldError ? (
                    <p id={errorId} className="text-xs text-red-300">
                        {error}
                    </p>
                ) : null}
            </div>
        )
    }
)
