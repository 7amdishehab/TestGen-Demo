import type { Variants } from 'framer-motion'

export const pageVariants: Variants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 },
}

export const drawerVariants: Variants = {
    initial: { x: '-100%' },
    animate: { x: 0 },
    exit: { x: '-100%' },
}

export const overlayVariants: Variants = {
    initial: { opacity: 0 },
    animate: { opacity: 0.6 },
    exit: { opacity: 0 },
}

export const revealVariants: Variants = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
}

export const cardVariants: Variants = {
    initial: { opacity: 0, y: 12, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -6, scale: 0.98 },
}

export const staggerContainerVariants: Variants = {
    animate: {
        transition: {
            staggerChildren: 0.07,
            delayChildren: 0.05,
        },
    },
}

export const staggerItemVariants: Variants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
}

export const scaleInVariants: Variants = {
    initial: { opacity: 0, scale: 0.94 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.94 },
}

// Smooth easing for page transitions
export const defaultTransition = { duration: 0.28, ease: [0.22, 1, 0.36, 1] }

// Snappier transition for small UI elements
export const fastTransition = { duration: 0.18, ease: [0.22, 1, 0.36, 1] }

export default pageVariants
