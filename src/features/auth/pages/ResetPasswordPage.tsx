import { useId, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FiArrowLeft, FiCheckCircle, FiMail } from 'react-icons/fi'
import { ROUTES } from '../../../constants/routes'
import { authApi } from '../../../lib/apiClient'
import { Toast } from '../../../components/ui/Toast'
import { AuthCard } from '../components/AuthCard'
import { InputField } from '../components/InputField'
import { PasswordField } from '../components/PasswordField'
import { PrimaryButton } from '../components/PrimaryButton'

export function ResetPasswordPage() {
    const emailId = useId()
    const codeId = useId()
    const newPasswordId = useId()
    const confirmPasswordId = useId()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const [email, setEmail] = useState(searchParams.get('email') ?? '')
    const [code, setCode] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [message, setMessage] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!email.trim()) {
            setError('Email is required')
            return
        }
        if (!code.trim()) {
            setError('Reset code is required')
            return
        }
        if (newPassword.length < 8) {
            setError('Password must be at least 8 characters')
            return
        }
        if (newPassword !== confirmPassword) {
            setError('Passwords must match')
            return
        }

        setIsLoading(true)
        setError(null)
        setMessage(null)
        try {
            const result = await authApi.resetPassword({
                email,
                code: code.trim(),
                newPassword,
            })
            setMessage(result || 'Password reset successfully')
            window.setTimeout(() => navigate(ROUTES.signIn), 1000)
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Unable to reset password'
            )
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AuthCard
            ariaLabel="Reset password"
            title="Create New Password"
            subtitle="Your new password must be different from previously used passwords to ensure account security."
            footer={
                <Link
                    to={ROUTES.signIn}
                    className="inline-flex items-center justify-center gap-2 text-sm text-(--color-muted) hover:text-(--color-text) focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                >
                    <FiArrowLeft size={16} aria-hidden="true" />
                    Back to Sign In
                </Link>
            }
        >
            <form className="flex flex-col gap-7" onSubmit={onSubmit}>
                <InputField
                    id={emailId}
                    name="email"
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    placeholder="name@gmail.com"
                    required
                    icon={<FiMail size={18} />}
                />

                <InputField
                    id={codeId}
                    name="code"
                    label="Reset Code"
                    type="text"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    autoComplete="one-time-code"
                    placeholder="Enter email code"
                    required
                />

                <PasswordField
                    id={newPasswordId}
                    name="newPassword"
                    label="New Password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    placeholder="Enter at least 8 characters"
                    required
                />

                <PasswordField
                    id={confirmPasswordId}
                    name="confirmNewPassword"
                    label="Confirm New Password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    placeholder="Repeat your new password"
                    required
                />

                <section className="flex flex-col gap-3 rounded-[10px] border border-(--color-border) bg-(--color-input) p-4">
                    <p className="text-xs font-semibold tracking-wide text-(--color-muted)">
                        SECURITY CHECK
                    </p>

                    <div className="grid grid-cols-1 gap-2 text-xs text-(--color-muted) sm:grid-cols-2">
                        <div className="inline-flex items-center gap-2">
                            <FiCheckCircle size={14} aria-hidden="true" />
                            8+ characters
                        </div>
                        <div className="inline-flex items-center gap-2">
                            <FiCheckCircle size={14} aria-hidden="true" />
                            Special character
                        </div>
                        <div className="inline-flex items-center gap-2">
                            <FiCheckCircle size={14} aria-hidden="true" />
                            One uppercase
                        </div>
                        <div className="inline-flex items-center gap-2">
                            <FiCheckCircle size={14} aria-hidden="true" />
                            One number
                        </div>
                    </div>
                </section>

                {message ? <Toast variant="success">{message}</Toast> : null}
                {error ? <Toast variant="error">{error}</Toast> : null}

                <PrimaryButton type="submit" disabled={isLoading}>
                    {isLoading ? 'Resetting...' : 'Reset Password'}
                </PrimaryButton>
            </form>
        </AuthCard>
    )
}
