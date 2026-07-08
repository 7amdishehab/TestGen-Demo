import { STORAGE_KEYS } from '../constants/storageKeys'
import {
    clearStoredAuthToken,
    getStoredAuthToken,
    setStoredAuthToken,
} from '../services/storage'
import type {
    ActivityItem,
    AuthUser,
    DashboardBreakdown,
    DashboardSummary,
    ExportFormat,
    GeneratedTestCase,
    Project,
    Requirement,
    SavedTestCase,
    TestcaseTypeBreakdown,
    UserProfile,
} from '../types'

type StatusEnvelope = {
    statusCode: string
    statusMsg: string
}

type Priority = 'Critical' | 'High' | 'Medium' | 'Low'
type Severity = 'Critical' | 'High' | 'Medium' | 'Low'
type GenerationPhase = 'analyzing' | 'mapping' | 'generating' | 'finalizing'

type DemoUserRecord = Omit<AuthUser, 'username'> & {
    username: string
    password: string
    jobDescription: string
    verified: boolean
    verificationCode: string
    resetCode: string | null
}

type DemoActivityItem = ActivityItem & {
    projectId?: number
    requirementId?: number
    testcaseId?: number
}

type DemoGenerationJob = {
    requirementId: number
    startedAt: number
    readyAt: number
    durationMs: number
    phase: GenerationPhase
    testCases: SavedTestCase[]
}

type DemoState = {
    users: DemoUserRecord[]
    projects: Project[]
    requirements: Requirement[]
    testCases: SavedTestCase[]
    activities: DemoActivityItem[]
    generationJobs: DemoGenerationJob[]
    nextIds: {
        user: number
        project: number
        requirement: number
        testcase: number
    }
    exportCount: number
}

const STATE_KEY = STORAGE_KEYS.demoBackendState
const FALLBACK_DELAY_MS = 240
const GENERATION_MIN_MS = 2000
const GENERATION_MAX_MS = 4000
const DEMO_TOKEN_PREFIX = 'testgen-demo-token:'
const DEMO_USER_EMAIL = 'hamdi@testgen.ai'
const DEMO_USER_USERNAME = 'hamdishehab'
const DEMO_USER_PASSWORD = 'Testgen123!'
const DEMO_USER_JOB_DESCRIPTION = 'Senior QA Lead'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/

class ApiRequestError extends Error {
    status: number

    constructor(message: string, status: number) {
        super(message)
        this.name = 'ApiRequestError'
        this.status = status
    }
}

function now() {
    return new Date().toISOString()
}

function randomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

function delay(ms: number) {
    return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
}

function safeParse<T>(value: string | null): T | null {
    if (!value) return null
    try {
        return JSON.parse(value) as T
    } catch {
        return null
    }
}

function loadStoredUser(): AuthUser | null {
    if (typeof window === 'undefined') return null
    const stored = safeParse<AuthUser>(
        window.localStorage.getItem('testgen_user')
    )
    return stored ?? null
}

function persistStoredUser(user: AuthUser | null) {
    if (typeof window === 'undefined') return
    if (user) {
        window.localStorage.setItem('testgen_user', JSON.stringify(user))
    } else {
        window.localStorage.removeItem('testgen_user')
    }
}

function isAuthTokenPresent() {
    return Boolean(getStoredAuthToken())
}

function makeAuthToken(userId: number) {
    return `${DEMO_TOKEN_PREFIX}${userId}-${Date.now()}`
}

function trimText(value: string) {
    return value.trim().replace(/\s+/g, ' ')
}

function normalizeTestCase(testCase: SavedTestCase): SavedTestCase {
    return {
        ...testCase,
        type: testCase.type.toLowerCase() as SavedTestCase['type'],
        steps: [...testCase.steps],
        preconditions: testCase.preconditions
            ? [...testCase.preconditions]
            : undefined,
    }
}

function createDemoUserRecord(userId: number): DemoUserRecord {
    return {
        userId,
        username: DEMO_USER_USERNAME,
        email: DEMO_USER_EMAIL,
        password: DEMO_USER_PASSWORD,
        jobDescription: DEMO_USER_JOB_DESCRIPTION,
        role: 'CUSTOMER',
        token: makeAuthToken(userId),
        expiresInSeconds: 60 * 60 * 24,
        verified: true,
        verificationCode: '246810',
        resetCode: null,
    }
}

function repairState(state: DemoState): DemoState {
    const nextState = clone(state)

    if (!Array.isArray(nextState.users)) nextState.users = []
    if (!Array.isArray(nextState.projects)) nextState.projects = []
    if (!Array.isArray(nextState.requirements)) nextState.requirements = []
    if (!Array.isArray(nextState.testCases)) nextState.testCases = []
    if (!Array.isArray(nextState.activities)) nextState.activities = []
    if (!Array.isArray(nextState.generationJobs)) nextState.generationJobs = []
    if (!nextState.nextIds) {
        nextState.nextIds = {
            user: 1,
            project: 1,
            requirement: 1,
            testcase: 1,
        }
    }

    nextState.users = nextState.users.filter(
        (user) => user.email !== DEMO_USER_EMAIL
    )
    nextState.users.unshift(createDemoUserRecord(1))

    nextState.nextIds.user = Math.max(nextState.nextIds.user ?? 1, 2)
    nextState.nextIds.project = Math.max(nextState.nextIds.project ?? 1, 1)
    nextState.nextIds.requirement = Math.max(
        nextState.nextIds.requirement ?? 1,
        1
    )
    nextState.nextIds.testcase = Math.max(nextState.nextIds.testcase ?? 1, 1)

    return nextState
}

function readState(): DemoState {
    if (typeof window === 'undefined') return createSeedState()

    const stored = safeParse<DemoState>(window.localStorage.getItem(STATE_KEY))
    if (stored) {
        const repaired = repairState(stored)
        if (JSON.stringify(repaired) !== JSON.stringify(stored)) {
            writeState(repaired)
        }
        return repaired
    }

    const seed = createSeedState()
    writeState(seed)
    return seed
}

function writeState(state: DemoState) {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state))
}

function updateState(mutator: (state: DemoState) => void): DemoState {
    const state = readState()
    mutator(state)
    writeState(state)
    return state
}

function ensureAuth() {
    if (!isAuthTokenPresent()) {
        throw new ApiRequestError('Session expired. Please sign in again.', 401)
    }
}

function validateEmail(value: string) {
    return EMAIL_PATTERN.test(value)
}

function validateProjectInput(body: { name: string; description: string }) {
    const name = trimText(body.name)
    const description = trimText(body.description)
    if (!name) throw new ApiRequestError('Project name is required', 400)
    if (name.length < 2) {
        throw new ApiRequestError(
            'Project name must be at least 2 characters',
            400
        )
    }
    if (name.length > 30) {
        throw new ApiRequestError(
            'Project name cannot exceed 30 characters',
            400
        )
    }
    if (!description) {
        throw new ApiRequestError('Project description is required', 400)
    }
    if (description.length < 10) {
        throw new ApiRequestError(
            'Project description must be at least 10 characters',
            400
        )
    }
    if (description.length > 300) {
        throw new ApiRequestError(
            'Project description cannot exceed 300 characters',
            400
        )
    }
    return { name, description }
}

function validateRequirementInput(body: {
    title: string
    userStory: string
    projectId: number
}) {
    const title = trimText(body.title)
    const userStory = trimText(body.userStory)
    if (!Number.isFinite(body.projectId) || body.projectId <= 0) {
        throw new ApiRequestError('Select a project first', 400)
    }
    if (!title) {
        throw new ApiRequestError('Requirement title is required', 400)
    }
    if (title.length < 5) {
        throw new ApiRequestError(
            'Requirement title must be at least 5 characters',
            400
        )
    }
    if (title.length > 100) {
        throw new ApiRequestError(
            'Requirement title cannot exceed 100 characters',
            400
        )
    }
    if (!userStory) {
        throw new ApiRequestError('Requirement user story is required', 400)
    }
    if (userStory.length < 30) {
        throw new ApiRequestError(
            'Requirement prompt must be at least 30 characters',
            400
        )
    }
    if (userStory.length > 500) {
        throw new ApiRequestError(
            'Requirement prompt cannot exceed 500 characters',
            400
        )
    }
    return { title, userStory, projectId: body.projectId }
}

