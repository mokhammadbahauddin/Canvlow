"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { CheckCircle2, ArrowRight, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function PaymentSuccessPage() {
    return (
        <div className="min-h-screen bg-background flex items-center justify-center relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/20 rounded-full blur-[120px] animate-pulse" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: "1s" }} />
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 text-center max-w-lg mx-auto px-6"
            >
                {/* Success Icon */}
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", delay: 0.2 }}
                    className="w-24 h-24 rounded-full bg-green-500/10 border-2 border-green-500/30 flex items-center justify-center mx-auto mb-8"
                >
                    <CheckCircle2 size={48} className="text-green-500" />
                </motion.div>

                {/* Title */}
                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-4xl md:text-5xl font-black tracking-tighter text-foreground mb-4"
                >
                    Welcome to <span className="text-accent">Pro</span>!
                </motion.h1>

                {/* Description */}
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-lg text-muted-foreground mb-8"
                >
                    Your payment was successful. You now have access to all premium features.
                </motion.p>

                {/* Features */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-muted/30 border border-border rounded-3xl p-6 mb-8"
                >
                    <div className="flex items-center gap-2 mb-4">
                        <Zap size={16} className="text-accent" fill="currentColor" />
                        <span className="text-sm font-bold uppercase tracking-widest text-accent">
                            Now Unlocked
                        </span>
                    </div>
                    <ul className="space-y-3 text-left">
                        {[
                            "Unlimited Projects",
                            "Focus Engine + Analytics",
                            "4K Export Module",
                            "Priority Support",
                        ].map((feature) => (
                            <li key={feature} className="flex items-center gap-3 text-sm text-foreground/80">
                                <CheckCircle2 size={16} className="text-green-500" />
                                {feature}
                            </li>
                        ))}
                    </ul>
                </motion.div>

                {/* CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                >
                    <Link href="/dashboard">
                        <Button className="h-14 px-8 rounded-2xl bg-accent text-white hover:bg-accent/90 font-bold uppercase tracking-widest text-sm shadow-lg shadow-accent/30">
                            Enter Studio
                            <ArrowRight size={16} className="ml-2" />
                        </Button>
                    </Link>
                </motion.div>

                {/* Support Link */}
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="mt-8 text-xs text-muted-foreground"
                >
                    Questions? <Link href="mailto:support@example.com" className="text-accent hover:underline">Contact Support</Link>
                </motion.p>
            </motion.div>
        </div>
    )
}
