import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiArrowLeft, FiMail } from 'react-icons/fi'
import { ROUTES } from '../../../constants/routes'
import { authApi } from '../../../lib/apiClient'
import { Toast } from '../../../components/ui/Toast'
import { AuthCard } from '../components/AuthCard'
import { InputField } from '../components/InputField'
import { PrimaryButton } from '../components/PrimaryButton'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ForgotPasswordPage() {
    const emailId = useId()
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [message, setMessage] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!emailPattern.test(email)) {
            setError('Enter a valid email address')
            return
        }

        setIsLoading(true)
        setError(null)
        setMessage(null)
        try {
            const result = await authApi.forgotPassword({ email })
            setMessage(result || 'Password reset code sent successfully')
            window.setTimeout(
                () =>
                    navigate(
                        `${ROUTES.resetPassword}?email=${encodeURIComponent(email)}`
                    ),
                800
            )
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to send reset instructions'
            )
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AuthCard
            ariaLabel="Forgot password"
            title="Forgot Password?"
            subtitle="No worries! Enter your email below and we'll send you instructions to reset your password."
            footer={
                <Link
                    to={ROUTES.signIn}
                    className="inline-flex items-center justify-center gap-2 text-sm text-(--color-muted) hover:text-(--color-text) focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                >
                    <FiArrowLeft size={16} aria-hidden="true" />
                    Back to Login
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

                {message ? <Toast variant="success">{message}</Toast> : null}
                {error ? <Toast variant="error">{error}</Toast> : null}

                <PrimaryButton type="submit" disabled={isLoading}>
                    {isLoading ? 'Sending...' : 'Send Reset Code'}
                </PrimaryButton>
            </form>
        </AuthCard>
    )
}
