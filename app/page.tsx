"use client"

import React, { useRef, useEffect } from "react"
import { motion, useScroll, useTransform } from "framer-motion"
import Image from "next/image"
import {
    Zap,
    CheckCircle2,
    Play,
    Github,
    Twitter,
    Sparkles,
    Layers,
    Infinity as InfinityIcon,
    Pencil,
    Timer,
    Cloud,
    Moon,
    FolderOpen,
    Download,
    User,
    Plus,
    MessageCircle,
    PenTool,
    Tablet,
    ExternalLink
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { useAuth, SignInButton, SignUpButton } from "@clerk/nextjs"
import { DrawingStrokeAnimation } from "@/components/marketing/drawing-stroke-animation"

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════

const NoiseOverlay = () => (
    <div
        className="fixed inset-0 pointer-events-none z-[9999] opacity-[0.03]"
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\' opacity=\'0.04\'/%3E%3C/svg%3E")' }}
    />
)

const GlassNav = ({ children, className }: { children: React.ReactNode, className?: string }) => (
    <div className={cn(
        "bg-white/[0.03] dark:bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] shadow-[0_4px_30px_rgba(0,0,0,0.5)]",
        className
    )}>
        {children}
    </div>
)

// ═══════════════════════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

export default function Page() {
    const router = useRouter()
    const containerRef = useRef<HTMLDivElement>(null)
    const { scrollYProgress } = useScroll()
    const { isLoaded, isSignedIn } = useAuth()

    // Auth-based redirect
    useEffect(() => {
        if (isLoaded && isSignedIn) {
            router.replace("/dashboard")
        }
    }, [isLoaded, isSignedIn, router])

    // Hero parallax
    const heroY = useTransform(scrollYProgress, [0, 0.2], [0, 50])

    // Loading state
    if (!isLoaded) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="relative w-16 h-16">
                        <div className="absolute inset-0 rounded-full border-4 border-muted" />
                        <div className="absolute inset-0 rounded-full border-4 border-[#a855f7] border-t-transparent animate-spin" />
                    </div>
                    <span className="text-sm text-muted-foreground font-medium">Loading...</span>
                </div>
            </div>
        )
    }

    // Redirect state
    if (isSignedIn) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="relative w-16 h-16">
                        <div className="absolute inset-0 rounded-full border-4 border-muted" />
                        <div className="absolute inset-0 rounded-full border-4 border-[#a855f7] border-t-transparent animate-spin" />
                    </div>
                    <span className="text-sm text-muted-foreground font-medium">Welcome back! Redirecting...</span>
                </div>
            </div>
        )
    }

    return (
        <div ref={containerRef} className="bg-background text-foreground font-sans antialiased overflow-x-hidden selection:bg-[#a855f7]/30 selection:text-[#a855f7]">
            <NoiseOverlay />

            {/* ═══════════════════════════════════════════════════════════════════
             AMBIENT BACKGROUND
         ═══════════════════════════════════════════════════════════════════ */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-indigo-600/10 rounded-full blur-[120px] mix-blend-screen animate-pulse" style={{ animationDuration: '5s' }} />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-[#a855f7]/5 rounded-full blur-[120px] mix-blend-screen" />
                {/* Vignette Effect */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,hsl(var(--background))_90%)] z-[2]" />
            </div>

            {/* ═══════════════════════════════════════════════════════════════════
             1. NAVIGATION
         ═══════════════════════════════════════════════════════════════════ */}
            <nav className="fixed top-6 left-0 right-0 z-50 flex justify-center px-4">
                <GlassNav className="rounded-full pl-6 pr-2 py-2 flex items-center justify-between w-full max-w-5xl transition-all hover:border-[#a855f7]/30">
                    {/* Logo */}
                    <div className="flex items-center gap-3 cursor-pointer group">
                        <div className="w-8 h-8 bg-[#a855f7] text-black rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.3)] group-hover:scale-110 transition-transform">
                            <InfinityIcon size={16} strokeWidth={2.5} />
                        </div>
                        <span className="font-bold tracking-tight text-sm hidden sm:block">INFINITE IDEAS</span>
                    </div>

                    {/* Nav Links */}
                    <div className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
                        <a href="#features" className="hover:text-foreground transition-colors duration-300">Features</a>
                        <a href="#showcase" className="hover:text-foreground transition-colors duration-300">Showcase</a>
                        <a href="#pricing" className="hover:text-foreground transition-colors duration-300">Pricing</a>
                    </div>

                    {/* Auth Buttons */}
                    <div className="flex items-center gap-2">
                        <SignInButton mode="modal">
                            <button className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors px-4 py-2">
                                Log In
                            </button>
                        </SignInButton>
                        <SignUpButton mode="modal">
                            <button className="group relative overflow-hidden rounded-full bg-white text-black px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest transition-all hover:scale-105 hover:shadow-[0_0_25px_-5px_#a855f7]">
                                <span className="relative z-10">Get Started Free</span>
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#a855f7]/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                            </button>
                        </SignUpButton>
                    </div>
                </GlassNav>
            </nav>

            {/* ═══════════════════════════════════════════════════════════════════
             2. HERO SECTION - REAL CANVAS PREVIEW
         ═══════════════════════════════════════════════════════════════════ */}
            <section className="relative z-10 min-h-screen flex flex-col items-center pt-32 md:pt-40 px-6 pb-20 overflow-hidden">
                {/* Status Pill */}
                <div className="inline-flex items-center gap-2 border border-border bg-card/50 backdrop-blur-md rounded-full px-3 py-1.5 mb-8 hover:bg-card transition-colors cursor-default">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a855f7] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#a855f7]" />
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Free Forever</span>
                </div>

                {/* Headline */}
                <motion.h1
                    style={{ y: heroY }}
                    className="text-center font-medium text-5xl md:text-7xl lg:text-8xl tracking-tighter leading-[0.9] mb-6"
                >
                    Your Ideas, <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#a855f7] to-purple-500">Infinite Canvas.</span>
                </motion.h1>

                {/* Subtext - HONEST */}
                <p className="text-center text-muted-foreground text-sm md:text-lg max-w-xl mx-auto font-light leading-relaxed mb-10">
                    A visual workspace for freehand drawing, note-taking, and organizing your thoughts.
                    Built for <span className="text-foreground font-medium">pen tablets</span> with pressure sensitivity support.
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
                    <SignUpButton mode="modal">
                        <button className="h-12 px-8 rounded-full bg-[#a855f7] text-black text-[11px] font-bold uppercase tracking-[0.15em] hover:bg-[#c084fc] transition-all hover:shadow-[0_0_40px_-10px_rgba(168,85,247,0.5)]">
                            Start Creating Free
                        </button>
                    </SignUpButton>
                    <button
                        onClick={() => router.push('/demo')}
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <Play size={16} className="text-[#a855f7]" />
                        <span>Try Demo Canvas</span>
                    </button>
                </div>

                {/* REAL Canvas Preview - Using actual screenshot */}
                <div className="w-full max-w-6xl relative group" style={{ perspective: '1000px' }}>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#a855f7]/10 via-purple-500/5 to-transparent blur-3xl opacity-0 group-hover:opacity-50 transition-opacity duration-1000 -z-10 rounded-full translate-y-20" />

                    <motion.div
                        whileHover={{ rotateX: 0, scale: 1.02 }}
                        initial={{ rotateX: 8 }}
                        transition={{ duration: 0.6 }}
                        className="relative bg-[#0F0F10] border border-white/10 rounded-2xl shadow-2xl overflow-hidden origin-center"
                        style={{ transformStyle: 'preserve-3d' }}
                    >
                        {/* Dot Grid Overlay */}
                        <div
                            className="absolute inset-0 opacity-20 pointer-events-none"
                            style={{
                                backgroundImage: 'radial-gradient(#444 1px, transparent 1px)',
                                backgroundSize: '24px 24px'
                            }}
                        />

                        {/* Window Chrome */}
                        <div className="absolute top-0 left-0 right-0 h-12 border-b border-white/5 bg-[#0F0F10]/80 backdrop-blur-sm flex items-center justify-between px-6 z-20">
                            <div className="flex gap-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/50" />
                                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                                <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/50" />
                            </div>
                            <div className="bg-black/40 backdrop-blur px-3 py-1 rounded-md text-[10px] text-neutral-400 font-mono flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#a855f7] animate-pulse" />
                                My_Canvas.ideas
                            </div>
                            <div className="w-16" />
                        </div>

                        {/* REAL Screenshot */}
                        <Image
                            src="/assets/camvasDark.png"
                            alt="Infinite Canvas - Real App Preview"
                            width={1920}
                            height={1080}
                            className="w-full h-auto"
                            priority
                        />
                    </motion.div>

                    {/* Real Feature Badges */}
                    <motion.div
                        animate={{ y: [0, -8, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute -left-4 top-1/4 bg-black/40 backdrop-blur-xl border border-white/10 border-l-2 border-l-[#a855f7] rounded-xl p-4 shadow-lg hidden lg:flex items-center gap-3"
                    >
                        <div className="w-10 h-10 rounded-lg bg-[#a855f7]/20 flex items-center justify-center">
                            <PenTool size={18} className="text-[#a855f7]" />
                        </div>
                        <div>
                            <div className="text-xs font-bold text-white">Pressure Sensitive</div>
                            <div className="text-[10px] text-neutral-400">Huion, Wacom, Apple Pencil</div>
                        </div>
                    </motion.div>

                    <motion.div
                        animate={{ y: [0, -8, 0] }}
                        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                        className="absolute -right-4 top-1/3 bg-black/40 backdrop-blur-xl border border-white/10 rounded-xl p-4 shadow-lg hidden lg:flex items-center gap-3 hover:border-purple-500/50 transition-colors"
                    >
                        <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                            <Cloud size={18} className="text-purple-400" />
                        </div>
                        <div>
                            <div className="text-xs font-bold text-white">Cloud Sync</div>
                            <div className="text-[10px] text-neutral-400">Access anywhere</div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════════════════════════════════
             ANIMATED DRAWING STROKES - Visual Flair
         ═══════════════════════════════════════════════════════════════════ */}
            <div className="relative py-8 overflow-hidden opacity-60">
                <DrawingStrokeAnimation
                    className="w-full max-w-4xl mx-auto"
                    delay={0.5}
                    color="#a855f7"
                />
            </div>

            {/* ═══════════════════════════════════════════════════════════════════
             3. REAL FEATURES - What You Actually Get
         ═══════════════════════════════════════════════════════════════════ */}
            <section id="features" className="py-24 px-6 max-w-7xl mx-auto">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-4xl font-medium tracking-tight mb-4">What you actually get</h2>
                    <p className="text-muted-foreground text-sm md:text-base font-light max-w-2xl mx-auto">No fluff, no fake promises. These are the real features built into Infinite Ideas.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Feature 1: Infinite Canvas */}
                    <div className="group relative p-8 rounded-xl bg-card border border-border hover:border-[#a855f7]/30 transition-colors overflow-hidden">
                        <div className="w-12 h-12 rounded-lg bg-[#a855f7]/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <Pencil size={24} className="text-[#a855f7]" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Freehand Drawing</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Draw naturally with pen, pencil, brush, and marker tools. Real pressure sensitivity for tablet users.</p>
                    </div>

                    {/* Feature 2: Focus Mode */}
                    <div className="group relative p-8 rounded-xl bg-card border border-border hover:border-purple-500/30 transition-colors overflow-hidden">
                        <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <Timer size={24} className="text-purple-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Focus Timer</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Built-in Pomodoro timer to help you stay productive. Track your focus sessions directly in the app.</p>
                    </div>

                    {/* Feature 3: Cloud Sync */}
                    <div className="group relative p-8 rounded-xl bg-card border border-border hover:border-green-500/30 transition-colors overflow-hidden">
                        <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <Cloud size={24} className="text-green-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Cloud Sync</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Your projects sync automatically to the cloud. Access your work from any device, anytime.</p>
                    </div>

                    {/* Feature 4: Dark/Light Mode */}
                    <div className="group relative p-8 rounded-xl bg-card border border-border hover:border-amber-500/30 transition-colors overflow-hidden">
                        <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <Moon size={24} className="text-amber-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Dark & Light Mode</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Easy on your eyes day or night. Theme automatically matches your system preference.</p>
                    </div>

                    {/* Feature 5: File Management */}
                    <div className="group relative p-8 rounded-xl bg-card border border-border hover:border-blue-500/30 transition-colors overflow-hidden">
                        <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <FolderOpen size={24} className="text-blue-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Organize Projects</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Create folders, move projects, and keep your workspace organized. Simple file management built in.</p>
                    </div>

                    {/* Feature 6: Tablet Support */}
                    <div className="group relative p-8 rounded-xl bg-card border border-border hover:border-rose-500/30 transition-colors overflow-hidden">
                        <div className="w-12 h-12 rounded-lg bg-rose-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <Tablet size={24} className="text-rose-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Pen Tablet Ready</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Optimized for Huion, Wacom, and other drawing tablets. Zero latency pen input with pressure support.</p>
                    </div>
                </div>
            </section>

            {/* ═══════════════════════════════════════════════════════════════════
             4. SHOWCASE - REAL Dashboard Preview
         ═══════════════════════════════════════════════════════════════════ */}
            <section id="showcase" className="py-24 bg-muted/30 border-y border-border relative overflow-hidden">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
                        <div>
                            <h2 className="text-3xl font-medium tracking-tight mb-2">Your Command Center</h2>
                            <p className="text-muted-foreground text-sm font-light">Manage all your projects, folders, and recent work in one place.</p>
                        </div>
                    </div>

                    {/* REAL Dashboard Screenshot */}
                    <motion.div
                        whileHover={{ scale: 1.01 }}
                        transition={{ duration: 0.5 }}
                        className="rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
                    >
                        <Image
                            src="/assets/filemanager.png"
                            alt="Dashboard - Real App Preview"
                            width={1920}
                            height={1080}
                            className="w-full h-auto"
                        />
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════════════════════════════════
             5. FOCUS MODE - REAL Timer Preview
         ═══════════════════════════════════════════════════════════════════ */}
            <section className="py-24 px-6 bg-black/20 dark:bg-black/30 border-y border-border relative overflow-hidden">
                {/* Grid Background */}
                <div
                    className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: 'linear-gradient(to right, #808080 1px, transparent 1px), linear-gradient(to bottom, #808080 1px, transparent 1px)',
                        backgroundSize: '40px 40px'
                    }}
                />
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
                    {/* Text Content */}
                    <div>
                        <div className="flex items-center gap-2 mb-6">
                            <span className="w-2 h-2 rounded-full bg-[#a855f7] animate-pulse" />
                            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Focus Mode</span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-6 leading-tight">
                            Stay focused, <br />
                            <span className="text-[#a855f7]">get more done.</span>
                        </h2>
                        <p className="text-lg text-muted-foreground font-light mb-8">
                            Built-in Pomodoro timer helps you work in focused sessions. Track your productivity and take breaks when you need them.
                        </p>
                        <div className="flex gap-8 border-t border-border pt-8">
                            <div>
                                <div className="text-3xl font-bold mb-1">25<span className="text-lg text-muted-foreground">min</span></div>
                                <div className="text-xs text-muted-foreground">Focus Duration</div>
                            </div>
                            <div>
                                <div className="text-3xl font-bold mb-1">5<span className="text-lg text-muted-foreground">min</span></div>
                                <div className="text-xs text-muted-foreground">Break Time</div>
                            </div>
                        </div>
                    </div>

                    {/* REAL Focus Timer Screenshot */}
                    <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="relative"
                    >
                        <div className="absolute inset-0 bg-[#a855f7]/10 blur-[80px] -z-10" />
                        <div className="rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
                            <Image
                                src="/assets/DeepFocus.png"
                                alt="Focus Mode Timer - Real App Preview"
                                width={800}
                                height={600}
                                className="w-full h-auto"
                            />
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════════════════════════════════
             6. TOOLS BENTO - REAL Feature Previews
         ═══════════════════════════════════════════════════════════════════ */}
            <section className="py-24 px-6 max-w-7xl mx-auto">
                <div className="mb-16">
                    <h2 className="text-3xl font-medium tracking-tight mb-4">More tools, more power</h2>
                    <p className="text-muted-foreground text-sm">Everything you need to bring your ideas to life.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Color Palette - REAL */}
                    <motion.div
                        whileHover={{ y: -5 }}
                        className="rounded-2xl border border-border bg-card p-6 overflow-hidden group"
                    >
                        <div className="w-10 h-10 rounded-full bg-[#a855f7]/10 flex items-center justify-center mb-4">
                            <Sparkles size={20} className="text-[#a855f7]" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Smart Colors</h3>
                        <p className="text-sm text-muted-foreground mb-4">Pick from beautiful color palettes or create your own.</p>
                        <div className="rounded-xl overflow-hidden border border-border">
                            <Image
                                src="/assets/ColorPallete.png"
                                alt="Color Palette"
                                width={400}
                                height={300}
                                className="w-full h-auto"
                            />
                        </div>
                    </motion.div>

                    {/* Export - REAL */}
                    <motion.div
                        whileHover={{ y: -5 }}
                        className="rounded-2xl border border-border bg-card p-6 overflow-hidden group"
                    >
                        <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center mb-4">
                            <Download size={20} className="text-purple-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Export Options</h3>
                        <p className="text-sm text-muted-foreground mb-4">Export your work as PNG, SVG, or PDF. Print-ready quality.</p>
                        <div className="rounded-xl overflow-hidden border border-border">
                            <Image
                                src="/assets/Export.png"
                                alt="Export Options"
                                width={400}
                                height={300}
                                className="w-full h-auto"
                            />
                        </div>
                    </motion.div>

                    {/* Dark Mode - REAL */}
                    <motion.div
                        whileHover={{ y: -5 }}
                        className="rounded-2xl border border-border bg-card p-6 overflow-hidden group"
                    >
                        <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center mb-4">
                            <Moon size={20} className="text-amber-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">Beautiful Themes</h3>
                        <p className="text-sm text-muted-foreground mb-4">Dark mode that's easy on your eyes. Light mode for daytime work.</p>
                        <div className="rounded-xl overflow-hidden border border-border">
                            <Image
                                src="/assets/Darkmode.png"
                                alt="Dark Mode"
                                width={400}
                                height={300}
                                className="w-full h-auto"
                            />
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ═══════════════════════════════════════════════════════════════════
             7. PRICING - Matches Dashboard Theme
         ═══════════════════════════════════════════════════════════════════ */}
            <section id="pricing" className="py-24 px-6 border-t border-border">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-medium tracking-tight mb-4">Simple pricing</h2>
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

            {/* ═══════════════════════════════════════════════════════════════════
             8. FOOTER - Relevant Links
         ═══════════════════════════════════════════════════════════════════ */}
            <footer className="border-t border-border py-16">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
                        {/* Logo */}
                        <div className="col-span-2 md:col-span-1">
                            <div className="flex items-center gap-2 mb-4">
                                <div className="w-6 h-6 bg-[#a855f7] rounded flex items-center justify-center">
                                    <InfinityIcon size={14} className="text-black" />
                                </div>
                                <span className="text-sm font-medium">Infinite Ideas</span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                A visual workspace for creative minds.
                            </p>
                        </div>

                        {/* Product */}
                        <div>
                            <h4 className="text-xs font-semibold mb-4">Product</h4>
                            <ul className="space-y-2 text-xs text-muted-foreground">
                                <li><a href="#features" className="hover:text-[#a855f7] transition-colors">Features</a></li>
                                <li><a href="#pricing" className="hover:text-[#a855f7] transition-colors">Pricing</a></li>
                                <li><a href="/canvas" className="hover:text-[#a855f7] transition-colors">Try Demo</a></li>
                            </ul>
                        </div>

                        {/* Support */}
                        <div>
                            <h4 className="text-xs font-semibold mb-4">Support</h4>
                            <ul className="space-y-2 text-xs text-muted-foreground">
                                <li><a href="mailto:support@infiniteideas.app" className="hover:text-[#a855f7] transition-colors">Contact Us</a></li>
                                <li><a href="https://discord.gg/" target="_blank" rel="noopener noreferrer" className="hover:text-[#a855f7] transition-colors">Discord</a></li>
                            </ul>
                        </div>

                        {/* Legal */}
                        <div>
                            <h4 className="text-xs font-semibold mb-4">Legal</h4>
                            <ul className="space-y-2 text-xs text-muted-foreground">
                                <li><a href="/privacy" className="hover:text-[#a855f7] transition-colors">Privacy Policy</a></li>
                                <li><a href="/terms" className="hover:text-[#a855f7] transition-colors">Terms of Service</a></li>
                            </ul>
                        </div>
                    </div>

                    {/* Copyright */}
                    <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-border">
                        <div className="text-xs text-muted-foreground">© 2025 Infinite Ideas. All rights reserved.</div>
                        <div className="flex gap-4 mt-4 md:mt-0">
                            <a href="https://twitter.com/" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors"><Twitter size={16} /></a>
                            <a href="https://github.com/" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors"><Github size={16} /></a>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    )
}