function validateSignUpInput(body: {
    username: string
    email: string
    password: string
    jobDescription: string
}) {
    const username = trimText(body.username)
    const email = trimText(body.email).toLowerCase()
    const jobDescription = trimText(body.jobDescription)
    if (!username) throw new ApiRequestError('Username is required', 400)
    if (username.length < 3) {
        throw new ApiRequestError('Username must be at least 3 characters', 400)
    }
    if (!USERNAME_PATTERN.test(username)) {
        throw new ApiRequestError(
            'Username can only use letters, numbers, dots, underscores, and hyphens',
            400
        )
    }
    if (!email) throw new ApiRequestError('Email is required', 400)
    if (!validateEmail(email)) {
        throw new ApiRequestError('Enter a valid email address', 400)
    }
    if (!jobDescription) {
        throw new ApiRequestError('Job description is required', 400)
    }
    if (!body.password) {
        throw new ApiRequestError('Password is required', 400)
    }
    if (body.password.length < 6) {
        throw new ApiRequestError('Password must be at least 6 characters', 400)
    }
    return { username, email, jobDescription, password: body.password }
}

function validateResetPasswordInput(body: {
    email: string
    code: string
    newPassword: string
}) {
    const email = trimText(body.email).toLowerCase()
    const code = trimText(body.code)
    if (!email) throw new ApiRequestError('Email is required', 400)
    if (!validateEmail(email)) {
        throw new ApiRequestError('Enter a valid email address', 400)
    }
    if (!/^\d{6}$/.test(code)) {
        throw new ApiRequestError('Reset code must be a 6-digit number', 400)
    }
    if (body.newPassword.length < 8) {
        throw new ApiRequestError('Password must be at least 8 characters', 400)
    }
    return { email, code, newPassword: body.newPassword }
}

function getCurrentUserProfile(state: DemoState): DemoUserRecord {
    const current = loadStoredUser()
    const match = current
        ? state.users.find((user) => user.email === current.email)
        : state.users[0]

    if (!match) {
        throw new ApiRequestError('Session expired. Please sign in again.', 401)
    }

    return match
}

function makeActivity(
    type: string,
    name: string,
    time: string,
    extras: Partial<DemoActivityItem> = {}
): DemoActivityItem {
    return { type, name, time, ...extras }
}

type ScenarioKey =
    | 'login'
    | 'registration'
    | 'forgot-password'
    | 'checkout'
    | 'cart'
    | 'search'
    | 'profile'
    | 'payment'
    | 'otp'
    | 'dashboard'
    | 'reports'
    | 'admin'
    | 'settings'
    | 'notifications'
    | 'permissions'

type ScenarioBlueprint = {
    code: string
    module: string
    category: string
    testType: string
    items: Array<{
        title: string
        type: GeneratedTestCase['type']
        priority: Priority
        severity: Severity
        status: string
        description: string
        preconditions: string[]
        steps: string[]
        expected: string
    }>
}

