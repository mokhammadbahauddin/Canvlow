"use client"

import { DynamicDashboardView } from "@/lib/dynamic-imports"
import { PomodoroEngine } from "@/components/canvas/pomodoro-engine"
import { ActionNotifier } from "@/components/canvas/action-notifier"
import { ErrorBoundary } from "@/components/error-boundary"
import { useRouter } from "next/navigation"

export default function DashboardPage() {
    const router = useRouter()

    return (
        <ErrorBoundary>
            <main className="h-screen w-full overflow-hidden bg-background text-foreground">
                <ActionNotifier />
                <PomodoroEngine />
                <DynamicDashboardView
                    onEnterProject={() => router.push("/canvas")}
                    onLogout={() => router.push("/")}
                />
            </main>
        </ErrorBoundary>
    )
}
