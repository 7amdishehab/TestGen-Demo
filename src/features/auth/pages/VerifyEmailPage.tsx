import { useId, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FiMail } from 'react-icons/fi'
import { ROUTES } from '../../../constants/routes'
import { authApi } from '../../../lib/apiClient'
import { Toast } from '../../../components/ui/Toast'
import { AuthCard } from '../components/AuthCard'
import { InputField } from '../components/InputField'
import { PrimaryButton } from '../components/PrimaryButton'

type FormErrors = {
    email?: string
    verificationCode?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function VerifyEmailPage() {
    const emailId = useId()
    const codeId = useId()
    const navigate = useNavigate()
    const location = useLocation()
    const prefillEmail = (location.state as { email?: string })?.email ?? ''

    const [email, setEmail] = useState(prefillEmail)
    const [verificationCode, setVerificationCode] = useState('')
    const [errors, setErrors] = useState<FormErrors>({})
    const [message, setMessage] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [isVerifying, setIsVerifying] = useState(false)

    async function handleVerifyEmail() {
        const nextErrors: FormErrors = {}
        if (!emailPattern.test(email)) nextErrors.email = 'Enter a valid email'
        if (!verificationCode.trim())
            nextErrors.verificationCode = 'Verification code is required'
        setErrors(nextErrors)
        if (Object.keys(nextErrors).length > 0) return

        setIsVerifying(true)
        setError(null)
        setMessage(null)
        try {
            const result = await authApi.verifyEmail({
                email,
                code: verificationCode.trim(),
            })
            setMessage(result || 'Email verified successfully')
            // After verification, navigate to sign in
            setTimeout(() => navigate(ROUTES.signIn), 1200)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to verify')
        } finally {
            setIsVerifying(false)
        }
    }

    async function handleResend() {
        if (!emailPattern.test(email)) {
            setErrors({ email: 'Enter a valid email to resend code' })
            return
        }
        setIsVerifying(true)
        setError(null)
        setMessage(null)
        try {
            const result = await authApi.resendVerificationCode({ email })
            setMessage(result || 'Verification code sent successfully')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to resend')
        } finally {
            setIsVerifying(false)
        }
    }

    return (
        <AuthCard
            ariaLabel="Verify email"
            title="Verify your email"
            subtitle="Enter the verification code sent to your email"
            footer={
                <>
                    Already verified?{' '}
                    <Link
                        to={ROUTES.signIn}
                        className="font-bold text-(--color-primary)"
                    >
                        Sign In
                    </Link>
                </>
            }
        >
            <div className="flex flex-col gap-5">
                <InputField
                    id={emailId}
                    name="email"
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="name@gmail.com"
                    required
                    icon={<FiMail size={18} />}
                    error={errors.email}
                />

                <InputField
                    id={codeId}
                    name="verificationCode"
                    label="Verification Code"
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    autoComplete="one-time-code"
                    placeholder="Enter code"
                    error={errors.verificationCode}
                />

                {message ? <Toast variant="success">{message}</Toast> : null}
                {error ? <Toast variant="error">{error}</Toast> : null}

                <div className="flex items-center gap-3">
                    <PrimaryButton
                        type="button"
                        onClick={() => void handleVerifyEmail()}
                        disabled={isVerifying}
                    >
                        {isVerifying ? 'Verifying...' : 'Verify Email'}
                    </PrimaryButton>
                    <button
                        type="button"
                        className="text-xs font-medium text-(--color-primary) hover:underline"
                        onClick={() => void handleResend()}
                        disabled={isVerifying}
                    >
                        Resend code
                    </button>
                </div>
            </div>
        </AuthCard>
    )
}