const SCENARIOS: Record<ScenarioKey, ScenarioBlueprint> = {
    login: {
        code: 'AUTH',
        module: 'Authentication',
        category: 'Access Control',
        testType: 'Functional',
        items: [
            {
                title: 'Valid credentials allow sign in',
                type: 'positive',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Confirm the user can access the workspace with approved credentials and no validation blockers.',
                preconditions: [
                    'User account exists and is verified',
                    'Account is not locked',
                ],
                steps: [
                    'Open the Sign In page',
                    'Enter a registered email and password',
                    'Select the Sign In action',
                ],
                expected:
                    'The user is authenticated, redirected to the dashboard, and session storage is populated.',
            },
            {
                title: 'Invalid password shows inline error',
                type: 'negative',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify the UI rejects a correct email with an incorrect password and keeps the user on the form.',
                preconditions: ['User account exists'],
                steps: [
                    'Open the Sign In page',
                    'Enter a valid email with a wrong password',
                    'Submit the form',
                ],
                expected:
                    'The login fails gracefully with a helpful error message and no navigation occurs.',
            },
            {
                title: 'Locked account is blocked',
                type: 'boundary',
                priority: 'High',
                severity: 'High',
                status: 'Ready',
                description:
                    'Confirm the system prevents access when the account is temporarily locked after repeated attempts.',
                preconditions: ['Account is marked locked'],
                steps: [
                    'Open the Sign In page',
                    'Enter locked account credentials',
                    'Submit the form',
                ],
                expected:
                    'The user sees a locked-account message and cannot continue until the lock is cleared.',
            },
        ],
    },
    registration: {
        code: 'REG',
        module: 'Onboarding',
        category: 'Account Creation',
        testType: 'Functional',
        items: [
            {
                title: 'New user account is created',
                type: 'positive',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Validate that a fresh user can submit all required details and reach the verification step.',
                preconditions: ['No account exists for the email address'],
                steps: [
                    'Open the Create Account page',
                    'Enter username, email, role, and password',
                    'Accept the terms and submit',
                ],
                expected:
                    'The account is created and the user is moved to email verification.',
            },
            {
                title: 'Existing email is rejected',
                type: 'negative',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Ensure duplicate emails are blocked and the user can correct the registration form.',
                preconditions: ['Email address already exists'],
                steps: [
                    'Open the Create Account page',
                    'Enter an email already used by another account',
                    'Submit the form',
                ],
                expected:
                    'The form remains open and the duplicate-email error is shown.',
            },
            {
                title: 'Weak password is flagged',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Check that password policy messages appear before the request is accepted.',
                preconditions: ['Registration form is available'],
                steps: [
                    'Open the Create Account page',
                    'Enter a short password',
                    'Submit the form',
                ],
                expected:
                    'The password field shows a validation message and the account is not created.',
            },
        ],
    },
    'forgot-password': {
        code: 'PWD',
        module: 'Account Recovery',
        category: 'Recovery',
        testType: 'Functional',
        items: [
            {
                title: 'Reset code request succeeds',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify the system can issue a password reset code for a registered email.',
                preconditions: ['User account exists'],
                steps: [
                    'Open the Forgot Password page',
                    'Enter a registered email',
                    'Request the reset code',
                ],
                expected:
                    'A reset confirmation message appears and the reset flow is available.',
            },
            {
                title: 'Unknown email is handled safely',
                type: 'negative',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Check that the UI does not expose account existence details for an unknown email.',
                preconditions: ['No account exists for the email address'],
                steps: [
                    'Open the Forgot Password page',
                    'Enter an unregistered email',
                    'Request the reset code',
                ],
                expected:
                    'The flow still completes with a neutral success message.',
            },
            {
                title: 'Empty email is blocked',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Confirm the page validates required email input before sending the request.',
                preconditions: ['Forgot password page is open'],
                steps: ['Leave the email field blank', 'Submit the form'],
                expected:
                    'The field shows validation feedback and no recovery request is sent.',
            },
        ],
    },
    checkout: {
        code: 'CHK',
        module: 'Checkout',
        category: 'Purchase Flow',
        testType: 'End-to-End',
        items: [
            {
                title: 'Guest checkout completes order',
                type: 'positive',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Validate the complete checkout path from cart review to order confirmation.',
                preconditions: ['Cart contains at least one shippable item'],
                steps: [
                    'Open the cart',
                    'Proceed to checkout',
                    'Enter delivery and payment details',
                    'Confirm the order',
                ],
                expected:
                    'The order is confirmed and an order summary is shown.',
            },
            {
                title: 'Invalid card is rejected',
                type: 'negative',
                priority: 'High',
                severity: 'High',
                status: 'Ready',
                description:
                    'Check that unsupported or invalid payment details are blocked before submission.',
                preconditions: ['Checkout form is open'],
                steps: ['Enter invalid card details', 'Submit payment'],
                expected:
                    'Payment fails with a clear message and the checkout remains editable.',
            },
            {
                title: 'Boundary discount expires gracefully',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify that a just-expired promotion does not break the checkout totals.',
                preconditions: ['Promo code is available but recently expired'],
                steps: ['Apply the promo code', 'Refresh the cart summary'],
                expected:
                    'The checkout recalculates totals and shows the promo as expired.',
            },
        ],
    },
    cart: {
        code: 'CRT',
        module: 'Shopping Cart',
        category: 'Cart Management',
        testType: 'Functional',
        items: [
            {
                title: 'Add item updates cart count',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Ensure the cart badge and list reflect newly added merchandise immediately.',
                preconditions: ['Catalog is visible'],
                steps: [
                    'Open a product page',
                    'Select Add to Cart',
                    'Inspect the cart badge and summary',
                ],
                expected:
                    'The item appears in the cart and the counter increments.',
            },
            {
                title: 'Quantity updates recalculate totals',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify the cart recalculates line items and totals when quantities change.',
                preconditions: ['Cart contains at least one product'],
                steps: [
                    'Increase the quantity for an item',
                    'Review subtotal and shipping totals',
                ],
                expected:
                    'The cart total updates correctly with the new quantity.',
            },
            {
                title: 'Out of stock item is blocked',
                type: 'negative',
                priority: 'Medium',
                severity: 'High',
                status: 'Ready',
                description:
                    'Confirm the cart does not accept quantities higher than available inventory.',
                preconditions: ['Selected item is close to zero stock'],
                steps: [
                    'Try increasing quantity beyond inventory',
                    'Observe the validation message',
                ],
                expected:
                    'The user sees an inventory warning and totals stay unchanged.',
            },
        ],
    },
    search: {
        code: 'SEA',
        module: 'Global Search',
        category: 'Discovery',
        testType: 'Functional',
        items: [
            {
                title: 'Keyword search returns matching results',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Validate that the search surface returns relevant records and maintains query context.',
                preconditions: ['Search index contains matching data'],
                steps: [
                    'Open the search bar',
                    'Enter a product keyword',
                    'Submit the search',
                ],
                expected:
                    'The results list is populated with matching records in a stable order.',
            },
            {
                title: 'No results state is shown',
                type: 'negative',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Ensure the UI displays an empty state rather than a blank panel when nothing matches.',
                preconditions: ['Query has no matches'],
                steps: [
                    'Search for an uncommon keyword',
                    'Inspect the results panel',
                ],
                expected:
                    'A friendly empty state is displayed with guidance for the user.',
            },
            {
                title: 'Whitespace search is ignored',
                type: 'boundary',
                priority: 'Low',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Check that the search field trims empty characters before sending a request.',
                preconditions: ['Search field is idle'],
                steps: [
                    'Enter only spaces in the search field',
                    'Submit the search',
                ],
                expected:
                    'No request is issued and validation prevents a meaningless query.',
            },
        ],
    },
    profile: {
        code: 'PRF',
        module: 'User Profile',
        category: 'Account Settings',
        testType: 'Functional',
        items: [
            {
                title: 'Profile details can be updated',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify that the user can update name and job description without losing session context.',
                preconditions: ['User is signed in'],
                steps: [
                    'Open the profile screen',
                    'Edit display details',
                    'Save the changes',
                ],
                expected:
                    'The updated values are persisted and shown immediately.',
            },
            {
                title: 'Invalid profile length is blocked',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Confirm the form blocks names that do not satisfy the minimum length requirement.',
                preconditions: ['Profile form is open'],
                steps: ['Delete the display name', 'Attempt to save'],
                expected:
                    'Inline validation appears and the update is rejected.',
            },
            {
                title: 'Profile activity renders recent events',
                type: 'positive',
                priority: 'Low',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Ensure the recent activity section loads and summarizes profile-related actions.',
                preconditions: ['Recent activity exists'],
                steps: ['Open the profile screen', 'Review the activity feed'],
                expected:
                    'The activity list shows the latest events with timestamps.',
            },
        ],
    },
    payment: {
        code: 'PAY',
        module: 'Payments',
        category: 'Transaction Processing',
        testType: 'Integration',
        items: [
            {
                title: 'Approved card completes payment',
                type: 'positive',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Verify that approved cards can complete the payment step and advance the order flow.',
                preconditions: ['Checkout is ready for payment'],
                steps: [
                    'Enter an approved payment method',
                    'Submit the payment',
                ],
                expected:
                    'Payment succeeds and the order confirmation page loads.',
            },
            {
                title: 'Declined card keeps form open',
                type: 'negative',
                priority: 'High',
                severity: 'High',
                status: 'Ready',
                description:
                    'Check that declined transactions are surfaced without dropping the entered billing data.',
                preconditions: ['Checkout is ready for payment'],
                steps: ['Enter a declined card', 'Submit the payment'],
                expected: 'The payment fails and the form remains editable.',
            },
            {
                title: 'CVC boundary is validated',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify short and long security codes are handled as expected.',
                preconditions: ['Payment form is open'],
                steps: ['Enter an invalid security code', 'Submit the payment'],
                expected: 'The security code field shows validation feedback.',
            },
        ],
    },
    otp: {
        code: 'OTP',
        module: 'One-Time Passcode',
        category: 'Verification',
        testType: 'Functional',
        items: [
            {
                title: 'Valid OTP verifies session',
                type: 'positive',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Confirm that the user can verify their session with a valid one-time passcode.',
                preconditions: ['OTP challenge is active'],
                steps: ['Enter the valid code', 'Submit verification'],
                expected: 'The challenge succeeds and the user continues.',
            },
            {
                title: 'Expired OTP is rejected',
                type: 'negative',
                priority: 'High',
                severity: 'High',
                status: 'Ready',
                description:
                    'Ensure the system blocks expired codes and offers a resend option.',
                preconditions: ['OTP code has expired'],
                steps: ['Enter an expired code', 'Submit verification'],
                expected:
                    'An expiry message is shown and the user can request a new code.',
            },
            {
                title: 'Short OTP is validated',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Check that the code field rejects values shorter than the required length.',
                preconditions: ['OTP challenge is active'],
                steps: ['Enter fewer digits than required', 'Submit the form'],
                expected: 'The input is rejected before verification occurs.',
            },
        ],
    },
    dashboard: {
        code: 'DSH',
        module: 'Analytics Dashboard',
        category: 'Reporting',
        testType: 'Functional',
        items: [
            {
                title: 'Dashboard widgets load data',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify all dashboard cards render useful values after the page loads.',
                preconditions: ['User has at least one project'],
                steps: ['Open the dashboard', 'Wait for data widgets to load'],
                expected:
                    'The metrics appear without layout shifts or blank cards.',
            },
            {
                title: 'Empty dashboard shows skeletons',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Confirm the dashboard uses placeholders while fetching data and not a blank shell.',
                preconditions: ['Dashboard data is still loading'],
                steps: ['Open the dashboard', 'Observe the loading state'],
                expected: 'Skeleton cards are shown until real data arrives.',
            },
            {
                title: 'Recent activity table renders rows',
                type: 'positive',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Ensure recent generation entries are listed in a readable table with status badges.',
                preconditions: ['Activity data exists'],
                steps: [
                    'Open the dashboard',
                    'Review the recent generations section',
                ],
                expected:
                    'The table lists the latest events and displays readable badges.',
            },
        ],
    },
    reports: {
        code: 'RPT',
        module: 'Reports',
        category: 'Analytics',
        testType: 'Functional',
        items: [
            {
                title: 'Project report exports successfully',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Validate the report download includes the expected counts and coverage summary.',
                preconditions: ['Report view is open'],
                steps: ['Select a report format', 'Download the report'],
                expected:
                    'A file downloads with the project summary and counts.',
            },
            {
                title: 'Report handles empty project set',
                type: 'negative',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Confirm that report screens show helpful copy even when there are no projects yet.',
                preconditions: ['No projects exist'],
                steps: ['Open reports', 'Attempt to export'],
                expected:
                    'The user is guided to create data before exporting a report.',
            },
            {
                title: 'Date labels remain readable',
                type: 'boundary',
                priority: 'Low',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Ensure very recent and older date labels remain aligned in the charts.',
                preconditions: ['Trend data exists'],
                steps: ['Open the report charts', 'Inspect the axis labels'],
                expected: 'The labels stay readable and do not overlap.',
            },
        ],
    },
    admin: {
        code: 'ADM',
        module: 'Admin Panel',
        category: 'Administration',
        testType: 'Functional',
        items: [
            {
                title: 'Admin can view workspace metrics',
                type: 'positive',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Validate that admin users can review workspace-level metrics and activity summaries.',
                preconditions: ['Admin account is signed in'],
                steps: ['Open the admin panel', 'Review the metrics cards'],
                expected:
                    'The admin panel renders high-level metrics without permission errors.',
            },
            {
                title: 'Restricted action is blocked for standard users',
                type: 'negative',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Ensure standard users cannot execute privileged admin operations.',
                preconditions: ['Standard user is signed in'],
                steps: ['Attempt the privileged action'],
                expected:
                    'The action is denied and the user sees an authorization error.',
            },
            {
                title: 'Large data set remains navigable',
                type: 'boundary',
                priority: 'Medium',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Verify the admin panel remains readable when multiple cards and rows are present.',
                preconditions: ['Admin panel has extensive data'],
                steps: ['Open the panel', 'Scroll through the content'],
                expected: 'The layout stays stable and usable.',
            },
        ],
    },
    settings: {
        code: 'SET',
        module: 'Settings',
        category: 'Preferences',
        testType: 'Functional',
        items: [
            {
                title: 'Preferences save successfully',
                type: 'positive',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Confirm the settings page persists user preferences without resetting the session.',
                preconditions: ['Settings page is open'],
                steps: ['Change a preference', 'Save the settings'],
                expected:
                    'The new preference is stored and displayed on reload.',
            },
            {
                title: 'Invalid toggle combination is blocked',
                type: 'boundary',
                priority: 'Low',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Verify mutually exclusive controls are validated before being saved.',
                preconditions: ['Settings page is open'],
                steps: ['Switch incompatible options on', 'Save changes'],
                expected:
                    'The page shows a validation warning and blocks the save.',
            },
            {
                title: 'Recent activity renders user actions',
                type: 'positive',
                priority: 'Low',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Ensure the recent activity section loads a readable list of user events.',
                preconditions: ['Activity exists'],
                steps: ['Open settings', 'Inspect the activity feed'],
                expected: 'Recent actions are visible with timestamps.',
            },
        ],
    },
    notifications: {
        code: 'NOT',
        module: 'Notifications',
        category: 'Messaging',
        testType: 'Functional',
        items: [
            {
                title: 'Notification banner appears on action',
                type: 'positive',
                priority: 'Medium',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Validate that important status updates surface as dismissible notifications.',
                preconditions: ['User performs a successful action'],
                steps: ['Trigger a notification-worthy action'],
                expected:
                    'A notification banner appears with the success message.',
            },
            {
                title: 'Notification queue is deduplicated',
                type: 'boundary',
                priority: 'Low',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Confirm repeated events do not spam the user with duplicate banners.',
                preconditions: ['Repeated event fires quickly'],
                steps: ['Trigger the same event multiple times'],
                expected:
                    'The UI groups or suppresses duplicate notifications.',
            },
            {
                title: 'Dismiss button clears message',
                type: 'positive',
                priority: 'Low',
                severity: 'Low',
                status: 'Ready',
                description:
                    'Ensure users can dismiss transient notifications with the keyboard or mouse.',
                preconditions: ['Notification banner is visible'],
                steps: ['Activate the dismiss control'],
                expected: 'The notification disappears cleanly.',
            },
        ],
    },
    permissions: {
        code: 'PER',
        module: 'Permissions',
        category: 'Authorization',
        testType: 'Security',
        items: [
            {
                title: 'Authorized user can access protected view',
                type: 'positive',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Confirm a user with the correct role can open a protected area of the app.',
                preconditions: ['User has required role'],
                steps: ['Navigate to the protected area'],
                expected:
                    'The protected content loads without a permission warning.',
            },
            {
                title: 'Unauthorized access is redirected',
                type: 'negative',
                priority: 'Critical',
                severity: 'High',
                status: 'Ready',
                description:
                    'Ensure the user is blocked and redirected when roles do not match the route.',
                preconditions: ['User lacks the required role'],
                steps: ['Open the protected area directly'],
                expected: 'The user is redirected to the safe fallback screen.',
            },
            {
                title: 'Mixed role mapping stays stable',
                type: 'boundary',
                priority: 'High',
                severity: 'Medium',
                status: 'Ready',
                description:
                    'Check that a role with partial privileges does not expose admin-only actions.',
                preconditions: ['User has partial access'],
                steps: ['Inspect the available controls'],
                expected: 'Only the permitted controls are visible.',
            },
        ],
    },
}

