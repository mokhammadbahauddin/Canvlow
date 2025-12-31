"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Home, ArrowLeft, Infinity as InfinityIcon, Search } from "lucide-react"

export default function NotFound() {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-6 relative overflow-hidden">
            {/* Ambient Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-purple-600/10 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-[#a855f7]/5 rounded-full blur-[120px]" />
            </div>

            {/* Content */}
            <div className="relative z-10 text-center max-w-lg">
                {/* 404 Number */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="mb-8"
                >
                    <span className="text-[150px] md:text-[200px] font-bold leading-none text-transparent bg-clip-text bg-gradient-to-b from-[#a855f7] to-purple-900/30">
                        404
                    </span>
                </motion.div>

                {/* Message */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                >
                    <h1 className="text-3xl md:text-4xl font-bold mb-4">
                        Page not found
                    </h1>
                    <p className="text-muted-foreground mb-8">
                        Looks like this canvas doesn't exist. Let's get you back to creating.
                    </p>
                </motion.div>

                {/* Actions */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-4"
                >
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[#a855f7] text-white text-sm font-bold uppercase tracking-wider hover:bg-[#9333ea] transition-all hover:shadow-[0_0_30px_-5px_rgba(168,85,247,0.5)]"
                    >
                        <Home size={18} />
                        Go Home
                    </Link>
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-border text-sm font-medium hover:bg-card transition-all"
                    >
                        <ArrowLeft size={18} />
                        Dashboard
                    </Link>
                </motion.div>

                {/* Logo */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="mt-16 flex items-center justify-center gap-2 text-muted-foreground"
                >
                    <div className="w-6 h-6 bg-[#a855f7] text-white rounded flex items-center justify-center">
                        <InfinityIcon size={14} />
                    </div>
                    <span className="text-sm font-medium">Infinite Ideas</span>
                </motion.div>
            </div>
        </div>
    )
}
