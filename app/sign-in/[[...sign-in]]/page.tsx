"use client"

import { SignIn } from "@clerk/nextjs"
import { motion } from "framer-motion"
import Link from "next/link"
import { Zap } from "lucide-react"

export default function SignInPage() {
    return (
        <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden">
            {/* Background Ambience */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full animate-pulse-slow" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-500/10 blur-[100px] rounded-full animate-pulse-slow" style={{ animationDelay: '2s' }} />
            </div>

            <div className="relative z-10 w-full max-w-md px-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-8"
                >
                    <Link href="/" className="inline-flex items-center gap-2 mb-4 hover:opacity-80 transition-opacity">
                        <div className="w-8 h-8 rounded bg-cyan-500 flex items-center justify-center">
                            <Zap size={16} className="text-black" fill="currentColor" />
                        </div>
                        <span className="font-bold text-white tracking-tight text-xl">INFINITE<span className="text-cyan-400">ID</span></span>
                    </Link>
                    <p className="text-gray-400 text-sm">Industrial Grade Auth</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                    className="relative"
                >
                    {/* Glow Effect behind card */}
                    <div className="absolute -inset-1.5 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-2xl opacity-20 blur-lg" />

                    <SignIn
                        appearance={{
                            elements: {
                                rootBox: "w-full",
                                card: "bg-black/80 border border-white/10 backdrop-blur-xl shadow-2xl w-full",
                                headerTitle: "text-white font-bold text-xl",
                                headerSubtitle: "text-gray-400",
                                socialButtonsBlockButton: "bg-white/5 border border-white/10 hover:bg-white/10 text-white transition-colors",
                                socialButtonsBlockButtonText: "font-medium",
                                dividerLine: "bg-white/10",
                                dividerText: "text-gray-500",
                                formFieldLabel: "text-gray-300",
                                formFieldInput: "bg-white/5 border-white/10 text-white focus:border-cyan-500 transition-colors",
                                formButtonPrimary: "bg-cyan-500 hover:bg-cyan-400 text-black font-bold normal-case text-base py-3 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] transition-all",
                                footerActionLink: "text-cyan-400 hover:text-cyan-300",
                                identityPreviewText: "text-gray-300",
                                identityPreviewEditButton: "text-cyan-400 hover:text-cyan-300"
                            }
                        }}
                    />
                </motion.div>
            </div>
        </div>
    )
}