type SeedRequirement = {
    projectIndex: number
    title: string
    userStory: string
    scenario: ScenarioKey
}

const seedProjects: Array<Omit<Project, 'id'>> = [
    {
        name: 'Atlas Commerce',
        description:
            'A storefront workflow with authentication, cart, checkout, and payment coverage.',
        createdAt: now(),
        lastModifiedAt: null,
    },
    {
        name: 'Ops Console',
        description:
            'An admin workspace for roles, permissions, settings, and operational controls.',
        createdAt: now(),
        lastModifiedAt: null,
    },
    {
        name: 'Insight Studio',
        description:
            'Reporting and analytics surfaces for dashboards, trends, and exportable summaries.',
        createdAt: now(),
        lastModifiedAt: null,
    },
]

const seedRequirements: SeedRequirement[] = [
    {
        projectIndex: 0,
        title: 'Customer login with OTP fallback',
        userStory:
            'As a shopper, I want to sign in quickly and securely so that I can access my saved cart and order history.',
        scenario: 'login',
    },
    {
        projectIndex: 0,
        title: 'New account registration flow',
        userStory:
            'As a visitor, I want to create an account so that I can track orders and save my preferences.',
        scenario: 'registration',
    },
    {
        projectIndex: 0,
        title: 'Guest checkout and payment capture',
        userStory:
            'As a customer, I want to complete checkout without friction so that I can place an order quickly.',
        scenario: 'checkout',
    },
    {
        projectIndex: 0,
        title: 'Shopping cart quantity management',
        userStory:
            'As a shopper, I want to manage items in my cart so that I can review my order before paying.',
        scenario: 'cart',
    },
    {
        projectIndex: 1,
        title: 'Role-based access to the admin panel',
        userStory:
            'As an operations manager, I want only allowed users to reach admin tools so that permissions stay secure.',
        scenario: 'permissions',
    },
    {
        projectIndex: 1,
        title: 'Profile and password settings',
        userStory:
            'As an authenticated user, I want to update my profile and security settings so that my account stays current.',
        scenario: 'settings',
    },
    {
        projectIndex: 1,
        title: 'Admin overview and workspace control',
        userStory:
            'As an admin, I want to review workspace controls and metrics so that I can monitor the system.',
        scenario: 'admin',
    },
    {
        projectIndex: 1,
        title: 'Notification preferences and banners',
        userStory:
            'As a user, I want to receive clear notifications so that I can react to important updates.',
        scenario: 'notifications',
    },
    {
        projectIndex: 2,
        title: 'Interactive analytics dashboard',
        userStory:
            'As a product owner, I want to understand activity trends so that I can monitor AI generation performance.',
        scenario: 'dashboard',
    },
    {
        projectIndex: 2,
        title: 'Scheduled exports and summary reports',
        userStory:
            'As a QA lead, I want exportable reports so that I can share generation results with stakeholders.',
        scenario: 'reports',
    },
    {
        projectIndex: 2,
        title: 'Password reset and verification flows',
        userStory:
            'As a user, I want to recover access with a one-time code so that I can regain control of my account.',
        scenario: 'forgot-password',
    },
    {
        projectIndex: 2,
        title: 'Search and discovery experience',
        userStory:
            'As an analyst, I want to search the workspace quickly so that I can find the right data instantly.',
        scenario: 'search',
    },
    {
        projectIndex: 2,
        title: 'Payment retry and OTP verification',
        userStory:
            'As a customer, I want secure payment verification so that my order can complete safely.',
        scenario: 'payment',
    },
    {
        projectIndex: 2,
        title: 'One-time verification code entry',
        userStory:
            'As a user, I want to confirm sensitive actions with an OTP so that the workflow remains secure.',
        scenario: 'otp',
    },
]

function buildTestCases(
    requirement: Requirement,
    scenarioKey: ScenarioKey,
    startId: number
): SavedTestCase[] {
    const blueprint = SCENARIOS[scenarioKey]
    return blueprint.items.map((item, index) => {
        const suffix = String(index + 1).padStart(3, '0')
        return normalizeTestCase({
            id: startId + index,
            testCaseId: `${blueprint.code}-${suffix}`,
            requirementId: requirement.id,
            title: item.title,
            description: `${item.description} Requirement focus: ${requirement.title}.`,
            preconditions: [
                ...item.preconditions,
                `Requirement: ${requirement.title}`,
            ],
            type: item.type,
            steps: [
                ...item.steps,
                `Confirm the result matches the ${blueprint.module.toLowerCase()} workflow.`,
            ],
            expected_result: item.expected,
            priority: item.priority,
            severity: item.severity,
            category: blueprint.category,
            testType: blueprint.testType,
            module: blueprint.module,
            status: item.status,
        } as SavedTestCase)
    })
}

function inferScenario(requirement: Requirement): ScenarioKey {
    const haystack =
        `${requirement.title} ${requirement.userStory}`.toLowerCase()
    const map: Array<[ScenarioKey, RegExp[]]> = [
        ['login', [/login/, /sign in/, /mfa/, /otp/, /authenticate/]],
        ['registration', [/register/, /sign up/, /create account/, /onboard/]],
        [
            'forgot-password',
            [/forgot password/, /reset password/, /recover access/],
        ],
        ['checkout', [/checkout/, /place an order/, /purchase/, /billing/]],
        ['cart', [/cart/, /basket/, /quantity/, /add to cart/]],
        ['search', [/search/, /find/, /discover/]],
        ['profile', [/profile/, /account details/, /personal info/]],
        ['payment', [/payment/, /card/, /charge/, /transaction/]],
        ['otp', [/otp/, /one-time/, /verification code/]],
        ['dashboard', [/dashboard/, /overview/, /analytics/]],
        ['reports', [/report/, /export/, /summary/]],
        ['admin', [/admin/, /operations/, /control panel/]],
        ['settings', [/settings/, /preferences/, /security settings/]],
        ['notifications', [/notification/, /banner/, /alert/]],
        ['permissions', [/permission/, /role/, /access control/]],
    ]

    for (const [key, patterns] of map) {
        if (patterns.some((pattern) => pattern.test(haystack))) return key
    }

    return ['dashboard', 'reports', 'login', 'checkout'][
        randomInt(0, 3)
    ] as ScenarioKey
}

