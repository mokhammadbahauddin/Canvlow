"use client"

import Image from "next/image"
import { motion } from "framer-motion"
import { Plus, Sparkles, FileText, Palette, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
    type: "canvas" | "projects" | "folder"
    onAction?: () => void
    className?: string
}

export function EmptyState({ type, onAction, className }: EmptyStateProps) {
    const content = {
        canvas: {
            title: "Your Canvas Awaits",
            description: "Start creating! Draw, write, or import documents to begin your visual thinking journey.",
            action: "Start Drawing",
            icon: <Palette size={24} />,
            tips: ["Use pen or pencil for freehand drawing", "Import PDFs to annotate", "Pinch to zoom, drag to pan"]
        },
        projects: {
            title: "No Projects Yet",
            description: "Create your first project to start organizing your ideas and notes.",
            action: "Create Project",
            icon: <Plus size={24} />,
            tips: ["Use templates for quick starts", "Organize with folders", "Pin important projects"]
        },
        folder: {
            title: "Empty Folder",
            description: "This folder is empty. Add projects or subfolders to organize your work.",
            action: "Add Content",
            icon: <FileText size={24} />,
            tips: ["Drag projects here", "Create subfolders for organization"]
        }
    }

    const { title, description, action, icon, tips } = content[type]

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            className={cn(
                "flex flex-col items-center justify-center text-center p-12 max-w-lg mx-auto",
                className
            )}
        >
            {/* Illustration */}
            <div className="relative w-64 h-48 mb-8">
                <div className="absolute inset-0 bg-gradient-to-br from-accent/20 to-purple-500/20 rounded-3xl blur-2xl" />
                <div className="relative h-full rounded-2xl border border-border/50 bg-background/50 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                    {/* Animated elements */}
                    <motion.div
                        animate={{
                            rotate: [0, 360],
                            scale: [1, 1.1, 1]
                        }}
                        transition={{
                            duration: 20,
                            repeat: Infinity,
                            ease: "linear"
                        }}
                        className="absolute w-32 h-32 rounded-full border border-accent/20"
                    />
                    <motion.div
                        animate={{
                            rotate: [360, 0],
                            scale: [1, 0.9, 1]
                        }}
                        transition={{
                            duration: 15,
                            repeat: Infinity,
                            ease: "linear"
                        }}
                        className="absolute w-20 h-20 rounded-full border border-purple-500/20"
                    />

                    {/* Center icon */}
                    <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="relative z-10 w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center text-accent"
                    >
                        {type === "canvas" ? <Zap size={32} /> : <Sparkles size={32} />}
                    </motion.div>
                </div>
            </div>

            {/* Title */}
            <h2 className="text-2xl font-bold tracking-tight mb-2">{title}</h2>

            {/* Description */}
            <p className="text-muted-foreground mb-6 max-w-sm">{description}</p>

            {/* Action Button */}
            {onAction && (
                <Button
                    onClick={onAction}
                    className="rounded-2xl px-8 py-6 bg-accent text-background hover:bg-accent/90 shadow-lg shadow-accent/20 mb-8"
                >
                    {icon}
                    <span className="ml-2 font-semibold">{action}</span>
                </Button>
            )}

            {/* Tips */}
            <div className="flex flex-wrap justify-center gap-3">
                {tips.map((tip, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                        className="px-3 py-1.5 rounded-full bg-muted/50 border border-border/50 text-xs text-muted-foreground"
                    >
                        {tip}
                    </motion.div>
                ))}
            </div>
        </motion.div>
    )
}
