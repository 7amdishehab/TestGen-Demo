import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiMail } from 'react-icons/fi'
import { ROUTES } from '../../../constants/routes'
import { authApi } from '../../../lib/apiClient'
import { useAuth } from '../../../hooks/useAuth'
import { Toast } from '../../../components/ui/Toast'
import { AuthCard } from '../components/AuthCard'
import { CheckboxField } from '../components/CheckboxField'
import { InputField } from '../components/InputField'
import { PasswordField } from '../components/PasswordField'
import { PrimaryButton } from '../components/PrimaryButton'

type FormErrors = {
    email?: string
    password?: string
    verificationCode?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DEMO_EMAIL = 'hamdi@testgen.ai'
const DEMO_PASSWORD = 'Testgen123!'

async function signInWithCredentials(params: {
    email: string
    password: string
    rememberMe: boolean
    login: (data: Awaited<ReturnType<typeof authApi.signIn>>) => void
    navigate: ReturnType<typeof useNavigate>
    setErrors: React.Dispatch<React.SetStateAction<FormErrors>>
    setSubmitAttempted: React.Dispatch<React.SetStateAction<boolean>>
    setIsLoading: React.Dispatch<React.SetStateAction<boolean>>
    setError: React.Dispatch<React.SetStateAction<string | null>>
    setMessage: React.Dispatch<React.SetStateAction<string | null>>
    setNeedsVerification: React.Dispatch<React.SetStateAction<boolean>>
}) {
    const {
        email,
        password,
        rememberMe,
        login,
        navigate,
        setErrors,
        setSubmitAttempted,
        setIsLoading,
        setError,
        setMessage,
        setNeedsVerification,
    } = params

    const nextErrors: FormErrors = {}
    if (!email.trim()) {
        nextErrors.email = 'Email is required'
    } else if (!emailPattern.test(email)) {
        nextErrors.email = 'Enter a valid email address'
    }
    if (!password) nextErrors.password = 'Password is required'

    setSubmitAttempted(true)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsLoading(true)
    setError(null)
    setMessage(null)

    try {
        const data = await authApi.signIn({ email, password, rememberMe })
        login(data)
        setErrors({})
        setSubmitAttempted(false)
        navigate(ROUTES.dashboard)
    } catch (err) {
        const message =
            err instanceof Error ? err.message : 'Invalid email or password'
        setError(message)
        if (message.toLowerCase().includes('not verified')) {
            setNeedsVerification(true)
        }
    } finally {
        setIsLoading(false)
    }
}

export function SignInPage() {
    const emailId = useId()
    const passwordId = useId()
    const rememberId = useId()
    const navigate = useNavigate()
    const { login } = useAuth()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [rememberMe, setRememberMe] = useState(false)
    const [verificationCode, setVerificationCode] = useState('')
    const [needsVerification, setNeedsVerification] = useState(false)
    const [errors, setErrors] = useState<FormErrors>({})
    const [submitAttempted, setSubmitAttempted] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [message, setMessage] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [isVerifying, setIsVerifying] = useState(false)

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        void signInWithCredentials({
            email,
            password,
            rememberMe,
            login,
            navigate,
            setErrors,
            setSubmitAttempted,
            setIsLoading,
            setError,
            setMessage,
            setNeedsVerification,
        })
    }

    async function handleUseDemoAccount() {
        setEmail(DEMO_EMAIL)
        setPassword(DEMO_PASSWORD)
        setRememberMe(true)
        await signInWithCredentials({
            email: DEMO_EMAIL,
            password: DEMO_PASSWORD,
            rememberMe: true,
            login,
            navigate,
            setErrors,
            setSubmitAttempted,
            setIsLoading,
            setError,
            setMessage,
            setNeedsVerification,
        })
    }

    async function handleVerifyEmail() {
        const nextErrors: FormErrors = {}
        if (!emailPattern.test(email)) nextErrors.email = 'Enter your email'
        if (!verificationCode.trim()) {
            nextErrors.verificationCode = 'Verification code is required'
        }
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
            setNeedsVerification(false)
            setVerificationCode('')
            setErrors({})
            setMessage(result || 'Email verified successfully')
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to verify this email'
            )
        } finally {
            setIsVerifying(false)
        }
    }

    async function handleResendVerification() {
        if (!emailPattern.test(email)) {
            setErrors({ email: 'Enter your email before requesting a code' })
            return
        }

        setIsVerifying(true)
        setError(null)
        setMessage(null)
        try {
            const result = await authApi.resendVerificationCode({ email })
            setNeedsVerification(true)
            setMessage(result || 'Verification code sent successfully')
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to resend verification code'
            )
        } finally {
            setIsVerifying(false)
        }
    }

    return (
        <AuthCard
            ariaLabel="Sign in"
            title="Welcome back"
            subtitle="Enter your credentials to access your dashboard"
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <Link
                        to={ROUTES.signUp}
                        className="font-bold text-(--color-primary) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                    >
                        Create an account
                    </Link>
                </>
            }
        >
            <form className="flex flex-col gap-5" onSubmit={onSubmit}>
                <InputField
                    id={emailId}
                    name="email"
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={(event) => {
                        setEmail(event.target.value)
                        if (errors.email)
                            setErrors((e) => ({ ...e, email: undefined }))
                    }}
                    autoComplete="email"
                    placeholder="name@gmail.com"
                    required
                    icon={<FiMail size={18} />}
                    error={errors.email}
                    showError={submitAttempted}
                />
                <PasswordField
                    id={passwordId}
                    name="password"
                    label="Password"
                    value={password}
                    onChange={(event) => {
                        setPassword(event.target.value)
                        if (errors.password)
                            setErrors((e) => ({ ...e, password: undefined }))
                    }}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    required
                    labelRight={
                        <Link
                            to={ROUTES.forgotPassword}
                            className="text-xs font-medium text-(--color-primary) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                        >
                            Forgot password?
                        </Link>
                    }
                    error={errors.password}
                    showError={submitAttempted}
                />
                <div className="flex items-center justify-between gap-4">
                    <CheckboxField
                        id={rememberId}
                        name="remember"
                        checked={rememberMe}
                        onChange={(event) =>
                            setRememberMe(event.target.checked)
                        }
                    >
                        Remember me for 30 days
                    </CheckboxField>
                </div>

                {needsVerification ? (
                    <div className="flex flex-col gap-3">
                        <InputField
                            id={`${emailId}-verification`}
                            name="verificationCode"
                            label="Verification Code"
                            type="text"
                            value={verificationCode}
                            onChange={(event) => {
                                setVerificationCode(event.target.value)
                                if (errors.verificationCode)
                                    setErrors((e) => ({
                                        ...e,
                                        verificationCode: undefined,
                                    }))
                            }}
                            autoComplete="one-time-code"
                            placeholder="Enter email code"
                            error={errors.verificationCode}
                            showError={submitAttempted}
                        />
                        <div className="flex flex-wrap items-center gap-3">
                            <PrimaryButton
                                type="button"
                                disabled={isVerifying}
                                onClick={() => void handleVerifyEmail()}
                            >
                                {isVerifying ? 'Verifying...' : 'Verify Email'}
                            </PrimaryButton>
                            <button
                                type="button"
                                className="text-xs font-medium text-(--color-primary) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                                onClick={() => void handleResendVerification()}
                                disabled={isVerifying}
                            >
                                Resend code
                            </button>
                        </div>
                    </div>
                ) : null}

                {message ? <Toast variant="success">{message}</Toast> : null}
                {error ? <Toast variant="error">{error}</Toast> : null}

                <PrimaryButton type="submit" disabled={isLoading}>
                    {isLoading ? 'Signing In...' : 'Sign In'}
                </PrimaryButton>

                <button
                    type="button"
                    className="text-sm font-medium text-(--color-primary) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                    onClick={() => void handleUseDemoAccount()}
                    disabled={isLoading}
                >
                    Use demo account: hamdi@testgen.ai / Testgen123!
                </button>
            </form>
        </AuthCard>
    )
}
