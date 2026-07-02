export type { AuthToken } from './auth'

export interface Project {
    id: number
    name: string
    description: string
    createdAt: string
    lastModifiedAt: string | null
}

export interface Requirement {
    id: number
    title: string
    userStory: string
    projectId: number
    createdAt: string
    lasModifiedAt: string | null
}

export type TestCaseType = 'positive' | 'negative' | 'boundary'

export interface GeneratedTestCase {
    testCaseId?: string
    requirementId?: number
    title: string
    description?: string
    preconditions?: string[]
    type: TestCaseType
    steps: string[]
    expected_result: string
    priority?: 'Critical' | 'High' | 'Medium' | 'Low'
    severity?: 'Critical' | 'High' | 'Medium' | 'Low'
    category?: string
    testType?: string
    module?: string
    status?: string
}

export interface SavedTestCase extends GeneratedTestCase {
    id: number
}

export interface AuthUser {
    email: string
    username?: string
    role: string
    token: string
    userId: number
    expiresInSeconds?: number
}

export interface ActivityItem {
    type: string
    name: string
    time: string
}

export interface UserProfile {
    userId: number
    username: string
    email: string
    role: string
    jobDescription: string
    projectsCount: number
    testcasesCount: number
    generationSuccessRate: number
    recentActivity: ActivityItem[]
}

export interface TestcaseTypeBreakdown {
    type: string
    count: number
    percentage: number
}

export interface DashboardBreakdown {
    id: number
    name: string
    requirementsCount: number
    testcasesCount: number
    generationAttempts: number
    successfulGenerations: number
    exportedTestcasesCount: number
    lastActivityAt: string
    testcaseTypeBreakdown: TestcaseTypeBreakdown[]
}

export interface GenerationTrendItem {
    date: string
    generatedTestcases: number
    generationAttempts: number
    successfulGenerations: number
    exports: number
}

export interface DashboardSummary {
    userId: number
    username: string
    email: string
    jobDescription: string
    projectsCount: number
    requirementsCount: number
    testcasesCount: number
    generationAttempts: number
    successfulGenerations: number
    generationSuccessRate: number
    exportedTestcasesCount: number
    testcaseTypeBreakdown: TestcaseTypeBreakdown[]
    projectBreakdown: DashboardBreakdown[]
    requirementBreakdown: DashboardBreakdown[]
    generationTrend: GenerationTrendItem[]
    recentActivity: ActivityItem[]
}

export type ExportFormat = 'excel' | 'pdf' | 'word'

export interface ApiError {
    apiPath: string
    errorCode: string
    errorMessage: string
    errorTime: string
}
