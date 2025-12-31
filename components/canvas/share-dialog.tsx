"use client"

import { useState, useCallback, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
    Share2,
    X,
    Copy,
    Check,
    Link2,
    Users,
    Eye,
    Edit3,
    Loader2,
    Globe,
    Sparkles,
    QrCode
} from "lucide-react"
import { useCollaboration } from "@/hooks/use-collaboration"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface ShareDialogProps {
    projectId: string
    isOpen: boolean
    onClose: () => void
}

export function ShareDialog({ projectId, isOpen, onClose }: ShareDialogProps) {
    const {
        room,
        shareUrl,
        createRoom,
        isConnected,
        participants,
        participantCount
    } = useCollaboration({ projectId })

    const [copied, setCopied] = useState(false)
    const [isCreating, setIsCreating] = useState(false)
    const [accessLevel, setAccessLevel] = useState<'view' | 'edit'>('edit')

    // IMPORTANT: Store the generated link locally to prevent it from disappearing
    const [generatedLink, setGeneratedLink] = useState<string | null>(null)

    // Create room and store link locally
    const handleCreateRoom = useCallback(async () => {
        setIsCreating(true)
        try {
            const url = await createRoom(projectId, accessLevel)
            if (url) {
                setGeneratedLink(url)
                toast.success("Share link created!")
            } else {
                toast.error("Failed to create share link. Check your Supabase connection.")
            }
        } catch (error) {
            console.error("Error creating room:", error)
            toast.error("Failed to create share link")
        }
        setIsCreating(false)
    }, [createRoom, projectId, accessLevel])

    // Use the stored link OR the one from the hook
    const activeShareUrl = generatedLink || shareUrl

    // Copy link to clipboard
    const handleCopyLink = useCallback(() => {
        if (activeShareUrl) {
            navigator.clipboard.writeText(activeShareUrl)
            setCopied(true)
            toast.success("Link copied to clipboard!")
            setTimeout(() => setCopied(false), 3000)
        }
    }, [activeShareUrl])

    // Reset state when dialog closes
    useEffect(() => {
        if (!isOpen) {
            setCopied(false)
        }
    }, [isOpen])

    // Sync with hook's shareUrl
    useEffect(() => {
        if (shareUrl && !generatedLink) {
            setGeneratedLink(shareUrl)
        }
    }, [shareUrl, generatedLink])

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-[9998] bg-black/70 backdrop-blur-md"
                    />

                    {/* Dialog */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 30 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 30 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] w-full max-w-lg px-4"
                    >
                        <div className="bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden">
                            {/* Header - Premium Dark */}
                            <div className="relative px-8 py-6 border-b border-zinc-800/50">
                                {/* Gradient accent */}
                                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 via-transparent to-cyan-500/10" />

                                <div className="relative flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-purple-500/25">
                                            <Share2 size={24} className="text-white" />
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-bold text-white">Share & Collaborate</h2>
                                            <p className="text-sm text-zinc-400 flex items-center gap-2">
                                                <Sparkles size={14} className="text-purple-400" />
                                                Real-time collaboration
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="w-10 h-10 rounded-xl bg-zinc-800/50 hover:bg-zinc-700/50 flex items-center justify-center text-zinc-400 hover:text-white transition-all"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-8 space-y-6">
                                {/* Access Level Selection - Only show if no link yet */}
                                {!activeShareUrl && (
                                    <div className="space-y-3">
                                        <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                                            <Users size={14} className="text-purple-400" />
                                            Access Level
                                        </label>
                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                onClick={() => setAccessLevel('edit')}
                                                className={cn(
                                                    "flex items-center justify-center gap-3 py-4 px-4 rounded-2xl border-2 transition-all duration-200",
                                                    accessLevel === 'edit'
                                                        ? "border-purple-500 bg-purple-500/20 text-white shadow-lg shadow-purple-500/20"
                                                        : "border-zinc-700 hover:border-zinc-600 text-zinc-400 hover:text-white"
                                                )}
                                            >
                                                <Edit3 size={20} />
                                                <div className="text-left">
                                                    <span className="font-semibold block">Can Edit</span>
                                                    <span className="text-xs opacity-70">Full access</span>
                                                </div>
                                            </button>
                                            <button
                                                onClick={() => setAccessLevel('view')}
                                                className={cn(
                                                    "flex items-center justify-center gap-3 py-4 px-4 rounded-2xl border-2 transition-all duration-200",
                                                    accessLevel === 'view'
                                                        ? "border-cyan-500 bg-cyan-500/20 text-white shadow-lg shadow-cyan-500/20"
                                                        : "border-zinc-700 hover:border-zinc-600 text-zinc-400 hover:text-white"
                                                )}
                                            >
                                                <Eye size={20} />
                                                <div className="text-left">
                                                    <span className="font-semibold block">View Only</span>
                                                    <span className="text-xs opacity-70">Read access</span>
                                                </div>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Generated Share Link */}
                                {activeShareUrl ? (
                                    <div className="space-y-4">
                                        {/* Success Badge */}
                                        <div className="flex items-center gap-2 text-emerald-400">
                                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                            <span className="text-sm font-medium">Link is active and ready to share</span>
                                        </div>

                                        {/* Link Input */}
                                        <div className="relative group">
                                            <div className="absolute -inset-1 bg-gradient-to-r from-purple-500/30 to-cyan-500/30 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity" />
                                            <div className="relative flex items-center gap-2 bg-zinc-800/80 rounded-2xl p-2">
                                                <div className="flex-1 px-4 py-3 text-sm font-mono text-zinc-300 truncate bg-zinc-900/50 rounded-xl border border-zinc-700/50">
                                                    {activeShareUrl}
                                                </div>
                                                <button
                                                    onClick={handleCopyLink}
                                                    className={cn(
                                                        "shrink-0 w-14 h-14 rounded-xl flex items-center justify-center font-bold transition-all duration-300",
                                                        copied
                                                            ? "bg-emerald-500 text-white"
                                                            : "bg-gradient-to-r from-purple-500 to-cyan-500 text-white hover:shadow-lg hover:shadow-purple-500/25"
                                                    )}
                                                >
                                                    {copied ? <Check size={22} /> : <Copy size={22} />}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                onClick={handleCopyLink}
                                                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition-all"
                                            >
                                                <Copy size={16} />
                                                {copied ? "Copied!" : "Copy Link"}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    if (activeShareUrl) {
                                                        const shareData = {
                                                            title: 'Collaborate on Canvas',
                                                            text: 'Join my canvas collaboration',
                                                            url: activeShareUrl
                                                        }
                                                        if (navigator.share) {
                                                            navigator.share(shareData)
                                                        } else {
                                                            handleCopyLink()
                                                        }
                                                    }
                                                }}
                                                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border border-purple-500/30 hover:border-purple-500/50 text-white font-medium transition-all"
                                            >
                                                <Share2 size={16} />
                                                Share
                                            </button>
                                        </div>

                                        {/* Participants (if connected) */}
                                        {participantCount > 0 && (
                                            <div className="pt-4 border-t border-zinc-800">
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                                                        <Users size={14} />
                                                        Collaborators ({participantCount})
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {/* Current user */}
                                                    <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-purple-500/20 border border-purple-500/30">
                                                        <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                                                        <span className="text-xs font-medium text-purple-300">You</span>
                                                    </div>

                                                    {/* Other participants */}
                                                    {Array.from(participants.entries()).map(([id, cursor]) => (
                                                        <div
                                                            key={id}
                                                            className="flex items-center gap-2 px-3 py-2 rounded-full border"
                                                            style={{
                                                                backgroundColor: `${cursor.userColor}15`,
                                                                borderColor: `${cursor.userColor}40`
                                                            }}
                                                        >
                                                            <div
                                                                className="w-2 h-2 rounded-full animate-pulse"
                                                                style={{ backgroundColor: cursor.userColor }}
                                                            />
                                                            <span className="text-xs font-medium" style={{ color: cursor.userColor }}>
                                                                {cursor.userName}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    /* Generate Button */
                                    <button
                                        onClick={handleCreateRoom}
                                        disabled={isCreating}
                                        className={cn(
                                            "w-full py-5 rounded-2xl font-bold text-lg transition-all duration-300 flex items-center justify-center gap-3",
                                            isCreating
                                                ? "bg-zinc-800 text-zinc-500"
                                                : "bg-gradient-to-r from-purple-500 to-cyan-500 text-white hover:shadow-xl hover:shadow-purple-500/30 hover:scale-[1.02] active:scale-[0.98]"
                                        )}
                                    >
                                        {isCreating ? (
                                            <>
                                                <Loader2 size={22} className="animate-spin" />
                                                Creating link...
                                            </>
                                        ) : (
                                            <>
                                                <Link2 size={22} />
                                                Generate Share Link
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="px-8 py-4 border-t border-zinc-800/50 bg-zinc-900/50">
                                <p className="text-xs text-zinc-500 text-center flex items-center justify-center gap-2">
                                    <Globe size={12} />
                                    Share links expire after 7 days of inactivity
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}
