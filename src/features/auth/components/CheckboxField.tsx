import type { ComponentPropsWithoutRef, ReactNode } from 'react'

type CheckboxFieldProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'> & {
    id: string
    name: string
    children: ReactNode
}

export function CheckboxField({
    id,
    name,
    children,
    ...props
}: CheckboxFieldProps) {
    return (
        <label
            htmlFor={id}
            className="inline-flex items-start gap-2 text-sm text-(--color-muted)"
        >
            <input
                id={id}
                name={name}
                type="checkbox"
                {...props}
                className="mt-0.5 size-4 rounded border-(--color-border) bg-(--color-input) accent-(--color-primary)"
            />
            <span>{children}</span>
        </label>
    )
}
