import { AppCard } from '../../shared/components/AppCard'
import { PageHeader } from '../../shared/components/PageHeader'
import { Button } from '../../../landing/components/Button'
import { AppSelect } from '../../../../components/ui/AppSelect'
import { LuBookOpen, LuInfo } from 'react-icons/lu'
import { FiFileText } from 'react-icons/fi'
import { RiFileExcel2Line } from 'react-icons/ri'
import { useEffect, useState } from 'react'
import {
    projectsApi,
    requirementsApi,
    testCasesApi,
} from '../../../../lib/apiClient'
import { Toast } from '../../../../components/ui/Toast'
import type { ExportFormat, Project, Requirement } from '../../../../types'
import { ROUTES } from '../../../../constants/routes'

export function ExportPage() {
    const [projects, setProjects] = useState<Project[]>([])
    const [requirements, setRequirements] = useState<Requirement[]>([])
    const [selectedProjectId, setSelectedProjectId] = useState('')
    const [selectedRequirementId, setSelectedRequirementId] = useState('')
    const [scope, setScope] = useState<'project' | 'requirement'>('project')
    const [toast, setToast] = useState<{
        variant: 'success' | 'error' | 'warning'
        message: string
    } | null>(null)
    const [isExporting, setIsExporting] = useState<ExportFormat | null>(null)

    useEffect(() => {
        let mounted = true

        async function loadProjects() {
            try {
                const data = await projectsApi.fetchAll()
                if (mounted) setProjects(data)
            } catch {
                if (mounted) setProjects([])
            }
        }

        void loadProjects()

        return () => {
            mounted = false
        }
    }, [])

    useEffect(() => {
        let mounted = true

        async function loadRequirements() {
            if (!selectedProjectId) {
                setRequirements([])
                setSelectedRequirementId('')
                return
            }

            try {
                const data = await requirementsApi.fetchAll(
                    Number(selectedProjectId)
                )
                if (mounted) {
                    setRequirements(data)
                    setSelectedRequirementId('')
                }
            } catch {
                if (mounted) setRequirements([])
            }
        }

        void loadRequirements()

        return () => {
            mounted = false
        }
    }, [selectedProjectId])

    const missingProject = !selectedProjectId
    const missingRequirement = scope === 'requirement' && !selectedRequirementId
    const canExport = !missingProject && !missingRequirement

    const exportHint = missingProject
        ? null
        : missingRequirement
          ? null
          : 'The selected scope will be exported as PDF, Excel, or Word.'

    async function handleExport(format: ExportFormat) {
        // Validate before exporting
        if (missingProject) {
            setToast({
                variant: 'warning',
                message: 'Please select a project before exporting.',
            })
            return
        }
        if (missingRequirement) {
            setToast({
                variant: 'warning',
                message:
                    'You selected "Selected Requirement" scope — please choose a requirement to export.',
            })
            return
        }

        setIsExporting(format)
        setToast(null)
        try {
            if (scope === 'project') {
                await testCasesApi.exportProject(
                    Number(selectedProjectId),
                    format
                )
            } else {
                await testCasesApi.exportRequirement(
                    Number(selectedRequirementId),
                    format
                )
            }

            setToast({
                variant: 'success',
                message: 'Export generated successfully',
            })
        } catch (err) {
            setToast({
                variant: 'error',
                message:
                    err instanceof Error
                        ? err.message
                        : 'Unable to generate export',
            })
        } finally {
            setIsExporting(null)
        }
    }

    return (
        <div className="flex flex-col gap-8">
            <PageHeader
                title="Export Center"
                subtitle="Generate downloadable files from project requirements and saved test cases"
                right={
                    <Button
                        as="link"
                        to={ROUTES.howItWorks}
                        variant="secondary"
                        size="sm"
                        leftIcon={<LuBookOpen size={16} />}
                    >
                        Documentation
                    </Button>
                }
            />

            {toast ? (
                <Toast variant={toast.variant}>{toast.message}</Toast>
            ) : null}

            <section className="flex flex-col gap-4">
                <h2 className="text-sm font-semibold text-(--landing-text)">
                    Export Data
                </h2>

                <AppCard className="p-5">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <AppSelect
                            label="Project"
                            id="export-project"
                            value={selectedProjectId}
                            onChange={(event) =>
                                setSelectedProjectId(event.target.value)
                            }
                            placeholder="Select project"
                            options={projects.map((p) => ({
                                value: p.id,
                                label: p.name,
                            }))}
                            error={
                                missingProject && isExporting !== null
                                    ? 'A project is required'
                                    : undefined
                            }
                        />

                        <AppSelect
                            label="Scope"
                            id="export-scope"
                            value={scope}
                            onChange={(event) =>
                                setScope(
                                    event.target.value as
                                        | 'project'
                                        | 'requirement'
                                )
                            }
                            options={[
                                {
                                    value: 'project',
                                    label: 'Entire Project',
                                },
                                {
                                    value: 'requirement',
                                    label: 'Selected Requirement',
                                },
                            ]}
                        />

                        {scope === 'requirement' ? (
                            <AppSelect
                                label="Requirement"
                                id="export-requirement"
                                value={selectedRequirementId}
                                onChange={(event) =>
                                    setSelectedRequirementId(event.target.value)
                                }
                                placeholder={
                                    !selectedProjectId
                                        ? 'Select a project first'
                                        : requirements.length === 0
                                          ? 'No requirements available'
                                          : 'Select requirement'
                                }
                                disabled={
                                    !selectedProjectId ||
                                    requirements.length === 0
                                }
                                options={requirements.map((r) => ({
                                    value: r.id,
                                    label: r.title,
                                }))}
                                wrapperClassName="md:col-span-2"
                                error={
                                    missingRequirement && isExporting !== null
                                        ? 'A requirement is required for this scope'
                                        : undefined
                                }
                            />
                        ) : null}
                    </div>

                    {/* Validation banners */}
                    {missingProject ? (
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-sm text-amber-300">
                            <LuInfo
                                size={15}
                                className="mt-0.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                Select a project to enable export actions.
                            </span>
                        </div>
                    ) : missingRequirement ? (
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-sm text-amber-300">
                            <LuInfo
                                size={15}
                                className="mt-0.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                Choose a requirement to export only its saved
                                test cases.
                            </span>
                        </div>
                    ) : exportHint ? (
                        <p className="mt-3 text-xs text-(--landing-subtle)">
                            {exportHint}
                        </p>
                    ) : null}
                </AppCard>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <AppCard className="flex flex-col justify-between gap-6">
                        <div>
                            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                                <RiFileExcel2Line
                                    size={18}
                                    aria-hidden="true"
                                />
                            </div>
                            <h3 className="text-sm font-semibold text-(--landing-text)">
                                Export to Excel
                            </h3>
                            <p className="mt-2 text-xs text-(--landing-muted)">
                                Download saved test cases for the selected
                                project, including steps, expected results, and
                                requirement metadata.
                            </p>
                        </div>
                        <div className="flex justify-end">
                            <Button
                                variant="secondary"
                                size="sm"
                                className="text-emerald-300"
                                disabled={isExporting !== null || !canExport}
                                onClick={() => void handleExport('excel')}
                            >
                                {isExporting === 'excel'
                                    ? 'Generating...'
                                    : 'Generate XLSX'}
                            </Button>
                        </div>
                    </AppCard>

                    <AppCard className="flex flex-col justify-between gap-6">
                        <div>
                            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                                <FiFileText size={18} aria-hidden="true" />
                            </div>
                            <h3 className="text-sm font-semibold text-(--landing-text)">
                                Export to PDF / Word
                            </h3>
                            <p className="mt-2 text-xs text-(--landing-muted)">
                                Generate a project report with requirement
                                counts, generated test cases, and type
                                distribution.
                            </p>
                        </div>
                        <div className="flex justify-end gap-3">
                            <Button
                                variant="secondary"
                                size="sm"
                                className="text-sky-300"
                                disabled={isExporting !== null || !canExport}
                                onClick={() => void handleExport('word')}
                            >
                                {isExporting === 'word'
                                    ? 'Generating...'
                                    : 'Generate Word'}
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                className="text-red-300"
                                disabled={isExporting !== null || !canExport}
                                onClick={() => void handleExport('pdf')}
                            >
                                {isExporting === 'pdf'
                                    ? 'Generating...'
                                    : 'Generate PDF'}
                            </Button>
                        </div>
                    </AppCard>
                </div>
            </section>
        </div>
    )
}
