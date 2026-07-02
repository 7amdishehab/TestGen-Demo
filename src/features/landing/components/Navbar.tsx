import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { revealVariants, defaultTransition } from '../../../lib/motionVariants'
import { ROUTES } from '../../../constants/routes'
import { Button } from './Button'
import { Container } from './Container'
import Logo from './Logo'
import { useAuth } from '../../../hooks/useAuth'
import { LuChevronDown, LuMenu, LuUser, LuX } from 'react-icons/lu'
import { LuLogOut } from 'react-icons/lu'

const dropdownVariants = {
    initial: { opacity: 0, y: -6, scale: 0.97 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -6, scale: 0.97 },
}

export function Navbar() {
    const [mobileOpen, setMobileOpen] = useState(false)
    const [profileOpen, setProfileOpen] = useState(false)
    const shouldReduceMotion = useReducedMotion()
    const { user, logout } = useAuth()
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const navigate = useNavigate()
    const dropdownRef = useRef<HTMLDivElement>(null)

    const displayName = user?.username ?? user?.email ?? 'Account'
    const shortName =
        user?.username ??
        user?.email?.split('@')[0] ??
        'Account'

    // Close dropdown on outside click
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setProfileOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    async function handleLogout() {
        if (isLoggingOut) return
        setProfileOpen(false)
        setIsLoggingOut(true)
        try {
            await logout()
        } finally {
            setIsLoggingOut(false)
        }
    }

    function handleGoToProfile() {
        setProfileOpen(false)
        navigate(ROUTES.userProfile)
    }

    return (
        <motion.header
            variants={revealVariants}
            initial={shouldReduceMotion ? undefined : 'initial'}
            animate={shouldReduceMotion ? undefined : 'animate'}
            transition={{ ...defaultTransition, duration: 0.45 }}
            className="fixed inset-x-0 top-0 z-50 border-b border-(--landing-border) bg-(--landing-navbar-bg) backdrop-blur"
        >
            <Container className="flex h-16 items-center justify-between gap-6">
                <Link
                    to={ROUTES.home}
                    className="inline-flex items-center gap-2 text-lg font-semibold text-(--landing-text)"
                    onClick={() => setMobileOpen(false)}
                >
                    <Logo />
                    TestGen
                </Link>

                <nav className="hidden items-center gap-6 text-sm md:flex">
                    <NavLink
                        to={ROUTES.home}
                        end
                        className={({ isActive }) =>
                            isActive
                                ? 'text-(--landing-primary)'
                                : 'text-(--landing-muted) hover:text-(--landing-text)'
                        }
                    >
                        Home
                    </NavLink>
                    <NavLink
                        to={ROUTES.howItWorks}
                        className={({ isActive }) =>
                            isActive
                                ? 'text-(--landing-primary)'
                                : 'text-(--landing-muted) hover:text-(--landing-text)'
                        }
                    >
                        How It Works
                    </NavLink>
                    <NavLink
                        to={ROUTES.dashboard}
                        className={({ isActive }) =>
                            isActive
                                ? 'text-(--landing-primary)'
                                : 'text-(--landing-muted) hover:text-(--landing-text)'
                        }
                    >
                        Dashboard
                    </NavLink>
                </nav>

                <div className="flex items-center gap-4">
                    {user ? (
                        /* Profile dropdown */
                        <div ref={dropdownRef} className="relative hidden md:block">
                            <button
                                type="button"
                                className="flex items-center gap-2 rounded-xl border border-(--landing-border) bg-(--landing-card) px-3 py-2 text-sm text-(--landing-muted) transition-colors hover:border-(--landing-primary)/40 hover:text-(--landing-text) focus-visible:ring-2 focus-visible:ring-(--landing-primary) focus-visible:outline-none"
                                onClick={() => setProfileOpen((v) => !v)}
                                aria-haspopup="true"
                                aria-expanded={profileOpen}
                                aria-label="Open profile menu"
                            >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-(--landing-primary)/15 text-xs font-semibold text-(--landing-primary)">
                                    {shortName.slice(0, 1).toUpperCase()}
                                </span>
                                <span className="max-w-[120px] truncate font-medium">
                                    {shortName}
                                </span>
                                <LuChevronDown
                                    size={14}
                                    className={`shrink-0 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>

                            <AnimatePresence>
                                {profileOpen && (
                                    <motion.div
                                        variants={
                                            shouldReduceMotion
                                                ? undefined
                                                : dropdownVariants
                                        }
                                        initial="initial"
                                        animate="animate"
                                        exit="exit"
                                        transition={{ duration: 0.16, ease: 'easeOut' }}
                                        className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-(--landing-border) bg-(--landing-card) shadow-xl"
                                        role="menu"
                                    >
                                        {/* User info header */}
                                        <div className="border-b border-(--landing-border) px-4 py-3">
                                            <div className="truncate text-xs font-semibold text-(--landing-text)">
                                                {displayName}
                                            </div>
                                            {user.username && user.email && (
                                                <div className="mt-0.5 truncate text-[11px] text-(--landing-subtle)">
                                                    {user.email}
                                                </div>
                                            )}
                                        </div>

                                        {/* Actions */}
                                        <div className="p-1">
                                            <button
                                                type="button"
                                                role="menuitem"
                                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-(--landing-muted) transition-colors hover:bg-(--landing-background)/50 hover:text-(--landing-text)"
                                                onClick={handleGoToProfile}
                                            >
                                                <LuUser
                                                    size={15}
                                                    aria-hidden="true"
                                                />
                                                Profile
                                            </button>
                                            <button
                                                type="button"
                                                role="menuitem"
                                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
                                                onClick={() => void handleLogout()}
                                                disabled={isLoggingOut}
                                            >
                                                <LuLogOut
                                                    size={15}
                                                    aria-hidden="true"
                                                />
                                                {isLoggingOut
                                                    ? 'Signing out…'
                                                    : 'Logout'}
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <Link
                            to={ROUTES.signIn}
                            className="hidden text-(--landing-muted) hover:text-(--landing-text) md:block"
                        >
                            Login
                        </Link>
                    )}

                    <Button
                        as="link"
                        to={ROUTES.signUp}
                        variant="primary"
                        size="sm"
                    >
                        Get Started
                    </Button>

                    <button
                        type="button"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-(--landing-border) bg-(--landing-card) text-(--landing-muted) transition-colors hover:text-(--landing-text) focus-visible:ring-2 focus-visible:ring-(--landing-primary) focus-visible:outline-none md:hidden"
                        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                        onClick={() => setMobileOpen((v) => !v)}
                    >
                        {mobileOpen ? (
                            <LuX size={18} aria-hidden="true" />
                        ) : (
                            <LuMenu size={18} aria-hidden="true" />
                        )}
                    </button>
                </div>
            </Container>

            <AnimatePresence>
                {mobileOpen ? (
                    <motion.div
                        variants={revealVariants}
                        initial={shouldReduceMotion ? undefined : 'initial'}
                        animate={shouldReduceMotion ? undefined : 'animate'}
                        exit={shouldReduceMotion ? undefined : 'initial'}
                        transition={{
                            ...defaultTransition,
                            duration: 0.3,
                            delay: 0,
                        }}
                        className="border-t border-(--landing-border) bg-(--landing-navbar-bg) backdrop-blur md:hidden"
                    >
                        <Container className="flex flex-col gap-4 py-4">
                            <nav className="flex flex-col gap-5 text-sm">
                                <NavLink
                                    to={ROUTES.home}
                                    end
                                    onClick={() => setMobileOpen(false)}
                                    className={({ isActive }) =>
                                        isActive
                                            ? 'text-(--landing-primary)'
                                            : 'text-(--landing-muted) hover:text-(--landing-text)'
                                    }
                                >
                                    Home
                                </NavLink>
                                <NavLink
                                    to={ROUTES.howItWorks}
                                    onClick={() => setMobileOpen(false)}
                                    className={({ isActive }) =>
                                        isActive
                                            ? 'text-(--landing-primary)'
                                            : 'text-(--landing-muted) hover:text-(--landing-text)'
                                    }
                                >
                                    How It Works
                                </NavLink>
                                <NavLink
                                    to={ROUTES.dashboard}
                                    onClick={() => setMobileOpen(false)}
                                    className={({ isActive }) =>
                                        isActive
                                            ? 'text-(--landing-primary)'
                                            : 'text-(--landing-muted) hover:text-(--landing-text)'
                                    }
                                >
                                    Dashboard
                                </NavLink>
                            </nav>

                            <div className="flex flex-col gap-3">
                                {user ? (
                                    <>
                                        <button
                                            type="button"
                                            className="flex-1 rounded-[10px] border border-(--landing-border) bg-(--landing-card) px-3 py-2 text-center text-sm text-(--landing-muted) transition-colors hover:text-(--landing-text)"
                                            onClick={() => {
                                                setMobileOpen(false)
                                                navigate(ROUTES.userProfile)
                                            }}
                                        >
                                            Profile
                                        </button>
                                        <button
                                            type="button"
                                            className="flex-1 rounded-[10px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-center text-sm text-red-400 transition-colors hover:text-red-300"
                                            onClick={() => void handleLogout()}
                                            disabled={isLoggingOut}
                                        >
                                            {isLoggingOut ? 'Signing out…' : 'Logout'}
                                        </button>
                                    </>
                                ) : (
                                    <Button
                                        as="link"
                                        to={ROUTES.signIn}
                                        variant="secondary"
                                        size="sm"
                                        className="flex-1"
                                    >
                                        Login
                                    </Button>
                                )}
                                <Button
                                    as="link"
                                    to={ROUTES.signUp}
                                    variant="primary"
                                    size="sm"
                                    className="flex-1"
                                >
                                    Get Started
                                </Button>
                            </div>
                        </Container>
                    </motion.div>
                ) : null}
            </AnimatePresence>
        </motion.header>
    )
}
