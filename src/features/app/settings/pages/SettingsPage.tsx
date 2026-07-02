import { FiActivity, FiCode, FiShield } from 'react-icons/fi'
import { AppCard } from '../../shared/components/AppCard'
import { AppBadge } from '../../shared/components/AppBadge'
import { EmptyState } from '../../shared/components/EmptyState'
import { MotionReveal } from '../../../landing/components/MotionReveal'
import { Skeleton } from '../../../../components/ui/Skeleton'
import { useAuth } from '../../../../hooks/useAuth'
import { useEffect, useState } from 'react'
import { authApi } from '../../../../lib/apiClient'
import type { ActivityItem, UserProfile } from '../../../../types'
import { Toast } from '../../../../components/ui/Toast'
import { LuActivity } from 'react-icons/lu'

function activityIcon(type: string) {
    if (type === 'TESTCASE_GENERATED') return FiActivity
    if (type === 'ADDED_REQUIREMENT') return FiCode
    return FiShield
}

function activityIconClass(type: string) {
    if (type === 'TESTCASE_GENERATED') return 'text-teal-300'
    if (type === 'ADDED_REQUIREMENT') return 'text-blue-300'
    return 'text-violet-300'
}

function formatActivityTime(activity: ActivityItem) {
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(new Date(activity.time))
}

export function SettingsPage() {
    const { user } = useAuth()
    const [apiProfile, setApiProfile] = useState<UserProfile | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const displayName =
        apiProfile?.username ??
        user?.username ??
        user?.email?.split('@')[0] ??
        'TestGen User'
    const displayEmail = apiProfile?.email ?? user?.email ?? ''
    const displayRole = apiProfile?.role ?? user?.role ?? 'CUSTOMER'
    const displayBio =
        apiProfile?.jobDescription ??
        'Manage projects, requirements, and generated test cases from your TestGen workspace.'
    const initials = displayName.slice(0, 2).toUpperCase()
    const apiActivities = apiProfile?.recentActivity ?? []

    useEffect(() => {
        let mounted = true

        async function loadProfile() {
            setIsLoading(true)
            try {
                const data = await authApi.getProfile()
                if (mounted) setApiProfile(data)
            } catch (err) {
                if (mounted) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Unable to load profile'
                    )
                }
            } finally {
                if (mounted) setIsLoading(false)
            }
        }

        void loadProfile()

        return () => {
            mounted = false
        }
    }, [])

    return (
        <div className="flex flex-col gap-6">
            {error ? <Toast variant="error">{error}</Toast> : null}

            <MotionReveal>
                <AppCard className="p-6 sm:p-8">
                    <div className="flex flex-col gap-6">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-5">
                                {isLoading ? (
                                    <Skeleton className="h-20 w-20 shrink-0 rounded-full" />
                                ) : (
                                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-(--landing-primary)/35 bg-(--landing-background)/30 text-lg font-semibold text-(--landing-text)">
                                        <span aria-hidden="true">
                                            {initials}
                                        </span>
                                    </div>
                                )}

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-col gap-3">
                                        <div className="flex flex-col gap-2">
                                            {isLoading ? (
                                                <>
                                                    <Skeleton className="h-8 w-48" />
                                                    <Skeleton className="h-5 w-20" />
                                                </>
                                            ) : (
                                                <>
                                                    <h1 className="text-2xl font-semibold text-(--landing-text) sm:text-[30px]">
                                                        {displayName}
                                                    </h1>
                                                    <AppBadge
                                                        variant="success"
                                                        className="w-fit"
                                                    >
                                                        {displayRole}
                                                    </AppBadge>
                                                </>
                                            )}
                                        </div>

                                        {isLoading ? (
                                            <Skeleton className="h-4 w-36" />
                                        ) : (
                                            <p className="text-sm text-(--landing-subtle)">
                                                {displayEmail}
                                            </p>
                                        )}

                                        {isLoading ? (
                                            <Skeleton className="h-4 w-full max-w-md" />
                                        ) : (
                                            <p className="max-w-2xl text-sm leading-relaxed text-(--landing-muted) sm:text-[15px]">
                                                {displayBio}
                                            </p>
                                        )}
                                    </div>
                                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        {[
                                            {
                                                value:
                                                    apiProfile?.testcasesCount ??
                                                    0,
                                                label: 'Test Cases Generated',
                                            },
                                            {
                                                value:
                                                    apiProfile?.projectsCount ??
                                                    0,
                                                label: 'Projects',
                                            },
                                            {
                                                value: `${apiProfile?.generationSuccessRate ?? 0}%`,
                                                label: 'Generation Success Rate',
                                            },
                                        ].map((stat) => (
                                            <div key={stat.label}>
                                                {isLoading ? (
                                                    <>
                                                        <Skeleton className="h-7 w-16" />
                                                        <Skeleton className="mt-1 h-3 w-24" />
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="text-2xl font-semibold text-(--landing-text)">
                                                            {stat.value}
                                                        </div>
                                                        <div className="mt-1 text-xs text-(--landing-subtle)">
                                                            {stat.label}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </AppCard>
            </MotionReveal>

            <div className="grid grid-cols-1 gap-6">
                <MotionReveal
                    className="flex flex-col gap-6 lg:col-span-2"
                    delay={0.06}
                >
                    <AppCard>
                        <div className="flex flex-col gap-5">
                            <h2 className="text-sm font-semibold text-(--landing-text)">
                                Recent Test Generation Activity
                            </h2>

                            {isLoading ? (
                                <div className="divide-y divide-(--landing-border)">
                                    {[1, 2, 3].map((i) => (
                                        <div
                                            key={i}
                                            className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                                        >
                                            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                                            <div className="flex-1">
                                                <Skeleton className="h-4 w-32" />
                                                <Skeleton className="mt-2 h-3 w-20" />
                                            </div>
                                            <Skeleton className="h-3 w-16" />
                                        </div>
                                    ))}
                                </div>
                            ) : apiActivities.length === 0 ? (
                                <EmptyState
                                    icon={
                                        <LuActivity
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    }
                                    title="No recent activity"
                                    description="Your test generation activity will appear here once you start generating test cases."
                                />
                            ) : (
                                <div className="divide-y divide-(--landing-border)">
                                    {apiActivities.map((activity, index) => {
                                        const Icon = activityIcon(activity.type)
                                        const key = `${activity.type}-${activity.name}-${activity.time}-${index}`

                                        return (
                                            <div
                                                key={key}
                                                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="flex items-start gap-4">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--landing-background)/30">
                                                        <Icon
                                                            size={18}
                                                            className={activityIconClass(
                                                                activity.type
                                                            )}
                                                        />
                                                    </div>

                                                    <div className="min-w-0">
                                                        <div className="text-sm font-medium capitalize text-(--landing-text)">
                                                            {activity.type
                                                                .toLowerCase()
                                                                .split('_')
                                                                .join(' ')}
                                                        </div>
                                                        <div className="mt-1 text-xs text-(--landing-muted)">
                                                            {activity.name}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="text-xs text-(--landing-subtle) sm:text-right">
                                                    {formatActivityTime(
                                                        activity
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </AppCard>
                </MotionReveal>
            </div>
        </div>
    )
}
