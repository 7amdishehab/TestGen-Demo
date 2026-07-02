import { LuCalendarDays, LuClock3, LuFileText, LuShield } from 'react-icons/lu'
import { AppBadge } from '../../shared/components/AppBadge'
import { AppCard } from '../../shared/components/AppCard'
import { DataTable } from '../../shared/components/DataTable'
import { EmptyState } from '../../shared/components/EmptyState'
import { PageHeader } from '../../shared/components/PageHeader'
import { Skeleton } from '../../../../components/ui/Skeleton'
import { Button } from '../../../landing/components/Button'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Toast } from '../../../../components/ui/Toast'
import { authApi } from '../../../../lib/apiClient'
import { ROUTES } from '../../../../constants/routes'
import type { DashboardSummary } from '../../../../types'

type RecentGenerationRow = {
    id: string
    status: 'Generated' | 'Processing'
    module: string
    type: 'Boundary' | 'Negative' | 'Positive'
    coverage: string
    date: string
    eventType?: string
    rawTime?: string
}
function CoverageRing({ value }: { value: number }) {
    const size = 176
    const strokeWidth = 18
    const radius = (size - strokeWidth) / 2
    const circumference = 2 * Math.PI * radius
    const normalizedValue = Math.min(100, Math.max(0, value))
    const segmentLength = (circumference * normalizedValue) / 100

    return (
        <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-44 w-44"
            overflow="visible"
            aria-hidden="true"
        >
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--landing-border)"
                strokeWidth={strokeWidth}
                opacity="0.45"
            />
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--landing-primary)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${segmentLength} ${circumference}`}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
        </svg>
    )
}

function TypeDonut({
    positive,
    negative,
    boundary,
}: {
    positive: number
    negative: number
    boundary: number
}) {
    const size = 176
    const strokeWidth = 22
    const radius = (size - strokeWidth) / 2
    const circumference = 2 * Math.PI * radius
    const total = positive + negative + boundary
    const hasData = total > 0

    // Normalize so values always sum to exactly 100 (handles float rounding)
    const rawSegments = [
        { value: positive, color: 'var(--landing-primary)' },
        { value: negative, color: '#a855f7' },
        { value: boundary, color: '#ec4899' },
    ]

    const normalized = (() => {
        if (!hasData) return rawSegments.map((s) => ({ ...s, value: 0 }))
        const scale = 100 / total
        let remaining = 100
        return rawSegments.map((s, i) => {
            if (i === rawSegments.length - 1) {
                return { ...s, value: remaining }
            }
            const v = Math.round(s.value * scale)
            remaining -= v
            return { ...s, value: v }
        })
    })()

    // Gap between segments in px (only applied when segment exists)
    const GAP = 2

    // Correct offset formula:
    // SVG dashoffset shifts the paint start position backward along the stroke.
    // offset = circumference - accumulatedArcLength
    // We then use transform rotate(-90°) to start at 12 o'clock.
    let accumulatedLength = 0

    return (
        <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-44 w-44"
            aria-hidden="true"
        >
            {/* Track ring */}
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={
                    hasData ? 'var(--landing-card)' : 'var(--landing-border)'
                }
                strokeWidth={strokeWidth}
                opacity={hasData ? 1 : 0.4}
            />
            {hasData &&
                normalized.map((segment) => {
                    const arcLength = (circumference * segment.value) / 100
                    // Paint this arc, leave the rest invisible
                    const visibleLength = Math.max(0, arcLength - GAP)
                    // offset positions the start of the visible stroke
                    const offset = circumference - accumulatedLength
                    accumulatedLength += arcLength

                    if (visibleLength < 0.5) return null

                    return (
                        <circle
                            key={segment.color}
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            fill="none"
                            stroke={segment.color}
                            strokeWidth={strokeWidth - 2}
                            strokeLinecap="butt"
                            strokeDasharray={`${visibleLength} ${circumference - visibleLength}`}
                            strokeDashoffset={offset}
                            transform={`rotate(-90 ${size / 2} ${size / 2})`}
                        />
                    )
                })}
        </svg>
    )
}

function ProjectBarsChart({
    bars,
    maxBarValue,
}: {
    bars: Array<{ label: string; value: number }>
    maxBarValue: number
}) {
    const width = 420
    const height = 180
    const chartHeight = 136
    const baseline = 150
    const slotWidth = width / Math.max(1, bars.length)
    const ticks = 4
    const tickStep = Math.ceil(maxBarValue / ticks)
    const tickValues = Array.from({ length: ticks + 1 }, (_, index) =>
        Math.max(0, maxBarValue - index * tickStep)
    )

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-44 w-full"
            aria-hidden="true"
        >
            {tickValues.map((value, index) => {
                const y = index * (chartHeight / ticks) + 14
                return (
                    <g key={value}>
                        <line
                            x1={0}
                            x2={width}
                            y1={y}
                            y2={y}
                            stroke="var(--landing-border)"
                            strokeDasharray="6 6"
                            opacity="0.65"
                        />
                        <text
                            x={-8}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-(--landing-subtle)"
                            fontSize="10"
                        >
                            {value}
                        </text>
                    </g>
                )
            })}
            {bars.map((bar, index) => {
                const barHeight =
                    maxBarValue > 0
                        ? Math.max(8, (chartHeight * bar.value) / maxBarValue)
                        : 8
                const x = index * slotWidth + slotWidth * 0.18
                const barWidth = slotWidth * 0.52
                const displayLabel =
                    bar.label.length > 12
                        ? bar.label.slice(0, 12) + '…'
                        : bar.label

                return (
                    <g key={`${bar.label}-${index}`}>
                        <rect
                            x={x}
                            y={baseline - barHeight}
                            width={barWidth}
                            height={barHeight}
                            rx={6}
                            fill="var(--landing-primary)"
                        />
                        <text
                            x={x + barWidth / 2}
                            y={168}
                            textAnchor="middle"
                            className="fill-(--landing-subtle)"
                            fontSize="11"
                        >
                            <title>{bar.label}</title>
                            {displayLabel}
                        </text>
                    </g>
                )
            })}
        </svg>
    )
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(new Date(value))
}

function typePercent(data: DashboardSummary | null, type: string) {
    return (
        data?.testcaseTypeBreakdown.find(
            (item) => item.type.toLowerCase() === type
        )?.percentage ?? 0
    )
}

export function DashboardPage() {
    const navigate = useNavigate()
    const [dashboard, setDashboard] = useState<DashboardSummary | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [isExportingPdf, setIsExportingPdf] = useState(false)
    const [isExportingWord, setIsExportingWord] = useState(false)
    const [showExtra, setShowExtra] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const todayLabel = new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(new Date())
    const bars = useMemo(() => {
        const source = dashboard?.projectBreakdown ?? []
        if (source.length === 0) return []
        return source.slice(0, 6).map((project) => ({
            label: project.name,
            value: project.testcasesCount,
        }))
    }, [dashboard])
    const maxBarValue = Math.max(1, ...bars.map((bar) => bar.value))
    const trendBars = useMemo(() => {
        const source = dashboard?.generationTrend ?? []
        if (source.length === 0) return []
        return source.map((t) => ({
            label: t.date,
            value: t.generatedTestcases,
        }))
    }, [dashboard])
    const maxTrendValue = Math.max(1, ...trendBars.map((b) => b.value))
    const positive = typePercent(dashboard, 'positive')
    const negative = typePercent(dashboard, 'negative')
    const boundary = typePercent(dashboard, 'boundary')
    const coverage = useMemo(() => {
        const requirementBreakdown = dashboard?.requirementBreakdown ?? []
        const totalRequirements =
            dashboard?.requirementsCount ?? requirementBreakdown.length

        const coveredRequirements = requirementBreakdown.filter(
            (item) => item.testcasesCount > 0
        ).length

        if (totalRequirements === 0) {
            return {
                coveredRequirements: 0,
                totalRequirements: 0,
                percentage: 0,
            }
        }

        return {
            coveredRequirements,
            totalRequirements,
            percentage: Math.round(
                (coveredRequirements / totalRequirements) * 100
            ),
        }
    }, [dashboard])
    const recentRows =
        dashboard?.recentActivity.map((activity, index) => ({
            id: `${activity.type}-${activity.time}-${index}`,
            status: activity.type.startsWith('EXPORTED')
                ? ('Generated' as const)
                : ('Generated' as const),
            module: activity.name,
            // keep legacy type mapping but include raw event type
            type:
                activity.type === 'TESTCASE_GENERATED'
                    ? ('Positive' as const)
                    : ('Boundary' as const),
            coverage: `${dashboard.generationSuccessRate}%`,
            date: formatDate(activity.time),
            eventType: activity.type,
            rawTime: activity.time,
        })) ?? []

    const recentColumns = useMemo(
        () => [
            {
                key: 'status',
                header: 'Status',
                cell: (row: RecentGenerationRow) => (
                    <AppBadge
                        variant={
                            row.status === 'Generated' ? 'success' : 'neutral'
                        }
                        className={
                            row.status === 'Processing'
                                ? 'border-yellow-500/25 bg-yellow-500/10 text-yellow-300'
                                : undefined
                        }
                    >
                        {row.status}
                    </AppBadge>
                ),
            },
            {
                key: 'module',
                header: 'Requirement / Project',
                cell: (row: RecentGenerationRow) => (
                    <span className="font-semibold text-(--landing-text)">
                        {row.module}
                    </span>
                ),
            },
            {
                key: 'type',
                header: 'Type',
                cell: (row: RecentGenerationRow) => (
                    <AppBadge
                        variant={
                            row.type === 'Positive'
                                ? 'info'
                                : row.type === 'Negative'
                                  ? 'neutral'
                                  : 'danger'
                        }
                        className={
                            row.type === 'Boundary'
                                ? 'border-pink-500/25 bg-pink-500/10 text-pink-300'
                                : row.type === 'Negative'
                                  ? 'border-purple-500/25 bg-purple-500/10 text-purple-300'
                                  : undefined
                        }
                    >
                        {row.type}
                    </AppBadge>
                ),
            },
            {
                key: 'event',
                header: 'Event',
                cell: (row: RecentGenerationRow) => (
                    <span className="text-sm text-(--landing-muted)">
                        {row.eventType}
                    </span>
                ),
            },
            {
                key: 'coverage',
                header: 'Requirement Coverage',
                cell: (row: RecentGenerationRow) => row.coverage,
            },
            {
                key: 'date',
                header: 'Generated At',
                cell: (row: RecentGenerationRow) => row.date,
            },
            // Action column removed per UX requirements
        ],
        []
    )

    useEffect(() => {
        let mounted = true

        async function loadDashboard() {
            try {
                const data = await authApi.getDashboard()
                if (mounted) setDashboard(data)
            } catch (err) {
                if (mounted) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Unable to load dashboard'
                    )
                }
            } finally {
                if (mounted) setIsLoading(false)
            }
        }

        void loadDashboard()

        return () => {
            mounted = false
        }
    }, [])

    async function handleExport(format: 'pdf' | 'word') {
        setError(null)
        try {
            if (format === 'pdf') {
                setIsExportingPdf(true)
            } else {
                setIsExportingWord(true)
            }

            await authApi.exportDashboard(format)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to export dashboard'
            )
        } finally {
            setIsExportingPdf(false)
            setIsExportingWord(false)
        }
    }

    return (
        <div className="flex flex-col gap-8">
            <PageHeader
                title="Analytics Overview"
                subtitle="Monitor your AI test generation performance"
                right={
                    <>
                        <div className="hidden items-center gap-4 rounded-xl border border-(--landing-border) bg-(--landing-card) px-4 py-2 text-sm text-(--landing-muted) md:flex">
                            <span className="inline-flex items-center gap-3">
                                <LuCalendarDays
                                    size={16}
                                    aria-hidden="true"
                                    className="text-(--landing-primary)"
                                />
                                {todayLabel}
                            </span>
                            <span className="h-5 w-px bg-(--landing-border)" />
                            <span>Last 30 Days</span>
                        </div>
                        <div className="hidden items-center gap-2 md:flex">
                            <Button
                                variant="secondary"
                                size="sm"
                                className="border-(--landing-primary) bg-transparent text-(--landing-primary) hover:bg-(--landing-primary)/10"
                                leftIcon={<LuFileText size={16} />}
                                disabled={isExportingPdf}
                                onClick={() => void handleExport('pdf')}
                            >
                                {isExportingPdf
                                    ? 'Exporting PDF...'
                                    : 'Export PDF'}
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                className="border-(--landing-primary) bg-transparent text-(--landing-primary) hover:bg-(--landing-primary)/10"
                                leftIcon={<LuFileText size={16} />}
                                disabled={isExportingWord}
                                onClick={() => void handleExport('word')}
                            >
                                {isExportingWord
                                    ? 'Exporting Word...'
                                    : 'Export Word'}
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                className="border-(--landing-border) bg-transparent text-(--landing-muted) hover:bg-(--landing-border)/10"
                                onClick={() => setShowExtra((s) => !s)}
                            >
                                {showExtra ? 'Hide Details' : 'Show Details'}
                            </Button>
                        </div>
                    </>
                }
            />

            {error ? <Toast variant="error">{error}</Toast> : null}

            {isLoading ? (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {[1, 2, 3].map((key) => (
                        <AppCard key={key} className="min-h-33 p-8">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="mt-3 h-10 w-20" />
                            <Skeleton className="mt-3 h-3 w-24" />
                        </AppCard>
                    ))}
                </div>
            ) : (
                <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* user card moved to details panel to avoid UI changes by default */}
                    <AppCard className="relative min-h-33 overflow-hidden p-8">
                        <LuFileText
                            size={86}
                            className="absolute top-5 right-6 text-(--landing-border)/45"
                            aria-hidden="true"
                        />
                        <div className="relative text-sm font-semibold text-(--landing-subtle)">
                            Total Test Cases
                        </div>
                        <div className="relative mt-3 text-4xl font-bold text-(--landing-text)">
                            {dashboard?.testcasesCount ?? 0}
                        </div>
                        <div className="relative mt-3 text-sm font-semibold text-(--landing-primary)">
                            {dashboard?.requirementsCount ?? 0} requirements
                        </div>
                    </AppCard>

                    <AppCard className="relative min-h-33 overflow-hidden p-8">
                        <LuClock3
                            size={92}
                            className="absolute top-5 right-7 text-(--landing-border)/45"
                            aria-hidden="true"
                        />
                        <div className="relative text-sm font-semibold text-(--landing-subtle)">
                            Automation Saved
                        </div>
                        <div className="relative mt-3 text-4xl font-bold text-(--landing-text)">
                            {dashboard?.generationAttempts ?? 0}
                        </div>
                    </AppCard>

                    <AppCard className="relative min-h-33 overflow-hidden p-8">
                        <LuShield
                            size={92}
                            className="absolute top-5 right-7 text-(--landing-border)/45"
                            aria-hidden="true"
                        />
                        <div className="relative text-sm font-semibold text-(--landing-subtle)">
                            Generation Success Rate
                        </div>
                        <div className="relative mt-3 text-4xl font-bold text-(--landing-text)">
                            {dashboard?.generationSuccessRate ?? 0}%
                        </div>
                    </AppCard>
                </section>
            )}

            {showExtra && (
                <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <AppCard className="min-h-44 p-6">
                        <h3 className="text-sm font-semibold text-(--landing-text)">
                            Generation Trend
                        </h3>
                        <div className="mt-4">
                            {trendBars.length === 0 ? (
                                <div className="text-sm text-(--landing-muted)">
                                    No trend data
                                </div>
                            ) : (
                                <ProjectBarsChart
                                    bars={trendBars}
                                    maxBarValue={maxTrendValue}
                                />
                            )}
                        </div>
                    </AppCard>

                    <AppCard className="min-h-44 p-6">
                        <h3 className="text-sm font-semibold text-(--landing-text)">
                            Projects
                        </h3>
                        <div className="mt-4 flex flex-col gap-3 text-sm">
                            {(dashboard?.projectBreakdown ?? []).map((p) => (
                                <div
                                    key={p.id}
                                    className="flex items-center justify-between"
                                >
                                    <div>
                                        <div className="font-semibold text-(--landing-text)">
                                            {p.name}
                                        </div>
                                        <div className="text-xs text-(--landing-muted)">
                                            Last activity:{' '}
                                            {formatDate(p.lastActivityAt)}
                                        </div>
                                    </div>
                                    <div className="text-right text-sm">
                                        <div className="font-bold">
                                            {p.testcasesCount}
                                        </div>
                                        <div className="text-xs text-(--landing-muted)">
                                            Testcases
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {dashboard?.projectBreakdown?.length === 0 && (
                                <div className="text-sm text-(--landing-muted)">
                                    No projects
                                </div>
                            )}
                        </div>
                    </AppCard>

                    <AppCard className="min-h-44 p-6">
                        <h3 className="text-sm font-semibold text-(--landing-text)">
                            Requirements
                        </h3>
                        <div className="mt-4 flex flex-col gap-3 text-sm">
                            {(dashboard?.requirementBreakdown ?? []).map(
                                (r) => (
                                    <div
                                        key={r.id}
                                        className="flex items-center justify-between"
                                    >
                                        <div>
                                            <div className="font-semibold text-(--landing-text)">
                                                {r.name}
                                            </div>
                                            <div className="text-xs text-(--landing-muted)">
                                                Last activity:{' '}
                                                {formatDate(r.lastActivityAt)}
                                            </div>
                                        </div>
                                        <div className="text-right text-sm">
                                            <div className="font-bold">
                                                {r.testcasesCount}
                                            </div>
                                            <div className="text-xs text-(--landing-muted)">
                                                Testcases
                                            </div>
                                        </div>
                                    </div>
                                )
                            )}
                            {dashboard?.requirementBreakdown?.length === 0 && (
                                <div className="text-sm text-(--landing-muted)">
                                    No requirements
                                </div>
                            )}
                        </div>
                    </AppCard>
                </section>
            )}
            {/* Chart row – skeleton while loading */}
            {isLoading ? (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {[1, 2, 3].map((key) => (
                        <AppCard key={key} className="min-h-70 p-8">
                            <Skeleton className="mb-6 h-5 w-40" />
                            <div className="mt-4 flex items-center justify-center">
                                <Skeleton className="h-44 w-44 rounded-full" />
                            </div>
                        </AppCard>
                    ))}
                </div>
            ) : (
                <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <AppCard className="min-h-70 p-8">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-semibold text-(--landing-text)">
                                Requirements Coverage
                            </h2>
                            <span className="text-xs font-semibold text-(--landing-subtle)">
                                Real-time
                            </span>
                        </div>

                        <div className="mt-8 flex items-center justify-center">
                            <div className="relative flex h-44 w-44 items-center justify-center">
                                <CoverageRing value={coverage.percentage} />
                                {/* <div className="absolute inset-[18px] rounded-full bg-(--landing-card)" /> */}
                                <div className="absolute text-center">
                                    <div className="text-3xl font-bold text-(--landing-text)">
                                        {coverage.percentage}%
                                    </div>
                                    <div className="mt-2 text-xs text-(--landing-muted)">
                                        {coverage.coveredRequirements} /{' '}
                                        {coverage.totalRequirements}{' '}
                                        requirements
                                    </div>
                                </div>
                            </div>
                        </div>
                    </AppCard>

                    <AppCard className="min-h-70 p-8">
                        <h2 className="text-base font-semibold text-(--landing-text)">
                            Test Case Types
                        </h2>

                        <div className="mt-8 flex items-center justify-between gap-8">
                            <TypeDonut
                                positive={positive}
                                negative={negative}
                                boundary={boundary}
                            />

                            <div className="flex flex-1 flex-col gap-6 text-sm">
                                <div className="flex items-start gap-4">
                                    <span className="mt-1 h-3 w-3 rounded-full bg-(--landing-primary)" />
                                    <div>
                                        <div className="text-(--landing-muted)">
                                            Positive
                                        </div>
                                        <div className="mt-1 font-bold text-(--landing-text)">
                                            {positive}%
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <span className="mt-1 h-3 w-3 rounded-full bg-purple-500" />
                                    <div>
                                        <div className="text-(--landing-muted)">
                                            Negative
                                        </div>
                                        <div className="mt-1 font-bold text-(--landing-text)">
                                            {negative}%
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <span className="mt-1 h-3 w-3 rounded-full bg-pink-500" />
                                    <div>
                                        <div className="text-(--landing-muted)">
                                            Boundary
                                        </div>
                                        <div className="mt-1 font-bold text-(--landing-text)">
                                            {boundary}%
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </AppCard>

                    <AppCard className="min-h-70 p-8">
                        <h2 className="text-base font-semibold text-(--landing-text)">
                            Test Cases per Project
                        </h2>

                        {bars.length === 0 ? (
                            <div className="mt-6">
                                <EmptyState
                                    icon={
                                        <LuFileText
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    }
                                    title="No project data"
                                    description="Create projects and generate test cases to see the breakdown here."
                                />
                            </div>
                        ) : (
                            <div className="relative mt-7 h-44 border-b border-(--landing-border)">
                                <ProjectBarsChart
                                    bars={bars}
                                    maxBarValue={maxBarValue}
                                />
                            </div>
                        )}
                    </AppCard>
                </section>
            )}

            <section>
                <div className="overflow-hidden rounded-2xl border border-(--landing-border) bg-(--landing-card)">
                    <div className="flex items-center justify-between px-6 py-6">
                        <h2 className="text-base font-semibold text-(--landing-text)">
                            Recent Generations
                        </h2>
                        <button
                            type="button"
                            className="text-sm font-semibold text-(--landing-primary) hover:underline focus-visible:outline-none"
                            onClick={() => navigate(ROUTES.projects)}
                        >
                            View All
                        </button>
                    </div>
                    {isLoading ? (
                        <div className="divide-y divide-(--landing-border) px-6">
                            {[1, 2, 3, 4].map((i) => (
                                <div
                                    key={i}
                                    className="flex items-center gap-6 py-4"
                                >
                                    <div className="h-6 w-24 animate-pulse rounded-full bg-(--landing-card)" />
                                    <div className="h-4 flex-1 animate-pulse rounded bg-(--landing-card)" />
                                    <div className="h-4 w-20 animate-pulse rounded bg-(--landing-card)" />
                                    <div className="h-4 w-16 animate-pulse rounded bg-(--landing-card)" />
                                    <div className="h-4 w-24 animate-pulse rounded bg-(--landing-card)" />
                                </div>
                            ))}
                        </div>
                    ) : recentRows.length === 0 ? (
                        <div className="p-8">
                            <EmptyState
                                icon={
                                    <LuFileText size={18} aria-hidden="true" />
                                }
                                title="No recent activity"
                                description="Generated test case activity will appear here once available."
                            />
                        </div>
                    ) : (
                        <DataTable
                            className="rounded-none border-x-0 border-b-0"
                            columns={recentColumns}
                            rows={recentRows}
                            rowKey={(row) => row.id}
                        />
                    )}
                </div>
            </section>
        </div>
    )
}
