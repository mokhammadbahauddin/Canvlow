"use client"

import { Suspense } from "react"
import { PricingSkeleton } from "@/components/ui/skeleton"
import { Zap, ArrowLeft, CheckCircle2, User, Infinity as InfinityIcon } from "lucide-react"
import Link from "next/link"
import { SignUpButton } from "@clerk/nextjs"

// Simple inline pricing component
function InlinePricingSection() {
    return (
        <section className="py-16 px-6">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-5xl font-medium tracking-tight mb-4">Simple pricing</h1>
                    <p className="text-muted-foreground">Start free, upgrade when you need more.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Free Tier */}
                    <div className="p-8 rounded-2xl border border-border bg-card hover:bg-card/80 transition-all">
                        <div className="flex justify-between items-start mb-8">
                            <div>
                                <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Free</div>
                                <div className="text-4xl font-bold">$0</div>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                                <User size={20} className="text-muted-foreground" />
                            </div>
                        </div>
                        <ul className="space-y-4 mb-8">
                            <li className="flex items-center gap-3 text-sm text-muted-foreground">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> Unlimited canvases
                            </li>
                            <li className="flex items-center gap-3 text-sm text-muted-foreground">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> All drawing tools
                            </li>
                            <li className="flex items-center gap-3 text-sm text-muted-foreground">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> Focus timer
                            </li>
                            <li className="flex items-center gap-3 text-sm text-muted-foreground">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> Local storage
                            </li>
                        </ul>
                        <SignUpButton mode="modal">
                            <button className="w-full py-3 rounded-xl border border-border hover:bg-muted text-sm font-medium transition-all">
                                Get Started Free
                            </button>
                        </SignUpButton>
                    </div>

                    {/* Pro Tier */}
                    <div className="relative p-8 rounded-2xl border-2 border-[#a855f7]/50 bg-card shadow-[0_0_40px_-10px_rgba(168,85,247,0.15)]">
                        <div className="absolute top-0 right-0 bg-[#a855f7] text-black px-3 py-1 rounded-bl-xl text-[10px] font-bold uppercase tracking-widest">Pro</div>

                        <div className="flex justify-between items-start mb-8">
                            <div>
                                <div className="text-xs font-bold uppercase tracking-widest text-[#a855f7] mb-2">Pro</div>
                                <div className="text-4xl font-bold">$8<span className="text-lg text-muted-foreground font-normal">/mo</span></div>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-[#a855f7]/20 flex items-center justify-center">
                                <Zap size={20} className="text-[#a855f7]" />
                            </div>
                        </div>
                        <ul className="space-y-4 mb-8">
                            <li className="flex items-center gap-3 text-sm">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> Everything in Free
                            </li>
                            <li className="flex items-center gap-3 text-sm">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> Cloud sync
                            </li>
                            <li className="flex items-center gap-3 text-sm">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> Priority support
                            </li>
                            <li className="flex items-center gap-3 text-sm">
                                <CheckCircle2 size={16} className="text-[#a855f7]" /> Early access to features
                            </li>
                        </ul>
                        <SignUpButton mode="modal">
                            <button className="w-full py-3 rounded-xl bg-[#a855f7] hover:bg-[#c084fc] text-black text-sm font-bold transition-all">
                                Upgrade to Pro
                            </button>
                        </SignUpButton>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default function PricingPage() {
    return (
        <div className="min-h-screen bg-background">
            {/* Navigation */}
            <nav className="fixed top-0 inset-x-0 z-50 px-6 py-4 bg-background/80 backdrop-blur-xl border-b border-border">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                        <div className="w-8 h-8 bg-[#a855f7] text-black rounded-full flex items-center justify-center">
                            <InfinityIcon size={16} strokeWidth={2.5} />
                        </div>
                        <span className="font-bold tracking-tighter text-lg">INFINITE IDEAS</span>
                    </Link>

                    <Link
                        href="/"
                        className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft size={16} />
                        Back to Home
                    </Link>
                </div>
            </nav>

            {/* Main Content with Suspense */}
            <main className="pt-24">
                <Suspense fallback={<PricingSkeleton />}>
                    <InlinePricingSection />
                </Suspense>
            </main>

            {/* Footer */}
            <footer className="py-12 px-6 border-t border-border">
                <div className="max-w-7xl mx-auto text-center">
                    <p className="text-xs text-muted-foreground">
                        © 2024 Infinite Ideas. All rights reserved.
                    </p>
                </div>
            </footer>
        </div>
    )
}