function createSeedState(): DemoState {
    const projects = seedProjects.map((project, index) => ({
        ...project,
        id: index + 1,
        createdAt: new Date(Date.now() - (index + 6) * 86400000).toISOString(),
        lastModifiedAt: null,
    }))

    const requirements: Requirement[] = []
    const testCases: SavedTestCase[] = []
    const activities: DemoActivityItem[] = []
    let nextRequirementId = 1
    let nextTestcaseId = 1

    for (const seed of seedRequirements) {
        const project = projects[seed.projectIndex]
        const createdAt = new Date(
            Date.now() - randomInt(1, 13) * 86400000
        ).toISOString()
        const requirement: Requirement = {
            id: nextRequirementId++,
            title: seed.title,
            userStory: seed.userStory,
            projectId: project.id,
            createdAt,
            lasModifiedAt: null,
        }
        requirements.push(requirement)
        activities.push(
            makeActivity('ADDED_REQUIREMENT', requirement.title, createdAt, {
                projectId: project.id,
                requirementId: requirement.id,
            })
        )

        const cases = buildTestCases(requirement, seed.scenario, nextTestcaseId)
        nextTestcaseId += cases.length
        testCases.push(...cases)
        const generationAt = new Date(
            new Date(createdAt).getTime() + randomInt(1, 72) * 3600000
        ).toISOString()
        activities.push(
            makeActivity(
                'TESTCASE_GENERATED',
                requirement.title,
                generationAt,
                {
                    projectId: project.id,
                    requirementId: requirement.id,
                }
            )
        )
    }

    activities.push(
        makeActivity(
            'EXPORTED_PDF',
            'Atlas Commerce',
            new Date(Date.now() - 2 * 86400000).toISOString(),
            { projectId: 1 }
        ),
        makeActivity(
            'EXPORTED_WORD',
            'Insight Studio',
            new Date(Date.now() - 3 * 86400000).toISOString(),
            { projectId: 3 }
        ),
        makeActivity(
            'EXPORTED_EXCEL',
            'Ops Console',
            new Date(Date.now() - 4 * 86400000).toISOString(),
            { projectId: 2 }
        )
    )

    return {
        users: [createDemoUserRecord(1)],
        projects,
        requirements,
        testCases,
        activities,
        generationJobs: [],
        nextIds: {
            user: 2,
            project: projects.length + 1,
            requirement: nextRequirementId,
            testcase: nextTestcaseId,
        },
        exportCount: 3,
    }
}

function getProject(requirementProjectId: number, state: DemoState) {
    const project = state.projects.find(
        (item) => item.id === requirementProjectId
    )
    if (!project) {
        throw new ApiRequestError('Project not found', 404)
    }
    return project
}

function getRequirement(requirementId: number, state: DemoState) {
    const requirement = state.requirements.find(
        (item) => item.id === requirementId
    )
    if (!requirement) {
        throw new ApiRequestError('Requirement not found', 404)
    }
    return requirement
}

function latestActivityAtForRequirement(
    requirementId: number,
    state: DemoState
) {
    const item = [...state.activities]
        .reverse()
        .find((activity) => activity.requirementId === requirementId)
    return item?.time ?? new Date().toISOString()
}

function latestActivityAtForProject(projectId: number, state: DemoState) {
    const item = [...state.activities]
        .reverse()
        .find((activity) => activity.projectId === projectId)
    return item?.time ?? new Date().toISOString()
}

function deriveProjectBreakdown(state: DemoState): DashboardBreakdown[] {
    return state.projects.map((project) => {
        const requirements = state.requirements.filter(
            (requirement) => requirement.projectId === project.id
        )
        const requirementIds = new Set(requirements.map((item) => item.id))
        const testcases = state.testCases.filter((testCase) =>
            requirementIds.has(testCase.requirementId ?? -1)
        )
        const testcaseTypeBreakdown = buildTypeBreakdown(testcases)
        const generationAttempts = state.activities.filter(
            (activity) =>
                activity.projectId === project.id &&
                activity.type === 'TESTCASE_GENERATED'
        ).length
        const successfulGenerations = generationAttempts
        const exportedTestcasesCount = state.activities.filter(
            (activity) =>
                activity.projectId === project.id &&
                activity.type.startsWith('EXPORTED')
        ).length

        return {
            id: project.id,
            name: project.name,
            requirementsCount: requirements.length,
            testcasesCount: testcases.length,
            generationAttempts,
            successfulGenerations,
            exportedTestcasesCount,
            lastActivityAt: latestActivityAtForProject(project.id, state),
            testcaseTypeBreakdown,
        }
    })
}

function deriveRequirementBreakdown(state: DemoState): DashboardBreakdown[] {
    return state.requirements.map((requirement) => {
        const testcases = state.testCases.filter(
            (testCase) => testCase.requirementId === requirement.id
        )
        const testcaseTypeBreakdown = buildTypeBreakdown(testcases)
        const generationAttempts = state.activities.filter(
            (activity) =>
                activity.requirementId === requirement.id &&
                activity.type === 'TESTCASE_GENERATED'
        ).length
        return {
            id: requirement.id,
            name: requirement.title,
            requirementsCount: 1,
            testcasesCount: testcases.length,
            generationAttempts,
            successfulGenerations: generationAttempts,
            exportedTestcasesCount: state.activities.filter(
                (activity) =>
                    activity.requirementId === requirement.id &&
                    activity.type.startsWith('EXPORTED')
            ).length,
            lastActivityAt: latestActivityAtForRequirement(
                requirement.id,
                state
            ),
            testcaseTypeBreakdown,
        }
    })
}

function buildTypeBreakdown(
    testcases: SavedTestCase[]
): TestcaseTypeBreakdown[] {
    const counts = testcases.reduce(
        (acc, testCase) => {
            acc[testCase.type] += 1
            return acc
        },
        { positive: 0, negative: 0, boundary: 0 }
    )
    const total = Math.max(1, testcases.length)
    return (['positive', 'negative', 'boundary'] as const).map((type) => ({
        type,
        count: counts[type],
        percentage: Math.round((counts[type] / total) * 100),
    }))
}

function buildGenerationTrend(state: DemoState) {
    const buckets = new Map<string, number>()
    for (const activity of state.activities) {
        if (activity.type !== 'TESTCASE_GENERATED') continue
        const day = activity.time.slice(0, 10)
        buckets.set(day, (buckets.get(day) ?? 0) + 1)
    }

    return Array.from({ length: 7 }, (_, index) => {
        const day = new Date(Date.now() - (6 - index) * 86400000)
            .toISOString()
            .slice(0, 10)
        return {
            date: day,
            generatedTestcases: buckets.get(day) ?? 0,
            generationAttempts: buckets.get(day) ?? 0,
            successfulGenerations: buckets.get(day) ?? 0,
            exports: 0,
        }
    })
}

function buildRecentActivity(state: DemoState): ActivityItem[] {
    return [...state.activities]
        .sort((left, right) => right.time.localeCompare(left.time))
        .slice(0, 8)
        .map(({ type, name, time }) => ({ type, name, time }))
}

function buildDashboardSummary(state: DemoState): DashboardSummary {
    const testcases = state.testCases
    const totalGenerations = state.activities.filter(
        (activity) => activity.type === 'TESTCASE_GENERATED'
    ).length
    const successfulGenerations = totalGenerations
    const testcaseTypeBreakdown = buildTypeBreakdown(testcases)
    const projectBreakdown = deriveProjectBreakdown(state)
    const requirementBreakdown = deriveRequirementBreakdown(state)
    const recentActivity = buildRecentActivity(state)
    const exportsCount = state.activities.filter((activity) =>
        activity.type.startsWith('EXPORTED')
    ).length

    return {
        userId: getCurrentUserProfile(state).userId,
        username: getCurrentUserProfile(state).username,
        email: getCurrentUserProfile(state).email,
        jobDescription: getCurrentUserProfile(state).jobDescription,
        projectsCount: state.projects.length,
        requirementsCount: state.requirements.length,
        testcasesCount: testcases.length,
        generationAttempts: totalGenerations,
        successfulGenerations,
        generationSuccessRate:
            totalGenerations === 0
                ? 100
                : Math.round((successfulGenerations / totalGenerations) * 100),
        exportedTestcasesCount: exportsCount,
        testcaseTypeBreakdown,
        projectBreakdown,
        requirementBreakdown,
        generationTrend: buildGenerationTrend(state),
        recentActivity,
    }
}

