import type { SelectHTMLAttributes, ReactNode } from 'react'
import { useId } from 'react'
import { LuChevronDown } from 'react-icons/lu'
import { cn } from '../../utils/cn'

export type SelectOption = {
    value: string | number
    label: string
}

export type AppSelectProps = Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    'className'
> & {
    label?: string
    options: SelectOption[]
    placeholder?: string
    error?: string
    hint?: string
    wrapperClassName?: string
    leftSlot?: ReactNode
}

export function AppSelect({
    label,
    options,
    placeholder,
    error,
    hint,
    wrapperClassName,
    leftSlot,
    id: externalId,
    ...selectProps
}: AppSelectProps) {
    const generatedId = useId()
    const id = externalId ?? generatedId
    const hintId = hint ? `${id}-hint` : undefined
    const errorId = error ? `${id}-error` : undefined
    const describedBy =
        [hintId, errorId].filter(Boolean).join(' ') || undefined

    return (
        <div className={cn('flex flex-col gap-2', wrapperClassName)}>
            {label ? (
                <label
                    htmlFor={id}
                    className="text-[11px] font-medium text-(--landing-subtle)"
                >
                    {label}
                </label>
            ) : null}

            <div className="relative">
                {leftSlot ? (
                    <div className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--landing-subtle)">
                        {leftSlot}
                    </div>
                ) : null}

                <select
                    id={id}
                    aria-describedby={describedBy}
                    aria-invalid={error ? 'true' : 'false'}
                    {...selectProps}
                    className={cn(
                        'w-full cursor-pointer appearance-none rounded-xl border bg-(--landing-card) py-2.5 pr-10 text-sm text-(--landing-text) outline-none transition-colors',
                        leftSlot ? 'pl-9' : 'pl-3',
                        error
                            ? 'border-red-400/70 focus:border-red-400/80 focus:ring-2 focus:ring-red-400/30 focus:ring-offset-1 focus:ring-offset-(--landing-card)'
                            : 'border-[#2d3547] hover:border-[#3d4a60] focus:border-(--landing-primary)/50 focus:ring-2 focus:ring-(--landing-primary)/30 focus:ring-offset-1 focus:ring-offset-(--landing-card)',
                        selectProps.disabled && 'cursor-not-allowed opacity-50'
                    )}
                >
                    {placeholder ? (
                        <option value="">{placeholder}</option>
                    ) : null}
                    {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                <LuChevronDown
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-(--landing-subtle)"
                />
            </div>

            {hint ? (
                <p id={hintId} className="text-[11px] text-(--landing-subtle)">
                    {hint}
                </p>
            ) : null}

            {error ? (
                <p id={errorId} className="text-xs text-red-300">
                    {error}
                </p>
            ) : null}
        </div>
    )
}
