import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { cn } from '../../../../../utils/cn'

type SidebarNavItemProps = {
    to: string
    icon: ReactNode
    label: string
    onNavigate?: () => void
}

export function SidebarNavItem({
    to,
    icon,
    label,
    onNavigate,
}: SidebarNavItemProps) {
    return (
        <NavLink
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
                cn(
                    'group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm transition-all duration-150',
                    isActive
                        ? 'bg-(--landing-primary)/10 text-(--landing-text) font-semibold'
                        : 'text-(--landing-muted) hover:bg-(--landing-card) hover:text-(--landing-text) font-medium'
                )
            }
        >
            {({ isActive }) => (
                <>
                    {/* Active indicator bar */}
                    {isActive ? (
                        <span
                            className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-(--landing-primary)"
                            aria-hidden="true"
                        />
                    ) : null}
                    <span
                        className={cn(
                            'transition-colors',
                            isActive
                                ? 'text-(--landing-primary)'
                                : 'text-(--landing-subtle) group-hover:text-(--landing-muted)'
                        )}
                        aria-hidden="true"
                    >
                        {icon}
                    </span>
                    <span>{label}</span>
                </>
            )}
        </NavLink>
    )
}
