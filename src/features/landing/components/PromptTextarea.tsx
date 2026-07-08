import { useId, type FocusEventHandler } from 'react'
import { cn } from '../../../utils/cn'

type PromptTextareaProps = {
    label: string
    hint?: string
    value: string
    onChange: (value: string) => void
    onBlur?: FocusEventHandler<HTMLTextAreaElement>
    placeholder?: string
    helperText?: string
    className?: string
    error?: string
}

export function PromptTextarea({
    label,
    hint,
    value,
    onChange,
    onBlur,
    placeholder,
    helperText,
    className,
    error,
}: PromptTextareaProps) {
    const id = useId()
    const hintId = helperText ? `${id}-hint` : undefined
    const errorId = error ? `${id}-error` : undefined
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                    <span className="h-5 w-1 rounded-full bg-(--landing-primary)" />
                    <label
                        htmlFor={id}
                        className="text-sm font-medium text-(--landing-text)"
                    >
                        {label}
                    </label>
                </div>
                {hint ? (
                    <span className="text-xs text-(--landing-subtle)">
                        {hint}
                    </span>
                ) : null}
            </div>

            <div
                className={cn(
                    'rounded-xl border bg-(--landing-background)/30 p-3 transition-colors',
                    error
                        ? 'border-red-400/70 focus-within:ring-2 focus-within:ring-red-400/50 focus-within:ring-offset-1 focus-within:ring-offset-(--landing-card)'
                        : 'border-[#2d3547] focus-within:border-(--landing-primary)/50 focus-within:ring-2 focus-within:ring-(--landing-primary)/25 focus-within:ring-offset-1 focus-within:ring-offset-(--landing-card)'
                )}
            >
                <textarea
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    rows={7}
                    onBlur={onBlur}
                    aria-invalid={error ? 'true' : undefined}
                    aria-describedby={describedBy}
                    className="w-full resize-none bg-transparent text-sm text-(--landing-text) placeholder:text-(--landing-subtle) focus-visible:outline-none"
                />

                <div className="mt-2 flex flex-col items-start justify-between border-t border-(--landing-border) pt-2 sm:flex-row sm:items-center">
                    <div
                        id={hintId}
                        className="text-[11px] text-(--landing-subtle)"
                    >
                        {helperText ? helperText : null}
                    </div>
                    <span className="rounded-lg border border-(--landing-border) bg-(--landing-card) px-2 py-1 text-[11px] text-(--landing-subtle)">
                        <span className="me-2 text-(--color-primary)">
                            {value.length}
                        </span>
                        chars
                    </span>
                </div>
            </div>

            {error ? (
                <p id={errorId} className="text-xs text-red-300">
                    {error}
                </p>
            ) : null}
        </div>
    )
}
