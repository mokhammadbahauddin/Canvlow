"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import { useAuth, useUser, SignInButton } from "@clerk/nextjs"
import { motion } from "framer-motion"
import { Loader2, Users, Eye, Edit3, Infinity as InfinityIcon, AlertCircle } from "lucide-react"
import { getRoomByShareCode, CollaborationRoom } from "@/lib/collaboration"
import Link from "next/link"

interface CollabPageProps {
    params: Promise<{ code: string }>
}

export default function CollabPage({ params }: CollabPageProps) {
    const { code } = use(params)
    const router = useRouter()
    const { isLoaded, isSignedIn, userId } = useAuth()
    const { user } = useUser()

    const [room, setRoom] = useState<CollaborationRoom | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [joining, setJoining] = useState(false)

    // Fetch room details
    useEffect(() => {
        async function fetchRoom() {
            setLoading(true)
            setError(null)

            const result = await getRoomByShareCode(code)

            if (result.error || !result.room) {
                setError("This collaboration link is invalid or has expired.")
            } else if (!result.room.is_active) {
                setError("This collaboration session has ended.")
            } else {
                setRoom(result.room)
            }

            setLoading(false)
        }

        fetchRoom()
    }, [code])

    // Handle join
    const handleJoin = () => {
        setJoining(true)
        // Navigate to canvas with collab code
        router.push(`/canvas?collab=${code}`)
    }

    // Loading state
    if (!isLoaded || loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center gap-4"
                >
                    <Loader2 size={40} className="animate-spin text-[#a855f7]" />
                    <p className="text-muted-foreground">Loading collaboration session...</p>
                </motion.div>
            </div>
        )
    }

    // Error state
    if (error) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="max-w-md w-full text-center"
                >
                    <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-500/20 flex items-center justify-center">
                        <AlertCircle size={32} className="text-red-500" />
                    </div>
                    <h1 className="text-2xl font-bold mb-4">Link Not Found</h1>
                    <p className="text-muted-foreground mb-8">{error}</p>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#a855f7] text-white font-bold hover:bg-[#9333ea] transition-all"
                    >
                        <InfinityIcon size={18} />
                        Go to Infinite Ideas
                    </Link>
                </motion.div>
            </div>
        )
    }

    // Room found - show join screen
    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
            {/* Ambient Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-purple-600/10 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-[#a855f7]/5 rounded-full blur-[120px]" />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-10 max-w-md w-full"
            >
                <div className="bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="p-8 text-center border-b border-border">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#a855f7] to-pink-500 flex items-center justify-center">
                            <Users size={32} className="text-white" />
                        </div>
                        <h1 className="text-2xl font-bold mb-2">Join Collaboration</h1>
                        <p className="text-muted-foreground">
                            You've been invited to collaborate on a canvas
                        </p>
                    </div>

                    {/* Room Info */}
                    <div className="p-6 space-y-4">
                        {/* Access Level */}
                        <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                            <span className="text-sm font-medium">Access Level</span>
                            <div className="flex items-center gap-2">
                                {room?.access_level === 'edit' ? (
                                    <>
                                        <Edit3 size={16} className="text-green-500" />
                                        <span className="text-sm font-bold text-green-500">Can Edit</span>
                                    </>
                                ) : (
                                    <>
                                        <Eye size={16} className="text-blue-500" />
                                        <span className="text-sm font-bold text-blue-500">View Only</span>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Join Button */}
                        {isSignedIn ? (
                            <button
                                onClick={handleJoin}
                                disabled={joining}
                                className="w-full py-4 rounded-xl bg-[#a855f7] hover:bg-[#9333ea] text-white font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {joining ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Joining...
                                    </>
                                ) : (
                                    <>
                                        <Users size={18} />
                                        Join Canvas
                                    </>
                                )}
                            </button>
                        ) : (
                            <div className="space-y-3">
                                <SignInButton mode="modal">
                                    <button className="w-full py-4 rounded-xl bg-[#a855f7] hover:bg-[#9333ea] text-white font-bold transition-all">
                                        Sign In to Join
                                    </button>
                                </SignInButton>
                                <p className="text-xs text-center text-muted-foreground">
                                    You need an account to collaborate
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-border bg-muted/30 flex items-center justify-center gap-2">
                        <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                            <div className="w-5 h-5 rounded bg-[#a855f7] flex items-center justify-center">
                                <InfinityIcon size={12} className="text-white" />
                            </div>
                            <span className="text-xs font-medium">Powered by Infinite Ideas</span>
                        </Link>
                    </div>
                </div>
            </motion.div>
        </div>
    )
}