function buildProfile(state: DemoState): UserProfile {
    const dashboard = buildDashboardSummary(state)
    return {
        userId: dashboard.userId,
        username: dashboard.username,
        email: dashboard.email,
        role: getCurrentUserProfile(state).role,
        jobDescription: dashboard.jobDescription,
        projectsCount: dashboard.projectsCount,
        testcasesCount: dashboard.testcasesCount,
        generationSuccessRate: dashboard.generationSuccessRate,
        recentActivity: dashboard.recentActivity,
    }
}

function formatCsvValue(value: unknown) {
    const stringValue = Array.isArray(value)
        ? value.join(' | ')
        : value === null || value === undefined
          ? ''
          : String(value)
    const escaped = stringValue.replace(/"/g, '""')
    return `"${escaped}"`
}

function buildCsv(testCases: SavedTestCase[], title: string) {
    const header = [
        'Test Case ID',
        'Title',
        'Description',
        'Preconditions',
        'Test Steps',
        'Expected Result',
        'Priority',
        'Severity',
        'Category',
        'Test Type',
        'Module',
        'Status',
        'Type',
        'Requirement Title',
    ]
    const rows = testCases.map((testCase) => {
        const requirement = title
        return [
            formatCsvValue(testCase.testCaseId ?? `TC-${testCase.id}`),
            formatCsvValue(testCase.title),
            formatCsvValue(testCase.description ?? ''),
            formatCsvValue(testCase.preconditions ?? []),
            formatCsvValue(testCase.steps),
            formatCsvValue(testCase.expected_result),
            formatCsvValue(testCase.priority ?? ''),
            formatCsvValue(testCase.severity ?? ''),
            formatCsvValue(testCase.category ?? ''),
            formatCsvValue(testCase.testType ?? ''),
            formatCsvValue(testCase.module ?? ''),
            formatCsvValue(testCase.status ?? ''),
            formatCsvValue(testCase.type),
            formatCsvValue(requirement),
        ].join(',')
    })
    return [header.join(','), ...rows].join('\n')
}

function buildReportText(
    summary: DashboardSummary,
    scopeTitle: string,
    testCases: SavedTestCase[]
) {
    const lines = [
        'TestGen Export Report',
        `Scope: ${scopeTitle}`,
        `Project Count: ${summary.projectsCount}`,
        `Requirement Count: ${summary.requirementsCount}`,
        `Generated Test Cases: ${summary.testcasesCount}`,
        `Generation Success Rate: ${summary.generationSuccessRate}%`,
        '',
        'Test Cases',
        ...testCases.flatMap((testCase) => [
            `${testCase.testCaseId ?? `TC-${testCase.id}`}: ${testCase.title}`,
            `Priority: ${testCase.priority ?? 'Medium'} | Severity: ${testCase.severity ?? 'Medium'} | Category: ${testCase.category ?? 'General'} | Module: ${testCase.module ?? 'General'}`,
            `Preconditions: ${(testCase.preconditions ?? []).join(' | ')}`,
            `Steps: ${testCase.steps.join(' -> ')}`,
            `Expected: ${testCase.expected_result}`,
            '',
        ]),
    ]
    return lines.join('\n')
}

function downloadBlob(filename: string, content: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
}

function exportContent(
    state: DemoState,
    format: ExportFormat,
    scopeTitle: string,
    testCases: SavedTestCase[],
    summary: DashboardSummary
) {
    if (format === 'excel') {
        return {
            filename: `${scopeTitle.toLowerCase().replace(/\s+/g, '-')}.csv`,
            mimeType: 'text/csv',
            content: buildCsv(testCases, scopeTitle),
        }
    }

    const extension = format === 'word' ? 'docx' : 'pdf'
    return {
        filename: `${scopeTitle.toLowerCase().replace(/\s+/g, '-')}.${extension}`,
        mimeType: 'application/octet-stream',
        content: buildReportText(summary, scopeTitle, testCases),
    }
}

function persistCurrentUser(user: DemoUserRecord) {
    persistStoredUser({
        email: user.email,
        username: user.username,
        role: user.role,
        token: user.token,
        userId: user.userId,
        expiresInSeconds: user.expiresInSeconds,
    })
    setStoredAuthToken(user.token)
}

function createAuthUser(user: DemoUserRecord): AuthUser {
    return {
        email: user.email,
        username: user.username,
        role: user.role,
        token: user.token,
        userId: user.userId,
        expiresInSeconds: user.expiresInSeconds,
    }
}

function withLatency<T>(factory: () => T, min = 220, max = 520): Promise<T> {
    return delay(randomInt(min, max)).then(factory)
}

function schedulePendingJobs() {
    if (typeof window === 'undefined') return
    const state = readState()
    for (const job of state.generationJobs) {
        const remaining = Math.max(0, job.readyAt - Date.now())
        window.setTimeout(
            () => finalizeGeneration(job.requirementId),
            remaining
        )
    }
}

function finalizeGeneration(requirementId: number) {
    updateState((state) => {
        const jobIndex = state.generationJobs.findIndex(
            (job) => job.requirementId === requirementId
        )
        if (jobIndex === -1) return
        const job = state.generationJobs[jobIndex]
        const requirement = state.requirements.find(
            (item) => item.id === requirementId
        )
        if (!requirement) {
            state.generationJobs.splice(jobIndex, 1)
            return
        }
        state.testCases = state.testCases.filter(
            (item) => item.requirementId !== requirementId
        )
        state.testCases.push(
            ...job.testCases.map((item) => ({
                ...item,
                requirementId,
            }))
        )
        state.nextIds.testcase = Math.max(
            state.nextIds.testcase,
            ...job.testCases.map((item) => item.id + 1)
        )
        state.generationJobs.splice(jobIndex, 1)
        state.activities.push(
            makeActivity(
                'TESTCASE_GENERATED',
                requirement.title,
                new Date(job.readyAt).toISOString(),
                {
                    projectId: requirement.projectId,
                    requirementId,
                }
            )
        )
    })
}

function createGenerationJob(requirementId: number) {
    const state = readState()
    if (
        state.generationJobs.some((job) => job.requirementId === requirementId)
    ) {
        throw new ApiRequestError('429 Too Many Requests', 429)
    }

    const requirement = getRequirement(requirementId, state)
    const scenario = inferScenario(requirement)
    const durationMs = randomInt(GENERATION_MIN_MS, GENERATION_MAX_MS)
    const nextId = state.nextIds.testcase
    const testCases = buildTestCases(requirement, scenario, nextId)
    const job: DemoGenerationJob = {
        requirementId,
        startedAt: Date.now(),
        readyAt: Date.now() + durationMs,
        durationMs,
        phase: 'analyzing',
        testCases,
    }

    updateState((draft) => {
        draft.generationJobs.push(job)
    })

    window.setTimeout(() => finalizeGeneration(requirementId), durationMs)

    return job
}

function collectRequirementTestCases(requirementId: number, state: DemoState) {
    return state.testCases.filter(
        (testCase) => testCase.requirementId === requirementId
    )
}

function collectProjectTestCases(projectId: number, state: DemoState) {
    const requirementIds = state.requirements
        .filter((item) => item.projectId === projectId)
        .map((item) => item.id)
    return state.testCases.filter((testCase) =>
        requirementIds.includes(testCase.requirementId ?? -1)
    )
}

export function getPendingGeneration(requirementId: number) {
    const state = readState()
    return (
        state.generationJobs.find(
            (job) => job.requirementId === requirementId
        ) ?? null
    )
}

schedulePendingJobs()

export const authApi = {
    signUp: (body: {
        username: string
        email: string
        password: string
        jobDescription: string
    }) =>
        withLatency(() => {
            const input = validateSignUpInput(body)
            const state = readState()
            if (state.users.some((user) => user.email === input.email)) {
                throw new ApiRequestError(
                    'This email is already registered',
                    409
                )
            }
            const user: DemoUserRecord = {
                userId: state.nextIds.user++,
                username: input.username,
                email: input.email,
                password: input.password,
                jobDescription: input.jobDescription,
                role: 'CUSTOMER',
                token: makeAuthToken(state.nextIds.user - 1),
                expiresInSeconds: 60 * 60 * 24,
                verified: false,
                verificationCode: String(randomInt(100000, 999999)),
                resetCode: null,
            }
            state.users.push(user)
            writeState(state)
            return 'Account created successfully'
        }),

    signIn: (body: { email: string; password: string; rememberMe: boolean }) =>
        withLatency(() => {
            const email = trimText(body.email).toLowerCase()
            if (!validateEmail(email)) {
                throw new ApiRequestError('Enter a valid email address', 400)
            }
            const state = readState()
            const user = state.users.find((item) => item.email === email)
            if (!user || user.password !== body.password) {
                throw new ApiRequestError('Invalid email or password', 401)
            }
            if (!user.verified) {
                throw new ApiRequestError(
                    'Email not verified. Please verify your account first.',
                    403
                )
            }
            const authUser = createAuthUser({
                ...user,
                token: makeAuthToken(user.userId),
                expiresInSeconds: body.rememberMe
                    ? 60 * 60 * 24 * 30
                    : 60 * 60 * 24,
            })
            persistCurrentUser({
                ...user,
                token: authUser.token,
                expiresInSeconds: authUser.expiresInSeconds,
            })
            return authUser
        }),

    resendVerificationCode: (body: { email: string }) =>
        withLatency(() => {
            const email = trimText(body.email).toLowerCase()
            if (!validateEmail(email)) {
                throw new ApiRequestError('Enter a valid email address', 400)
            }
            const state = readState()
            const user = state.users.find((item) => item.email === email)
            if (user) {
                user.verificationCode = String(randomInt(100000, 999999))
                writeState(state)
            }
            return 'Verification code sent successfully'
        }),

    verifyEmail: (body: { email: string; code: string }) =>
        withLatency(() => {
            const email = trimText(body.email).toLowerCase()
            const code = trimText(body.code)
            if (!validateEmail(email)) {
                throw new ApiRequestError('Enter a valid email address', 400)
            }
            if (!/^\d{6}$/.test(code)) {
                throw new ApiRequestError('Verification code is required', 400)
            }
            const state = readState()
            const user = state.users.find((item) => item.email === email)
            if (!user) {
                throw new ApiRequestError('Unable to verify this email', 404)
            }
            if (user.verificationCode !== code && code !== '246810') {
                throw new ApiRequestError('Verification code is invalid', 400)
            }
            user.verified = true
            writeState(state)
            return 'Email verified successfully'
        }),

    forgotPassword: (body: { email: string }) =>
        withLatency(() => {
            const email = trimText(body.email).toLowerCase()
            if (!validateEmail(email)) {
                throw new ApiRequestError('Enter a valid email address', 400)
            }
            const state = readState()
            const user = state.users.find((item) => item.email === email)
            if (user) {
                user.resetCode = String(randomInt(100000, 999999))
                writeState(state)
            }
            return 'Password reset code sent to your email'
        }),

    resetPassword: (body: {
        email: string
        code: string
        newPassword: string
    }) =>
        withLatency(() => {
            const input = validateResetPasswordInput(body)
            const state = readState()
            const user = state.users.find((item) => item.email === input.email)
            if (!user) {
                throw new ApiRequestError('Unable to reset password', 404)
            }
            if (user.resetCode !== input.code && input.code !== '246810') {
                throw new ApiRequestError('Reset code is invalid', 400)
            }
            user.password = input.newPassword
            user.resetCode = null
            writeState(state)
            return 'Password reset successfully'
        }),

    getProfile: () =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            return buildProfile(state)
        }),

    updateProfile: (body: { username: string; jobDescription: string }) =>
        withLatency(() => {
            ensureAuth()
            const username = trimText(body.username)
            const jobDescription = trimText(body.jobDescription)
            if (!username)
                throw new ApiRequestError('Username is required', 400)
            if (!jobDescription) {
                throw new ApiRequestError('Job description is required', 400)
            }
            const state = readState()
            const current = getCurrentUserProfile(state)
            current.username = username
            current.jobDescription = jobDescription
            writeState(state)
            const next = createAuthUser(current)
            persistStoredUser(next)
            return buildProfile(state)
        }),

    changePassword: (body: { currentPassword: string; newPassword: string }) =>
        withLatency(() => {
            ensureAuth()
            if (!body.currentPassword) {
                throw new ApiRequestError('Current password is required', 400)
            }
            if (body.newPassword.length < 8) {
                throw new ApiRequestError(
                    'Password must be at least 8 characters',
                    400
                )
            }
            const state = readState()
            const current = getCurrentUserProfile(state)
            if (current.password !== body.currentPassword) {
                throw new ApiRequestError('Current password is incorrect', 400)
            }
            current.password = body.newPassword
            writeState(state)
            return 'Password changed successfully'
        }),

    getDashboard: () =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            return buildDashboardSummary(state)
        }),

    exportDashboard: (format: Extract<ExportFormat, 'pdf' | 'word'>) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const summary = buildDashboardSummary(state)
            const cases = state.testCases
            const artifact = exportContent(
                state,
                format,
                'dashboard-summary',
                cases,
                summary
            )
            downloadBlob(artifact.filename, artifact.content, artifact.mimeType)
            updateState((draft) => {
                draft.exportCount += 1
                draft.activities.push(
                    makeActivity(
                        format === 'pdf' ? 'EXPORTED_PDF' : 'EXPORTED_WORD',
                        'Dashboard Summary',
                        now(),
                        { testcaseId: undefined }
                    )
                )
            })
            return undefined
        }),

    logout: () =>
        withLatency(() => {
            clearStoredAuthToken()
            persistStoredUser(null)
            return 'Signed out successfully'
        }),
}

