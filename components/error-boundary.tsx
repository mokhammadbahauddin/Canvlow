"use client"

import React, { Component, ReactNode } from "react"
import { AlertTriangle, RefreshCw, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

interface Props {
    children: ReactNode
    fallback?: ReactNode
}

interface State {
    hasError: boolean
    error: Error | null
    errorInfo: React.ErrorInfo | null
}

/**
 * Error Boundary Component
 * 
 * Catches JavaScript errors in child components and displays a fallback UI.
 * Prevents the entire app from crashing when a single component fails.
 */
export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props)
        this.state = { hasError: false, error: null, errorInfo: null }
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        return { hasError: true, error }
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error("ErrorBoundary caught an error:", error, errorInfo)
        this.setState({ errorInfo })

        // TODO: Send to error reporting service (Sentry, etc.)
        // reportError({ error, errorInfo })
    }

    handleRetry = () => {
        this.setState({ hasError: false, error: null, errorInfo: null })
    }

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback
            }

            return <DefaultErrorUI error={this.state.error} onRetry={this.handleRetry} />
        }

        return this.props.children
    }
}

// Default error UI
function DefaultErrorUI({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
            <div className="max-w-md w-full text-center space-y-6">
                {/* Icon */}
                <div className="mx-auto w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center">
                    <AlertTriangle size={40} className="text-red-500" />
                </div>

                {/* Title */}
                <div>
                    <h1 className="text-2xl font-bold text-foreground mb-2">
                        Something went wrong
                    </h1>
                    <p className="text-muted-foreground">
                        Don't worry, your work is safe. Try refreshing or go back to dashboard.
                    </p>
                </div>

                {/* Error details (collapsed by default in production) */}
                {process.env.NODE_ENV === "development" && error && (
                    <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-2xl text-left">
                        <p className="text-xs font-mono text-red-400 break-all">
                            {error.message}
                        </p>
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Button onClick={onRetry} variant="outline" className="gap-2">
                        <RefreshCw size={16} />
                        Try Again
                    </Button>
                    <Link href="/dashboard">
                        <Button className="gap-2 bg-accent text-background hover:bg-accent/90">
                            <Home size={16} />
                            Go to Dashboard
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    )
}

// Canvas-specific error boundary with context-aware messaging
export function CanvasErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary
            fallback={
                <div className="min-h-screen bg-background flex items-center justify-center p-6">
                    <div className="max-w-md w-full text-center space-y-6">
                        <div className="mx-auto w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center">
                            <AlertTriangle size={40} className="text-amber-500" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-foreground mb-2">
                                Canvas Error
                            </h1>
                            <p className="text-muted-foreground">
                                The canvas encountered an error. Your strokes are auto-saved.
                            </p>
                        </div>
                        <div className="flex gap-3 justify-center">
                            <Button onClick={() => window.location.reload()} className="gap-2">
                                <RefreshCw size={16} />
                                Reload Canvas
                            </Button>
                            <Link href="/dashboard">
                                <Button variant="outline" className="gap-2">
                                    <Home size={16} />
                                    Dashboard
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            }
        >
            {children}
        </ErrorBoundary>
    )
}
