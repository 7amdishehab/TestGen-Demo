import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiArrowRight, FiMail, FiUser } from 'react-icons/fi'
import { ROUTES } from '../../../constants/routes'
import { authApi } from '../../../lib/apiClient'
import { Toast } from '../../../components/ui/Toast'
import { AuthCard } from '../components/AuthCard'
import { CheckboxField } from '../components/CheckboxField'
import { InputField } from '../components/InputField'
import { PasswordField } from '../components/PasswordField'
import { PrimaryButton } from '../components/PrimaryButton'

type FormErrors = {
    username?: string
    email?: string
    jobDescription?: string
    password?: string
    confirmPassword?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const usernamePattern = /^[a-zA-Z0-9._-]+$/

export function SignUpPage() {
    const usernameId = useId()
    const emailId = useId()
    const jobDescriptionId = useId()
    const passwordId = useId()
    const confirmPasswordId = useId()
    const termsId = useId()
    const navigate = useNavigate()
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [jobDescription, setJobDescription] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [errors, setErrors] = useState<FormErrors>({})
    const [submitAttempted, setSubmitAttempted] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setSubmitAttempted(true)

        const nextErrors: FormErrors = {}
        const sanitizedUsername = username.trim()
        const sanitizedEmail = email.trim()
        const sanitizedJobDescription = jobDescription.trim()

        if (!sanitizedUsername) {
            nextErrors.username = 'Username is required'
        } else if (sanitizedUsername.length < 3) {
            nextErrors.username = 'Username must be at least 3 characters'
        } else if (!usernamePattern.test(sanitizedUsername)) {
            nextErrors.username =
                'Username can only use letters, numbers, dots, underscores, and hyphens'
        }
        if (!sanitizedEmail) {
            nextErrors.email = 'Email is required'
        } else if (!emailPattern.test(sanitizedEmail)) {
            nextErrors.email = 'Enter a valid email address'
        }
        if (!sanitizedJobDescription) {
            nextErrors.jobDescription = 'Job description is required'
        }
        if (!password) {
            nextErrors.password = 'Password is required'
        } else if (password.length < 6) {
            nextErrors.password = 'Password must be at least 6 characters'
        }
        if (confirmPassword !== password) {
            nextErrors.confirmPassword = 'Passwords must match'
        }

        setErrors(nextErrors)
        if (Object.keys(nextErrors).length > 0) return

        setIsLoading(true)
        setError(null)
        try {
            await authApi.signUp({
                username: sanitizedUsername,
                email: sanitizedEmail,
                password,
                jobDescription: sanitizedJobDescription,
            })
            setErrors({})
            setSubmitAttempted(false)
            // Redirect to verify email page with the email prefilled
            navigate(ROUTES.verifyEmail, { state: { email: sanitizedEmail } })
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'This email is already registered'
            )
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AuthCard
            ariaLabel="Create account"
            title="Create an account"
            subtitle="Enter your details below to get started with your 14-day free trial."
            footer={
                <>
                    Already have an account?{' '}
                    <Link
                        to={ROUTES.signIn}
                        className="font-bold text-(--color-primary) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                    >
                        Sign In
                    </Link>
                </>
            }
        >
            <form className="flex flex-col gap-7" onSubmit={onSubmit}>
                <InputField
                    id={usernameId}
                    name="username"
                    label="Username"
                    type="text"
                    value={username}
                    onChange={(event) => {
                        setUsername(event.target.value)
                        if (errors.username)
                            setErrors((e) => ({ ...e, username: undefined }))
                    }}
                    autoComplete="username"
                    placeholder="username"
                    required
                    icon={<FiUser size={18} />}
                    error={errors.username}
                    showError={submitAttempted}
                />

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

                <InputField
                    id={jobDescriptionId}
                    name="jobDescription"
                    label="Job Description"
                    type="text"
                    value={jobDescription}
                    onChange={(event) => {
                        setJobDescription(event.target.value)
                        if (errors.jobDescription)
                            setErrors((e) => ({
                                ...e,
                                jobDescription: undefined,
                            }))
                    }}
                    autoComplete="organization-title"
                    placeholder="Job Description"
                    required
                    icon={<FiUser size={18} />}
                    error={errors.jobDescription}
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
                    autoComplete="new-password"
                    placeholder="••••••••"
                    required
                    error={errors.password}
                    showError={submitAttempted}
                />

                <PasswordField
                    id={confirmPasswordId}
                    name="confirmPassword"
                    label="Confirm Password"
                    value={confirmPassword}
                    onChange={(event) => {
                        setConfirmPassword(event.target.value)
                        if (errors.confirmPassword)
                            setErrors((e) => ({
                                ...e,
                                confirmPassword: undefined,
                            }))
                    }}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    required
                    error={errors.confirmPassword}
                    showError={submitAttempted}
                />

                <CheckboxField id={termsId} name="terms" required>
                    <div className="text-[12px]">
                        By clicking &quot;Create Account&quot;, I agree to the{' '}
                        <a
                            href="#"
                            className="font-medium text-(--color-primary) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                        >
                            Terms of Service
                        </a>{' '}
                        and{' '}
                        <a
                            href="#"
                            className="font-medium text-(--color-primary) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-card) focus-visible:outline-none"
                        >
                            Privacy Policy
                        </a>
                        .
                    </div>
                </CheckboxField>

                {error ? <Toast variant="error">{error}</Toast> : null}

                <PrimaryButton
                    type="submit"
                    disabled={isLoading}
                    rightIcon={<FiArrowRight size={18} />}
                >
                    {isLoading ? 'Creating Account...' : 'Create Account'}
                </PrimaryButton>
            </form>
        </AuthCard>
    )
}
