import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { LuTriangleAlert } from 'react-icons/lu'

type ConfirmDialogProps = {
    open: boolean
    title: string
    description?: string
    confirmLabel?: string
    cancelLabel?: string
    variant?: 'danger' | 'warning'
    icon?: ReactNode
    onConfirm: () => void
    onCancel: () => void
}

export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    icon,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    // Close on Escape key
    useEffect(() => {
        if (!open) return
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') onCancel()
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [open, onCancel])

    const confirmClasses =
        variant === 'danger'
            ? 'bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20'
            : 'bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 hover:bg-yellow-500/20'

    return (
        <AnimatePresence>
            {open ? (
                <>
                    {/* Backdrop */}
                    <motion.div
                        key="backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
                        onClick={onCancel}
                        aria-hidden="true"
                    />

                    {/* Dialog */}
                    <motion.div
                        key="dialog"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="confirm-dialog-title"
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="fixed inset-0 z-50 flex items-center justify-center px-4"
                    >
                        <div className="w-full max-w-sm rounded-2xl border border-(--landing-border) bg-(--landing-card) p-6 shadow-2xl">
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-400">
                                        {icon ?? <LuTriangleAlert size={18} aria-hidden="true" />}
                                    </div>
                                    <h2
                                        id="confirm-dialog-title"
                                        className="text-sm font-semibold text-(--landing-text)"
                                    >
                                        {title}
                                    </h2>
                                </div>

                                {description ? (
                                    <p className="text-xs leading-relaxed text-(--landing-muted)">
                                        {description}
                                    </p>
                                ) : null}

                                <div className="flex items-center justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        className="rounded-[8px] border border-(--landing-border) bg-(--landing-card) px-4 py-2 text-sm font-medium text-(--landing-muted) transition-colors hover:bg-(--landing-background)/30 hover:text-(--landing-text) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--landing-primary)"
                                        onClick={onCancel}
                                        autoFocus
                                    >
                                        {cancelLabel}
                                    </button>
                                    <button
                                        type="button"
                                        className={`rounded-[8px] px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 ${confirmClasses}`}
                                        onClick={onConfirm}
                                    >
                                        {confirmLabel}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            ) : null}
        </AnimatePresence>
    )
}
