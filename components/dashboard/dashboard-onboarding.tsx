"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Sparkles, FolderOpen, PenTool, Users, Zap, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface DashboardOnboardingProps {
    onComplete?: () => void
    onSkip?: () => void
}

const ONBOARDING_STEPS = [
    {
        icon: Sparkles,
        title: "Welcome to Infinite Ideas",
        description: "Your professional creative workspace. Let's take a quick tour!",
        color: "from-purple-500 to-cyan-500"
    },
    {
        icon: FolderOpen,
        title: "Organize Your Work",
        description: "Create folders and projects to keep everything tidy. Drag and drop to reorganize.",
        color: "from-blue-500 to-purple-500"
    },
    {
        icon: PenTool,
        title: "Powerful Drawing Tools",
        description: "Professional-grade inking with pressure sensitivity, shapes, and smart features.",
        color: "from-pink-500 to-orange-500"
    },
    {
        icon: Users,
        title: "Real-time Collaboration",
        description: "Share your canvas and work together with teammates in real-time.",
        color: "from-green-500 to-teal-500"
    },
    {
        icon: Zap,
        title: "You're All Set!",
        description: "Create your first project and start bringing your ideas to life.",
        color: "from-yellow-500 to-red-500"
    }
]

export function DashboardOnboarding({ onComplete, onSkip }: DashboardOnboardingProps) {
    const [isVisible, setIsVisible] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)

    useEffect(() => {
        // Check if user has seen onboarding
        const hasSeenOnboarding = localStorage.getItem("dashboard-onboarding-complete")
        if (!hasSeenOnboarding) {
            setIsVisible(true)
        }
    }, [])

    const handleNext = () => {
        if (currentStep < ONBOARDING_STEPS.length - 1) {
            setCurrentStep(currentStep + 1)
        } else {
            handleComplete()
        }
    }

    const handleComplete = () => {
        localStorage.setItem("dashboard-onboarding-complete", "true")
        setIsVisible(false)
        onComplete?.()
    }

    const handleSkip = () => {
        localStorage.setItem("dashboard-onboarding-complete", "true")
        setIsVisible(false)
        onSkip?.()
    }

    const step = ONBOARDING_STEPS[currentStep]
    const Icon = step.icon

    return (
        <AnimatePresence>
            {isVisible && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-sm"
                        onClick={handleSkip}
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] w-full max-w-md px-4"
                    >
                        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden">
                            {/* Close button */}
                            <button
                                onClick={handleSkip}
                                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-800/50 hover:bg-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white transition-all z-10"
                            >
                                <X size={16} />
                            </button>

                            {/* Icon Section */}
                            <div className={`relative h-40 bg-gradient-to-br ${step.color} flex items-center justify-center`}>
                                <motion.div
                                    key={currentStep}
                                    initial={{ scale: 0, rotate: -180 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    transition={{ type: "spring", damping: 15 }}
                                    className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center"
                                >
                                    <Icon size={40} className="text-white" />
                                </motion.div>

                                {/* Step indicator */}
                                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                                    {ONBOARDING_STEPS.map((_, index) => (
                                        <div
                                            key={index}
                                            className={`w-2 h-2 rounded-full transition-all ${index === currentStep ? "bg-white w-6" : "bg-white/40"
                                                }`}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-8 text-center">
                                <motion.h2
                                    key={`title-${currentStep}`}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="text-2xl font-bold text-white mb-2"
                                >
                                    {step.title}
                                </motion.h2>
                                <motion.p
                                    key={`desc-${currentStep}`}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.1 }}
                                    className="text-zinc-400 mb-8"
                                >
                                    {step.description}
                                </motion.p>

                                {/* Buttons */}
                                <div className="flex gap-3">
                                    <Button
                                        variant="ghost"
                                        onClick={handleSkip}
                                        className="flex-1 text-zinc-400 hover:text-white"
                                    >
                                        Skip
                                    </Button>
                                    <Button
                                        onClick={handleNext}
                                        data-testid="onboarding-next"
                                        className={`flex-1 bg-gradient-to-r ${step.color} text-white border-0 hover:opacity-90`}
                                    >
                                        {currentStep === ONBOARDING_STEPS.length - 1 ? (
                                            "Get Started"
                                        ) : (
                                            <>
                                                Next
                                                <ArrowRight size={16} className="ml-2" />
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}
