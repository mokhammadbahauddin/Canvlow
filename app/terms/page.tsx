"use client"

import Link from "next/link"
import { ArrowLeft, Infinity as InfinityIcon } from "lucide-react"

export default function TermsPage() {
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
                    <h1 className="text-4xl font-bold tracking-tight mb-8">Terms of Service</h1>
                    <p className="text-muted-foreground text-sm mb-8">Last updated: January 2025</p>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            By accessing or using Infinite Ideas, you agree to be bound by these Terms of Service.
                            If you do not agree to these terms, please do not use our service.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">2. Description of Service</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Infinite Ideas is a visual workspace application that allows you to create, edit, and
                            organize drawings and notes on an infinite canvas. We provide both free and premium
                            subscription tiers.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">3. User Accounts</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            You are responsible for maintaining the confidentiality of your account credentials
                            and for all activities that occur under your account. You must notify us immediately
                            of any unauthorized use.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">4. Your Content</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            You retain ownership of all content you create using Infinite Ideas. By using our
                            service, you grant us a limited license to store and display your content solely
                            for the purpose of providing the service to you.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">5. Acceptable Use</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            You agree not to use Infinite Ideas for any unlawful purpose or in any way that
                            could damage, disable, or impair our service. Prohibited activities include
                            harassment, distribution of malware, or violation of intellectual property rights.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">6. Subscriptions & Payments</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Pro subscriptions are billed monthly or annually. You may cancel at any time, and
                            your subscription will remain active until the end of the current billing period.
                            Refunds are handled on a case-by-case basis.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">7. Limitation of Liability</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Infinite Ideas is provided "as is" without warranties of any kind. We are not liable
                            for any indirect, incidental, or consequential damages arising from your use of the service.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-semibold mb-4">8. Contact</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Questions about these terms? Contact us at legal@infiniteideas.app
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