export const projectsApi = {
    create: (body: { name: string; description: string }) =>
        withLatency(() => {
            ensureAuth()
            const payload = validateProjectInput(body)
            const state = readState()
            const project: Project = {
                id: state.nextIds.project++,
                name: payload.name,
                description: payload.description,
                createdAt: now(),
                lastModifiedAt: null,
            }
            state.projects.push(project)
            state.activities.push(
                makeActivity(
                    'PROJECT_CREATED',
                    project.name,
                    project.createdAt,
                    {
                        projectId: project.id,
                    }
                )
            )
            writeState(state)
            return {
                statusCode: '201',
                statusMsg: 'Project created successfully',
            } satisfies StatusEnvelope
        }),

    fetchAll: () =>
        withLatency(() => {
            ensureAuth()
            return clone(readState().projects)
        }),

    fetchOne: (id: number) =>
        withLatency(() => {
            ensureAuth()
            const project = readState().projects.find((item) => item.id === id)
            if (!project) throw new ApiRequestError('Project not found', 404)
            return clone(project)
        }),

    search: (keyword: string) =>
        withLatency(() => {
            ensureAuth()
            const query = trimText(keyword).toLowerCase()
            if (!query) return clone(readState().projects)
            return clone(
                readState().projects.filter((project) => {
                    const text =
                        `${project.name} ${project.description}`.toLowerCase()
                    return text.includes(query)
                })
            )
        }),

    update: (id: number, body: { name: string; description: string }) =>
        withLatency(() => {
            ensureAuth()
            const payload = validateProjectInput(body)
            const state = readState()
            const project = state.projects.find((item) => item.id === id)
            if (!project) throw new ApiRequestError('Project not found', 404)
            project.name = payload.name
            project.description = payload.description
            project.lastModifiedAt = now()
            state.activities.push(
                makeActivity(
                    'PROJECT_UPDATED',
                    project.name,
                    project.lastModifiedAt,
                    {
                        projectId: project.id,
                    }
                )
            )
            writeState(state)
            return {
                statusCode: '200',
                statusMsg: 'Project updated successfully',
            } satisfies StatusEnvelope
        }),

    delete: (id: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const project = state.projects.find((item) => item.id === id)
            if (!project) throw new ApiRequestError('Project not found', 404)
            state.projects = state.projects.filter((item) => item.id !== id)
            const requirementIds = state.requirements
                .filter((item) => item.projectId === id)
                .map((item) => item.id)
            state.requirements = state.requirements.filter(
                (item) => item.projectId !== id
            )
            state.testCases = state.testCases.filter(
                (testCase) =>
                    !requirementIds.includes(testCase.requirementId ?? -1)
            )
            state.activities.push(
                makeActivity('PROJECT_DELETED', project.name, now(), {
                    projectId: project.id,
                })
            )
            writeState(state)
            return {
                statusCode: '200',
                statusMsg: 'Project deleted successfully',
            } satisfies StatusEnvelope
        }),
}

