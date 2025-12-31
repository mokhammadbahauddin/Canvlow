"use client"

import { cn } from "@/lib/utils"

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string
}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-muted/50",
        className
      )}
      {...props}
    />
  )
}

// Dashboard specific skeletons
export function ProjectCardSkeleton() {
  return (
    <div className="rounded-3xl border border-border bg-background/50 p-4 space-y-3">
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  )
}

export function ProjectGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProjectCardSkeleton key={i} />
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header skeleton */}
      <div className="h-16 border-b border-border px-6 flex items-center justify-between">
        <Skeleton className="h-8 w-32" />
        <div className="flex gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
      </div>

      {/* Sidebar skeleton */}
      <div className="flex">
        <div className="w-64 border-r border-border p-4 space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-8 w-1/2" />
        </div>

        {/* Main content skeleton */}
        <div className="flex-1 p-6">
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-32 rounded-2xl" />
          </div>
          <ProjectGridSkeleton />
        </div>
      </div>
    </div>
  )
}

// Canvas specific skeletons
export function CanvasSkeleton() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center relative">
      {/* Canvas area */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-muted" />
            <div className="absolute inset-0 rounded-full border-4 border-accent border-t-transparent animate-spin" />
          </div>
          <Skeleton className="h-4 w-32" />
        </div>
      </div>

      {/* Dock skeleton */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
        <div className="flex gap-2 p-3 rounded-full bg-muted/50 border border-border">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="w-10 h-10 rounded-full" />
          ))}
        </div>
      </div>

      {/* Zoom control skeleton */}
      <div className="absolute right-6 top-1/2 -translate-y-1/2">
        <div className="flex flex-col gap-2 p-2 rounded-2xl bg-muted/50 border border-border">
          <Skeleton className="w-8 h-8 rounded-xl" />
          <Skeleton className="w-8 h-8 rounded-xl" />
          <Skeleton className="w-8 h-8 rounded-xl" />
        </div>
      </div>
    </div>
  )
}

// Auth page skeleton
export function AuthSkeleton() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-full max-w-md p-8 space-y-6">
        <div className="flex items-center justify-center gap-2 mb-8">
          <Skeleton className="w-10 h-10 rounded-lg" />
          <Skeleton className="h-6 w-32" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="flex items-center gap-4">
          <Skeleton className="flex-1 h-px" />
          <Skeleton className="h-4 w-8" />
          <Skeleton className="flex-1 h-px" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  )
}

// Pricing page skeleton
export function PricingSkeleton() {
  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="max-w-5xl mx-auto px-6">
        <div className="text-center mb-16 space-y-4">
          <Skeleton className="h-6 w-32 mx-auto rounded-full" />
          <Skeleton className="h-16 w-96 mx-auto" />
          <Skeleton className="h-6 w-64 mx-auto" />
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-3xl border border-border p-10 space-y-6">
              <div className="flex items-center gap-3">
                <Skeleton className="w-12 h-12 rounded-2xl" />
                <Skeleton className="h-6 w-24" />
              </div>
              <Skeleton className="h-12 w-20" />
              <Skeleton className="h-4 w-full" />
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, j) => (
                  <div key={j} className="flex items-center gap-3">
                    <Skeleton className="w-5 h-5 rounded-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-14 w-full rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
