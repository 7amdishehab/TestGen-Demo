import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { InlineField } from '../components/InlineField'
import { PromptTextarea } from '../components/PromptTextarea'
import { ROUTES } from '../../../constants/routes'
import { CiCircleAlert } from 'react-icons/ci'
import { BsStars } from 'react-icons/bs'
import { LuClipboardList, LuPencil, LuTrash2, LuX } from 'react-icons/lu'
import { PageHeader } from '../../app/shared/components/PageHeader'
import { AppCard } from '../../app/shared/components/AppCard'
import { AppBadge } from '../../app/shared/components/AppBadge'
import { IconButton } from '../../app/shared/components/IconButton'
import { Toast } from '../../../components/ui/Toast'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { AppSelect } from '../../../components/ui/AppSelect'
import {
    getPendingGeneration,
    projectsApi,
    requirementsApi,
    testCasesApi,
} from '../../../lib/apiClient'
import { Skeleton } from '../../../components/ui/Skeleton'
import type { Project, Requirement, SavedTestCase } from '../../../types'
import { EmptyState } from '../../app/shared/components/EmptyState'

type RequirementForm = {
    title: string
    userStory: string
}

const emptyForm: RequirementForm = {
    title: '',
    userStory: '',
}

function getErrorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Something went wrong'
}

const generationPhases = [
    'Analyzing requirements...',
    'Mapping intent and edge cases...',
    'Generating realistic test cases...',
    'Finalizing response...',
]

function getPhaseFromProgress(progress: number) {
    if (progress < 25) return generationPhases[0]
    if (progress < 55) return generationPhases[1]
    if (progress < 85) return generationPhases[2]
    return generationPhases[3]
}

function MetaPill({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border border-(--landing-border) bg-(--landing-background)/30 px-3 py-2">
            <div className="text-[10px] tracking-[0.18em] text-(--landing-subtle) uppercase">
                {label}
            </div>
            <div className="mt-1 text-xs font-semibold text-(--landing-text)">
                {value}
            </div>
        </div>
    )
}

function testCaseVariant(type: SavedTestCase['type']) {
    if (type === 'positive') return 'success'
    if (type === 'negative') return 'danger'
    return 'neutral'
}

function formatTestCaseType(type: SavedTestCase['type']) {
    return type.charAt(0).toUpperCase() + type.slice(1)
}

