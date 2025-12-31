"use client"

import Link from "next/link"
import { ArrowLeft, Infinity as InfinityIcon } from "lucide-react"

export default function PrivacyPage() {
    return (
        <div className="min-h-screen bg-background text-foreground">
            {/* Navigation */}
            <nav className="fixed top-0 inset-x-0 z-50 px-6 py-4 bg-background/80 backdrop-blur-xl border-b border-border">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                        <div className="w-8 h-8 bg-[#a855f7] text-white rounded-full flex items-center justify-center">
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

            {/* Content */}
            <main className="pt-24 pb-16 px-6">
                <article className="max-w-4xl mx-auto prose prose-neutral dark:prose-invert">
                    <h1 className="text-4xl font-bold tracking-tight mb-8">Privacy Policy</h1>
                    <p className="text-muted-foreground text-sm mb-8">Last updated: January 2025</p>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">1. Information We Collect</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            When you use Infinite Ideas, we collect information you provide directly:
                        </p>
                        <ul className="list-disc list-inside text-muted-foreground space-y-2 mt-4">
                            <li>Account information (email, name) via our authentication provider (Clerk)</li>
                            <li>Canvas and project data you create within the app</li>
                            <li>Usage analytics to improve the product</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">2. How We Use Your Data</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Your data is used solely to provide and improve Infinite Ideas:
                        </p>
                        <ul className="list-disc list-inside text-muted-foreground space-y-2 mt-4">
                            <li>To save and sync your canvases across devices</li>
                            <li>To authenticate your account</li>
                            <li>To process payments (if applicable)</li>
                            <li>To improve product performance and features</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">3. Data Storage & Security</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            We use industry-standard security practices. Your canvas data is stored securely
                            on Supabase servers with encryption at rest and in transit. We do not sell your
                            personal data to third parties.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">4. Your Rights</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            You can request access to, correction of, or deletion of your personal data at
                            any time by contacting us. You may also export your canvas data from within the app.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">5. Contact</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Questions about this policy? Contact us at privacy@infiniteideas.app
                        </p>
                    </section>
                </article>
            </main>

            {/* Footer */}
            <footer className="py-8 px-6 border-t border-border">
                <div className="max-w-4xl mx-auto text-center">
                    <p className="text-xs text-muted-foreground">
                        © 2025 Infinite Ideas. All rights reserved.
                    </p>
                </div>
            </footer>
        </div>
    )
}
