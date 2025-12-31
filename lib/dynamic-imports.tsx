"use client"

import dynamic from 'next/dynamic'
import { Suspense } from 'react'
import { CanvasSkeleton, DashboardSkeleton } from '@/components/ui/skeleton'

/**
 * Dynamic Imports for Heavy Components
 * 
 * These components are loaded on-demand to reduce initial bundle size.
 * Use these instead of direct imports in pages.
 */

// Canvas components (heaviest - drawing engine, gesture handlers)
export const DynamicInfiniteCanvas = dynamic(
    () => import('@/components/canvas/infinite-canvas'),
    {
        loading: () => <CanvasSkeleton />,
        ssr: false, // Canvas requires window
    }
)

// Dashboard components
export const DynamicDashboardView = dynamic(
    () => import('@/components/dashboard/dashboard-view').then(mod => ({ default: mod.DashboardView })),
    {
        loading: () => <DashboardSkeleton />,
        ssr: false,
    }
)

// Marketing components - removed (LandingPage now in app/page.tsx, PricingSection inline)

// Tool panels (load when needed)
export const DynamicToolPropertiesPanel = dynamic(
    () => import('@/components/canvas/tool-properties-panel').then(mod => ({ default: mod.ToolPropertiesPanel })),
    { ssr: false }
)

export const DynamicColorWheel = dynamic(
    () => import('@/components/canvas/color-wheel'),
    { ssr: false }
)

// Tour components
export const DynamicCanvasTour = dynamic(
    () => import('@/components/canvas/canvas-tour').then(mod => ({ default: mod.CanvasTour })),
    { ssr: false }
)

// Helper to wrap dynamic components with Suspense
export function LazyLoad({
    children,
    fallback = null
}: {
    children: React.ReactNode
    fallback?: React.ReactNode
}) {
    return <Suspense fallback={fallback}>{children}</Suspense>
}