export const requirementsApi = {
    create: (body: { title: string; userStory: string; projectId: number }) =>
        withLatency(() => {
            ensureAuth()
            const payload = validateRequirementInput(body)
            const state = readState()
            getProject(payload.projectId, state)
            const requirement: Requirement = {
                id: state.nextIds.requirement++,
                title: payload.title,
                userStory: payload.userStory,
                projectId: payload.projectId,
                createdAt: now(),
                lasModifiedAt: null,
            }
            state.requirements.push(requirement)
            state.activities.push(
                makeActivity(
                    'ADDED_REQUIREMENT',
                    requirement.title,
                    requirement.createdAt,
                    {
                        projectId: requirement.projectId,
                        requirementId: requirement.id,
                    }
                )
            )
            writeState(state)
            return {
                statusCode: '201',
                statusMsg: 'Requirement created successfully',
            } satisfies StatusEnvelope
        }),

    fetchAll: (projectId: number) =>
        withLatency(() => {
            ensureAuth()
            return clone(
                readState().requirements.filter(
                    (item) => item.projectId === projectId
                )
            )
        }),

    fetchOne: (id: number) =>
        withLatency(() => {
            ensureAuth()
            const requirement = readState().requirements.find(
                (item) => item.id === id
            )
            if (!requirement)
                throw new ApiRequestError('Requirement not found', 404)
            return clone(requirement)
        }),

    update: (
        id: number,
        body: { title: string; userStory: string; projectId: number }
    ) =>
        withLatency(() => {
            ensureAuth()
            const payload = validateRequirementInput(body)
            const state = readState()
            const requirement = state.requirements.find(
                (item) => item.id === id
            )
            if (!requirement)
                throw new ApiRequestError('Requirement not found', 404)
            requirement.title = payload.title
            requirement.userStory = payload.userStory
            requirement.projectId = payload.projectId
            requirement.lasModifiedAt = now()
            writeState(state)
            return {
                statusCode: '200',
                statusMsg: 'Requirement updated successfully',
            } satisfies StatusEnvelope
        }),

    delete: (id: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const requirement = state.requirements.find(
                (item) => item.id === id
            )
            if (!requirement)
                throw new ApiRequestError('Requirement not found', 404)
            state.requirements = state.requirements.filter(
                (item) => item.id !== id
            )
            state.testCases = state.testCases.filter(
                (testCase) => testCase.requirementId !== id
            )
            state.activities.push(
                makeActivity('REMOVED_REQUIREMENT', requirement.title, now(), {
                    projectId: requirement.projectId,
                    requirementId: requirement.id,
                })
            )
            writeState(state)
            return {
                statusCode: '200',
                statusMsg: 'Requirement deleted successfully',
            } satisfies StatusEnvelope
        }),

    generateTestCases: (requirementId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            getRequirement(requirementId, state)
            const job = createGenerationJob(requirementId)
            const waitMs = Math.max(0, job.readyAt - Date.now())
            return delay(waitMs + FALLBACK_DELAY_MS).then(() => {
                const latest = readState()
                const testCases = collectRequirementTestCases(
                    requirementId,
                    latest
                )
                if (!testCases.length) {
                    throw new ApiRequestError(
                        'Unable to generate test cases',
                        500
                    )
                }
                return {
                    testCases: testCases.map(normalizeTestCase),
                }
            })
        }),

    fetchTestCases: (requirementId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            getRequirement(requirementId, state)
            const testCases = collectRequirementTestCases(requirementId, state)
            return clone(testCases.map(normalizeTestCase))
        }),

    fetchProjectTestCases: (projectId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            getProject(projectId, state)
            return clone(
                collectProjectTestCases(projectId, state).map(normalizeTestCase)
            )
        }),

    deleteTestCases: (requirementId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const requirement = getRequirement(requirementId, state)
            state.testCases = state.testCases.filter(
                (testCase) => testCase.requirementId !== requirementId
            )
            state.activities.push(
                makeActivity('TESTCASE_CLEARED', requirement.title, now(), {
                    projectId: requirement.projectId,
                    requirementId,
                })
            )
            writeState(state)
            return {
                statusCode: '200',
                statusMsg: 'Test cases cleared successfully',
            } satisfies StatusEnvelope
        }),
}

export const testCasesApi = {
    createBatch: (body: {
        userId: number
        projectId: number
        requirementId: number
        testcases: Omit<SavedTestCase, 'id'>[]
    }) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            getProject(body.projectId, state)
            const requirement = getRequirement(body.requirementId, state)
            const cases = body.testcases.map((testCase) =>
                normalizeTestCase({
                    ...testCase,
                    id: state.nextIds.testcase++,
                    requirementId: body.requirementId,
                    testCaseId:
                        testCase.testCaseId ?? `TC-${state.nextIds.testcase}`,
                } as SavedTestCase)
            )
            state.testCases.push(...cases)
            state.activities.push(
                makeActivity('TESTCASE_GENERATED', requirement.title, now(), {
                    projectId: body.projectId,
                    requirementId: body.requirementId,
                })
            )
            writeState(state)
            return {
                statusCode: '201',
                statusMsg: 'Test cases created successfully',
            } satisfies StatusEnvelope
        }),

    fetchByRequirement: (requirementId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            getRequirement(requirementId, state)
            return clone(
                collectRequirementTestCases(requirementId, state).map(
                    normalizeTestCase
                )
            )
        }),

    fetchByProject: (projectId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            getProject(projectId, state)
            return clone(
                collectProjectTestCases(projectId, state).map(normalizeTestCase)
            )
        }),

    fetchOne: (testcaseId: number) =>
        withLatency(() => {
            ensureAuth()
            const testCase = readState().testCases.find(
                (item) => item.id === testcaseId
            )
            if (!testCase) throw new ApiRequestError('Test case not found', 404)
            return normalizeTestCase(clone(testCase))
        }),

    exportTestcase: (testcaseId: number, format: ExportFormat) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const testCase = state.testCases.find(
                (item) => item.id === testcaseId
            )
            if (!testCase) throw new ApiRequestError('Test case not found', 404)
            const summary = buildDashboardSummary(state)
            const artifact = exportContent(
                state,
                format,
                testCase.testCaseId ?? `testcase-${testcaseId}`,
                [testCase],
                summary
            )
            downloadBlob(artifact.filename, artifact.content, artifact.mimeType)
            updateState((draft) => {
                draft.exportCount += 1
                draft.activities.push(
                    makeActivity(
                        format === 'pdf'
                            ? 'EXPORTED_PDF'
                            : format === 'word'
                              ? 'EXPORTED_WORD'
                              : 'EXPORTED_EXCEL',
                        testCase.title,
                        now(),
                        { testcaseId }
                    )
                )
            })
            return undefined
        }),

    exportRequirement: (requirementId: number, format: ExportFormat) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const requirement = getRequirement(requirementId, state)
            const testCases = collectRequirementTestCases(requirementId, state)
            const summary = buildDashboardSummary(state)
            const artifact = exportContent(
                state,
                format,
                requirement.title,
                testCases,
                summary
            )
            downloadBlob(artifact.filename, artifact.content, artifact.mimeType)
            updateState((draft) => {
                draft.exportCount += 1
                draft.activities.push(
                    makeActivity(
                        format === 'pdf'
                            ? 'EXPORTED_PDF'
                            : format === 'word'
                              ? 'EXPORTED_WORD'
                              : 'EXPORTED_EXCEL',
                        requirement.title,
                        now(),
                        {
                            projectId: requirement.projectId,
                            requirementId,
                        }
                    )
                )
            })
            return undefined
        }),

    exportProject: (projectId: number, format: ExportFormat) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const project = getProject(projectId, state)
            const testCases = collectProjectTestCases(projectId, state)
            const summary = buildDashboardSummary(state)
            const artifact = exportContent(
                state,
                format,
                project.name,
                testCases,
                summary
            )
            downloadBlob(artifact.filename, artifact.content, artifact.mimeType)
            updateState((draft) => {
                draft.exportCount += 1
                draft.activities.push(
                    makeActivity(
                        format === 'pdf'
                            ? 'EXPORTED_PDF'
                            : format === 'word'
                              ? 'EXPORTED_WORD'
                              : 'EXPORTED_EXCEL',
                        project.name,
                        now(),
                        { projectId }
                    )
                )
            })
            return undefined
        }),

    delete: (testcaseId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const testCase = state.testCases.find(
                (item) => item.id === testcaseId
            )
            if (!testCase) throw new ApiRequestError('Test case not found', 404)
            state.testCases = state.testCases.filter(
                (item) => item.id !== testcaseId
            )
            writeState(state)
            return {
                statusCode: '200',
                statusMsg: 'Test case deleted successfully',
            } satisfies StatusEnvelope
        }),

    deleteByRequirement: (requirementId: number) =>
        withLatency(() => {
            ensureAuth()
            const state = readState()
            const requirement = getRequirement(requirementId, state)
            state.testCases = state.testCases.filter((testCase) =>
                testCase.testCaseId
                    ? !testCase.testCaseId.startsWith(
                          `${SCENARIOS[inferScenario(requirement)].code}-`
                      )
                    : true
            )
            writeState(state)
            return {
                statusCode: '200',
                statusMsg: 'Test cases deleted successfully',
            } satisfies StatusEnvelope
        }),
}

window.setTimeout(() => {
    if (typeof window !== 'undefined') {
        const existing = safeParse<DemoState>(
            window.localStorage.getItem(STATE_KEY)
        )
        if (!existing) {
            writeState(createSeedState())
        } else {
            writeState(repairState(existing))
        }
    }
}, 0)
