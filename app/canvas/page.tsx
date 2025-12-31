"use client"

import { DynamicInfiniteCanvas } from "@/lib/dynamic-imports"
import { PomodoroEngine } from "@/components/canvas/pomodoro-engine"
import { AutoSave } from "@/components/canvas/auto-save"
import { ActionNotifier } from "@/components/canvas/action-notifier"
import { CanvasErrorBoundary } from "@/components/error-boundary"
import { useRouter } from "next/navigation"

export default function CanvasPage() {
    const router = useRouter()

    return (
        <CanvasErrorBoundary>
            <main className="h-screen w-full overflow-hidden bg-background text-foreground">
                <ActionNotifier />
                <PomodoroEngine />
                <AutoSave />
                <DynamicInfiniteCanvas onBackToDashboard={() => router.push("/dashboard")} />
            </main>
        </CanvasErrorBoundary>
    )
}