export function UploadRequirementsPage() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const projectId = Number(searchParams.get('projectId'))
    const [project, setProject] = useState<Project | null>(null)
    const [projectsList, setProjectsList] = useState<Project[] | null>(null)
    const [selectedProjectForOpen, setSelectedProjectForOpen] = useState<
        number | null
    >(null)
    const [requirements, setRequirements] = useState<Requirement[]>([])
    const [selectedRequirementId, setSelectedRequirementId] = useState<
        number | null
    >(null)
    const [testCases, setTestCases] = useState<SavedTestCase[]>([])
    const [form, setForm] = useState<RequirementForm>(emptyForm)
    const [editingRequirement, setEditingRequirement] =
        useState<Requirement | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [generationPhase, setGenerationPhase] = useState(generationPhases[0])
    const [generationProgress, setGenerationProgress] = useState(0)
    const [generationStartedAt, setGenerationStartedAt] = useState(0)
    const [error, setError] = useState<string | null>(null)
    const [toast, setToast] = useState<{
        variant: 'success' | 'error'
        message: string
    } | null>(null)
    const [confirmDeleteReq, setConfirmDeleteReq] =
        useState<Requirement | null>(null)
    const [confirmClearCases, setConfirmClearCases] = useState(false)
    const [confirmDeleteTestCase, setConfirmDeleteTestCase] =
        useState<SavedTestCase | null>(null)
    const [hasSubmitted, setHasSubmitted] = useState(false)
    const [formResetToken, setFormResetToken] = useState(0)

    const showToast = (variant: 'success' | 'error', message: string) => {
        setToast({ variant, message })
        window.setTimeout(() => setToast(null), 4500)
    }

    const selectedRequirement = requirements.find(
        (requirement) => requirement.id === selectedRequirementId
    )

    const titleError = useMemo(() => {
        if (!projectId) return null
        if (!form.title.trim()) return 'Requirement title is required'
        if (form.title.trim().length < 5)
            return 'Requirement title must be at least 5 characters'
        if (form.title.trim().length > 100)
            return 'Requirement title cannot exceed 100 characters'
        return null
    }, [form.title, projectId])

    const userStoryError = useMemo(() => {
        if (!projectId) return null
        if (!form.userStory.trim()) return 'Requirement user story is required'
        if (form.userStory.trim().length < 30)
            return 'Requirement prompt must be at least 30 characters'
        if (form.userStory.trim().length > 500)
            return 'Requirement prompt cannot exceed 500 characters'
        return null
    }, [form.userStory, projectId])

    const showTitleError = hasSubmitted
    const showUserStoryError = hasSubmitted

    const loadTestCases = useCallback(async (requirementId: number) => {
        try {
            const data = await requirementsApi.fetchTestCases(requirementId)
            setTestCases(data)
        } catch (err) {
            const message = getErrorMessage(err)
            setToast({ variant: 'error', message })
        }
    }, [])

    const loadProject = useCallback(async () => {
        if (!projectId) return

        setIsLoading(true)
        setError(null)
        try {
            const [projectData, requirementsData] = await Promise.all([
                projectsApi.fetchOne(projectId),
                requirementsApi.fetchAll(projectId),
            ])
            setProject(projectData)
            setRequirements(requirementsData)
            const nextRequirementId = requirementsData[0]?.id ?? null
            setSelectedRequirementId(nextRequirementId)
            if (nextRequirementId) {
                await loadTestCases(nextRequirementId)
            } else {
                setTestCases([])
            }
        } catch (err) {
            const message = getErrorMessage(err)
            setError(message)
            setToast({ variant: 'error', message })
        } finally {
            setIsLoading(false)
        }
    }, [loadTestCases, projectId])

    useEffect(() => {
        void loadProject()
    }, [loadProject])

    useEffect(() => {
        // Load available projects for the quick selector and header switcher
        async function loadProjectsList() {
            try {
                const list = await projectsApi.fetchAll()
                setProjectsList(list)
                if (!projectId) {
                    setSelectedProjectForOpen(list[0]?.id ?? null)
                }
            } catch {
                // ignore here; user can go to Projects page instead
            }
        }

        void loadProjectsList()
    }, [projectId])

    useEffect(() => {
        if (selectedRequirementId) {
            void loadTestCases(selectedRequirementId)
        } else {
            setTestCases([])
        }
    }, [loadTestCases, selectedRequirementId])

    useEffect(() => {
        if (!selectedRequirementId) return
        const pending = getPendingGeneration(selectedRequirementId)
        if (!pending) return

        const progress = Math.min(
            95,
            Math.round(
                ((Date.now() - pending.startedAt) / pending.durationMs) * 100
            )
        )

        setIsGenerating(true)
        setGenerationStartedAt(pending.startedAt)
        setGenerationProgress(progress)
        setGenerationPhase(getPhaseFromProgress(progress))
    }, [selectedRequirementId])

    useEffect(() => {
        if (!selectedRequirementId || !isGenerating) return

        let cancelled = false

        const tick = async () => {
            const pending = getPendingGeneration(selectedRequirementId)
            if (pending) {
                const elapsed = Date.now() - pending.startedAt
                const progress = Math.min(
                    95,
                    Math.round((elapsed / pending.durationMs) * 100)
                )
                if (!cancelled) {
                    setGenerationProgress(progress)
                    setGenerationPhase(getPhaseFromProgress(progress))
                }
                return
            }

            if (generationStartedAt > 0) {
                const elapsed = Date.now() - generationStartedAt
                const progress = Math.min(
                    90,
                    Math.round((elapsed / 3200) * 100)
                )
                if (!cancelled) {
                    setGenerationProgress(progress)
                    setGenerationPhase(getPhaseFromProgress(progress))
                }
                if (elapsed > 4300 && !cancelled) {
                    setGenerationProgress(100)
                    setGenerationPhase(generationPhases[3])
                    setIsGenerating(false)
                    await loadTestCases(selectedRequirementId)
                }
            }
        }

        void tick()
        const interval = window.setInterval(() => {
            void tick()
        }, 180)

        return () => {
            cancelled = true
            window.clearInterval(interval)
        }
    }, [
        generationStartedAt,
        isGenerating,
        loadTestCases,
        selectedRequirementId,
    ])

    const formError = useMemo(() => {
        if (!projectId) return 'Open this page from a project first'
        return titleError ?? userStoryError
    }, [projectId, titleError, userStoryError])

    async function refreshRequirements(nextSelectedId?: number) {
        const data = await requirementsApi.fetchAll(projectId)
        setRequirements(data)
        const requirementId = nextSelectedId ?? data[0]?.id ?? null
        setSelectedRequirementId(requirementId)
        if (requirementId) await loadTestCases(requirementId)
    }

    async function handleSaveRequirement(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault()
        setHasSubmitted(true)
        if (formError) {
            setError(formError)
            return
        }

        setIsSaving(true)
        setError(null)
        try {
            const payload = {
                title: form.title.trim(),
                userStory: form.userStory.trim(),
                projectId,
            }
            if (editingRequirement) {
                await requirementsApi.update(editingRequirement.id, payload)
                await refreshRequirements(editingRequirement.id)
                showToast('success', 'Requirement updated successfully')
            } else {
                await requirementsApi.create(payload)
                await refreshRequirements()
                showToast('success', 'Requirement created successfully')
            }
            setForm(emptyForm)
            setEditingRequirement(null)
            setHasSubmitted(false)
            setFormResetToken((current) => current + 1)
        } catch (err) {
            const message = getErrorMessage(err)
            setError(message)
            showToast('error', message)
        } finally {
            setIsSaving(false)
        }
    }

    async function handleDeleteRequirement() {
        if (!confirmDeleteReq) return
        const requirement = confirmDeleteReq
        setConfirmDeleteReq(null)

        setError(null)
        try {
            await requirementsApi.delete(requirement.id)
            const nextRequirements = requirements.filter(
                (item) => item.id !== requirement.id
            )
            setRequirements(nextRequirements)
            const nextSelected = nextRequirements[0]?.id ?? null
            setSelectedRequirementId(nextSelected)
            setTestCases([])
            showToast('success', 'Requirement deleted successfully')
        } catch (err) {
            const message = getErrorMessage(err)
            setError(message)
            showToast('error', message)
        }
    }

    function handleEditRequirement(requirement: Requirement) {
        setEditingRequirement(requirement)
        setForm({
            title: requirement.title,
            userStory: requirement.userStory,
        })
        setHasSubmitted(false)
        setError(null)
        setFormResetToken((current) => current + 1)
    }

    async function handleGenerate() {
        if (!selectedRequirementId) {
            setError('Select or create a requirement first')
            return
        }

        setIsGenerating(true)
        setGenerationStartedAt(Date.now())
        setGenerationProgress(8)
        setGenerationPhase(generationPhases[0])
        setError(null)
        try {
            const data = await requirementsApi.generateTestCases(
                selectedRequirementId
            )
            setTestCases(data.testCases)
            setGenerationProgress(100)
            setGenerationPhase(generationPhases[3])
            showToast('success', 'Test cases generated successfully')
        } catch (err) {
            const message = getErrorMessage(err)
            const displayMessage = message.includes('429')
                ? 'Rate limit reached. Please wait a moment before generating again.'
                : message
            setError(displayMessage)
            showToast('error', displayMessage)
        } finally {
            setIsGenerating(false)
        }
    }

    async function handleClearTestCases() {
        if (!selectedRequirementId) return

        setError(null)
        setConfirmClearCases(false)
        try {
            await requirementsApi.deleteTestCases(selectedRequirementId)
            setTestCases([])
            showToast('success', 'Test cases cleared successfully')
        } catch (err) {
            const message = getErrorMessage(err)
            setError(message)
            showToast('error', message)
        }
    }

    async function handleDeleteTestCase() {
        if (!confirmDeleteTestCase) return
        const testCase = confirmDeleteTestCase
        setConfirmDeleteTestCase(null)

        setError(null)
        try {
            await testCasesApi.delete(testCase.id)
            setTestCases((current) =>
                current.filter((tc) => tc.id !== testCase.id)
            )
            showToast('success', 'Test case deleted successfully')
        } catch (err) {
            const message = getErrorMessage(err)
            setError(message)
            showToast('error', message)
        }
    }

    if (!projectId) {
        return (
            <div className="flex flex-col gap-8">
                <PageHeader
                    title="Requirements & Test Cases"
                    subtitle="Select a project first to manage its requirements and generated test cases."
                    right={<Badge className="text-xs">PROJECT REQUIRED</Badge>}
                />

                <AppCard>
                    <div className="flex flex-col gap-4">
                        <EmptyState
                            icon={
                                <LuClipboardList size={18} aria-hidden="true" />
                            }
                            title="No project selected"
                            description="Select a project below or open the Projects page to choose one."
                            action={
                                <Button
                                    as="link"
                                    to={ROUTES.projects}
                                    size="sm"
                                >
                                    Go to Projects
                                </Button>
                            }
                        />

                        {projectsList && projectsList.length > 0 ? (
                            <div className="mt-2 flex flex-col gap-2">
                                <AppSelect
                                    label="Quick open"
                                    id="quick-open-project"
                                    value={selectedProjectForOpen ?? ''}
                                    onChange={(e) =>
                                        setSelectedProjectForOpen(
                                            Number(e.target.value)
                                        )
                                    }
                                    options={projectsList.map((p) => ({
                                        value: p.id,
                                        label: p.name,
                                    }))}
                                />
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        if (!selectedProjectForOpen) return
                                        navigate(
                                            `${ROUTES.uploadRequirements}?projectId=${selectedProjectForOpen}`
                                        )
                                    }}
                                    className="self-end"
                                >
                                    Open
                                </Button>
                            </div>
                        ) : null}
                    </div>
                </AppCard>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-8">
            <PageHeader
                title={project ? project.name : 'Requirements & Test Cases'}
                subtitle={
                    project
                        ? project.description ||
                          'Manage requirements and generate comprehensive test cases.'
                        : 'Manage requirements and generate comprehensive test cases.'
                }
                right={
                    projectsList && projectsList.length > 1 ? (
                        <AppSelect
                            id="switch-project"
                            value={String(projectId)}
                            onChange={(e) => {
                                const id = Number(e.target.value)
                                if (id)
                                    navigate(
                                        `${ROUTES.uploadRequirements}?projectId=${id}`
                                    )
                            }}
                            options={projectsList.map((p) => ({
                                value: p.id,
                                label: p.name,
                            }))}
                        />
                    ) : (
                        <Badge className="text-xs">AI POWERED SESSION</Badge>
                    )
                }
            />

            {toast ? (
                <Toast variant={toast.variant}>{toast.message}</Toast>
            ) : null}

            <ConfirmDialog
                open={confirmDeleteReq !== null}
                title={`Delete "${confirmDeleteReq?.title ?? ''}"?`}
                description="This requirement and all its generated test cases will be permanently deleted."
                confirmLabel="Delete"
                cancelLabel="Cancel"
                onConfirm={() => void handleDeleteRequirement()}
                onCancel={() => setConfirmDeleteReq(null)}
            />

            <ConfirmDialog
                open={confirmClearCases}
                title="Clear all test cases?"
                description="All generated test cases for this requirement will be permanently deleted. You can regenerate them at any time."
                confirmLabel="Clear Cases"
                cancelLabel="Keep Them"
                onConfirm={() => void handleClearTestCases()}
                onCancel={() => setConfirmClearCases(false)}
            />

            <ConfirmDialog
                open={confirmDeleteTestCase !== null}
                title={`Delete test case "${confirmDeleteTestCase?.title ?? ''}"?`}
                description="This test case will be permanently deleted and cannot be recovered."
                confirmLabel="Delete"
                cancelLabel="Cancel"
                onConfirm={() => void handleDeleteTestCase()}
                onCancel={() => setConfirmDeleteTestCase(null)}
            />

            <div className="w-full">
                <AppCard className="p-6 sm:p-7">
                    <form
                        className="flex flex-col gap-6"
                        onSubmit={handleSaveRequirement}
                    >
                        <InlineField
                            key={`requirement-title-${editingRequirement?.id ?? 'new'}-${formResetToken}`}
                            label="Requirement Title"
                            placeholder="Short requirement title"
                            value={form.title}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    title: event.target.value,
                                }))
                            }
                            error={
                                showTitleError
                                    ? (titleError ?? undefined)
                                    : undefined
                            }
                        />

                        <PromptTextarea
                            label="Prompt"
                            hint="Markdown Supported"
                            value={form.userStory}
                            onChange={(value) =>
                                setForm((current) => ({
                                    ...current,
                                    userStory: value,
                                }))
                            }
                            placeholder="Paste user stories, acceptance criteria, or PRD content here..."
                            helperText="Example: As a user, I want to be able to reset my password so that I can regain access to my account if I forget it."
                            error={
                                showUserStoryError
                                    ? (userStoryError ?? undefined)
                                    : undefined
                            }
                        />

                        {isGenerating ? (
                            <div className="rounded-2xl border border-(--landing-border) bg-(--landing-background)/25 p-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <p className="text-[11px] tracking-[0.18em] text-(--landing-subtle) uppercase">
                                            AI simulation
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-(--landing-text)">
                                            {generationPhase}
                                        </p>
                                    </div>
                                    <div className="text-right text-xs text-(--landing-subtle)">
                                        {generationProgress}%
                                    </div>
                                </div>
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-(--landing-border)/80">
                                    <div className="flex h-full gap-1">
                                        {Array.from({ length: 20 }).map(
                                            (_, index) => {
                                                const filled =
                                                    index <
                                                    Math.ceil(
                                                        generationProgress / 5
                                                    )

                                                return (
                                                    <span
                                                        key={index}
                                                        className={`h-full flex-1 rounded-full transition-colors duration-200 ${
                                                            filled
                                                                ? 'bg-(--landing-primary)'
                                                                : 'bg-(--landing-border)'
                                                        }`}
                                                    />
                                                )
                                            }
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {error ? (
                            <p className="text-xs text-red-300">{error}</p>
                        ) : null}

                        <div className="flex flex-col gap-4 border-t border-(--landing-border) pt-5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2 text-[11px] text-(--landing-muted)">
                                <CiCircleAlert size={18} aria-hidden="true" />
                                <span>
                                    Generation Mode:{' '}
                                    <span className="font-semibold text-(--landing-text)">
                                        Standard
                                    </span>
                                </span>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                {editingRequirement ? (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="md"
                                        onClick={() => {
                                            setEditingRequirement(null)
                                            setForm(emptyForm)
                                            setHasSubmitted(false)
                                            setFormResetToken(
                                                (current) => current + 1
                                            )
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                ) : null}
                                <Button
                                    type="submit"
                                    variant="secondary"
                                    size="md"
                                    disabled={isSaving || !projectId}
                                >
                                    {isSaving
                                        ? 'Saving...'
                                        : editingRequirement
                                          ? 'Update Requirement'
                                          : 'Save Requirement'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="primary"
                                    size="md"
                                    className="w-full bg-(--landing-subtle) text-(--landing-text) opacity-60 hover:bg-(--landing-primary) hover:text-(--landing-card) hover:opacity-80 sm:w-auto"
                                    disabled={
                                        isGenerating || !selectedRequirementId
                                    }
                                    onClick={() => void handleGenerate()}
                                >
                                    <div className="flex items-center gap-2">
                                        <BsStars />
                                        <span>
                                            {isGenerating
                                                ? 'Generating...'
                                                : 'Generate Test Cases'}
                                        </span>
                                    </div>
                                </Button>
                            </div>
                        </div>
                    </form>
                </AppCard>

                <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <AppCard>
                        <div className="flex flex-col gap-4">
                            <h2 className="text-sm font-semibold text-(--landing-text)">
                                Requirements
                            </h2>
                            {isLoading ? (
                                <div className="grid grid-cols-1 gap-3">
                                    <div className="rounded-xl border border-(--landing-border) p-4">
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="w-2/3">
                                                <Skeleton className="h-4 w-3/4" />
                                                <div className="mt-2">
                                                    <Skeleton className="h-3 w-1/2" />
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <Skeleton className="h-8 w-8 rounded-md" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="rounded-xl border border-(--landing-border) p-4">
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="w-2/3">
                                                <Skeleton className="h-4 w-3/4" />
                                                <div className="mt-2">
                                                    <Skeleton className="h-3 w-1/2" />
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <Skeleton className="h-8 w-8 rounded-md" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : requirements.length === 0 ? (
                                <EmptyState
                                    icon={
                                        <LuClipboardList
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    }
                                    title="No requirements yet"
                                    description="Add a requirement to start generating test cases for this project."
                                />
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {requirements.map((requirement) => (
                                        <div
                                            key={requirement.id}
                                            className={`rounded-xl border p-4 transition-colors ${
                                                selectedRequirementId ===
                                                requirement.id
                                                    ? 'border-(--landing-primary)/50 bg-(--landing-primary)/5'
                                                    : 'border-(--landing-border) bg-(--landing-background)/20'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-4">
                                                <button
                                                    type="button"
                                                    className="min-w-0 text-left"
                                                    onClick={() => {
                                                        setSelectedRequirementId(
                                                            requirement.id
                                                        )
                                                        handleEditRequirement(
                                                            requirement
                                                        )
                                                    }}
                                                >
                                                    <h3 className="text-sm font-semibold text-(--landing-text)">
                                                        {requirement.title}
                                                    </h3>
                                                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-(--landing-muted)">
                                                        {requirement.userStory}
                                                    </p>
                                                </button>
                                                <div className="flex shrink-0 gap-2">
                                                    <IconButton
                                                        icon={
                                                            <LuPencil
                                                                size={15}
                                                            />
                                                        }
                                                        aria-label="Edit requirement"
                                                        onClick={() =>
                                                            handleEditRequirement(
                                                                requirement
                                                            )
                                                        }
                                                    />
                                                    <IconButton
                                                        icon={
                                                            <LuTrash2
                                                                size={15}
                                                            />
                                                        }
                                                        aria-label="Delete requirement"
                                                        onClick={() =>
                                                            setConfirmDeleteReq(
                                                                requirement
                                                            )
                                                        }
                                                    />
                                                </div>
                                            </div>
                                            {selectedRequirementId ===
                                            requirement.id ? (
                                                <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-(--landing-primary)">
                                                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-(--landing-primary)" />
                                                    Selected · Form populated
                                                    above
                                                </div>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </AppCard>

                    <AppCard>
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between gap-4">
                                <h2 className="text-sm font-semibold text-(--landing-text)">
                                    Test Cases
                                </h2>
                                {testCases.length > 0 ? (
                                    <button
                                        type="button"
                                        className="inline-flex items-center gap-1 text-xs text-(--landing-subtle) transition-colors hover:text-red-300"
                                        onClick={() =>
                                            setConfirmClearCases(true)
                                        }
                                    >
                                        <LuX size={12} />
                                        Clear all
                                    </button>
                                ) : null}
                            </div>

                            {!selectedRequirement ? (
                                <EmptyState
                                    icon={
                                        <LuClipboardList
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    }
                                    title="No requirement selected"
                                    description="Select a requirement from the list to load its saved test cases."
                                />
                            ) : isLoading ? (
                                <div className="grid grid-cols-1 gap-3">
                                    <div className="rounded-xl border border-(--landing-border) p-4">
                                        <Skeleton className="h-4 w-1/2" />
                                        <div className="mt-3 h-3 w-full">
                                            <Skeleton className="h-3 w-full" />
                                        </div>
                                    </div>
                                    <div className="rounded-xl border border-(--landing-border) p-4">
                                        <Skeleton className="h-4 w-1/2" />
                                        <div className="mt-3 h-3 w-full">
                                            <Skeleton className="h-3 w-full" />
                                        </div>
                                    </div>
                                </div>
                            ) : testCases.length === 0 ? (
                                <EmptyState
                                    icon={
                                        <LuClipboardList
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    }
                                    title="No test cases yet"
                                    description="Generate test cases for this requirement to see them listed here."
                                />
                            ) : (
                                <div className="flex flex-col gap-4">
                                    {testCases.map((testCase) => (
                                        <div
                                            key={testCase.id}
                                            className="rounded-xl border border-(--landing-border) bg-(--landing-background)/20 p-4 shadow-[0_1px_0_rgba(255,255,255,0.02)_inset]"
                                        >
                                            <div className="flex flex-col gap-4">
                                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h3 className="text-sm font-semibold text-(--landing-text)">
                                                                {testCase.title}
                                                            </h3>
                                                            <AppBadge
                                                                variant="neutral"
                                                                className="border-cyan-500/25 bg-cyan-500/10 text-cyan-200"
                                                            >
                                                                {testCase.testCaseId ??
                                                                    `TC-${testCase.id}`}
                                                            </AppBadge>
                                                        </div>
                                                        <p className="mt-2 max-w-3xl text-xs leading-relaxed text-(--landing-muted)">
                                                            {testCase.description ??
                                                                'Simulated AI output generated from the selected requirement.'}
                                                        </p>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-2">
                                                        <AppBadge
                                                            variant={testCaseVariant(
                                                                testCase.type
                                                            )}
                                                            className={
                                                                testCase.type ===
                                                                'boundary'
                                                                    ? 'border-orange-500/25 bg-orange-500/10 text-orange-300'
                                                                    : undefined
                                                            }
                                                        >
                                                            {formatTestCaseType(
                                                                testCase.type
                                                            )}
                                                        </AppBadge>
                                                        <IconButton
                                                            icon={
                                                                <LuTrash2
                                                                    size={13}
                                                                />
                                                            }
                                                            aria-label={`Delete test case: ${testCase.title}`}
                                                            className="text-red-400/70 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300"
                                                            onClick={() =>
                                                                setConfirmDeleteTestCase(
                                                                    testCase
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                                    <MetaPill
                                                        label="Priority"
                                                        value={
                                                            testCase.priority ??
                                                            'Medium'
                                                        }
                                                    />
                                                    <MetaPill
                                                        label="Severity"
                                                        value={
                                                            testCase.severity ??
                                                            'Medium'
                                                        }
                                                    />
                                                    <MetaPill
                                                        label="Category"
                                                        value={
                                                            testCase.category ??
                                                            'General'
                                                        }
                                                    />
                                                    <MetaPill
                                                        label="Module"
                                                        value={
                                                            testCase.module ??
                                                            'General'
                                                        }
                                                    />
                                                    <MetaPill
                                                        label="Test Type"
                                                        value={
                                                            testCase.testType ??
                                                            'Functional'
                                                        }
                                                    />
                                                    <MetaPill
                                                        label="Status"
                                                        value={
                                                            testCase.status ??
                                                            'Ready'
                                                        }
                                                    />
                                                </div>

                                                {testCase.preconditions
                                                    ?.length ? (
                                                    <div className="rounded-xl border border-(--landing-border) bg-(--landing-background)/25 p-4">
                                                        <p className="text-[11px] tracking-[0.16em] text-(--landing-subtle) uppercase">
                                                            Preconditions
                                                        </p>
                                                        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-(--landing-muted)">
                                                            {testCase.preconditions.map(
                                                                (item) => (
                                                                    <li
                                                                        key={`${testCase.id}-${item}`}
                                                                        className="flex items-start gap-2"
                                                                    >
                                                                        <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-(--landing-primary)" />
                                                                        <span>
                                                                            {
                                                                                item
                                                                            }
                                                                        </span>
                                                                    </li>
                                                                )
                                                            )}
                                                        </ul>
                                                    </div>
                                                ) : null}
                                            </div>
                                            <ol className="mt-4 list-decimal space-y-2 pl-5 text-xs leading-relaxed text-(--landing-muted)">
                                                {testCase.steps.map(
                                                    (step, stepIndex) => (
                                                        <li
                                                            key={`${testCase.id}-${stepIndex}`}
                                                        >
                                                            {step}
                                                        </li>
                                                    )
                                                )}
                                            </ol>
                                            <div className="mt-4 rounded-xl border border-(--landing-primary)/15 bg-(--landing-primary)/5 p-4">
                                                <p className="text-[11px] tracking-[0.16em] text-(--landing-primary) uppercase">
                                                    Expected Result
                                                </p>
                                                <p className="mt-2 text-xs leading-relaxed text-(--landing-text)">
                                                    {testCase.expected_result}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </AppCard>
                </section>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 pt-1 text-xs text-(--landing-subtle)">
                    <a
                        href={ROUTES.howItWorks}
                        className="hover:text-(--landing-text)"
                    >
                        View Documentation →
                    </a>
                    <span className="hidden sm:inline">·</span>
                    <a
                        href={ROUTES.export}
                        className="hover:text-(--landing-text)"
                    >
                        Export Center →
                    </a>
                </div>
            </div>
        </div>
    )
}
