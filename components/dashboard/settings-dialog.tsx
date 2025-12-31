"use client"

import { useState, useEffect } from "react"
import {
    User, CreditCard, Settings, Bell, Shield,
    LogOut, Mail, Check, Laptop, Moon, Sun, Monitor,
    Command, Palette, Zap, Globe, Keyboard, Cloud,
    Cpu, MousePointer2, Sparkles, ChevronRight, Search,
    Lock, Eye, HelpCircle, HardDrive, PenTool
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

interface SettingsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
    const { setTheme, theme } = useTheme()
    const [activeCategory, setActiveCategory] = useState("account")
    const [searchQuery, setSearchQuery] = useState("")

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-6xl sm:max-w-6xl w-[95vw] h-[85vh] p-0 gap-0 bg-background/95 backdrop-blur-3xl border-border/40 overflow-hidden flex rounded-[3rem] shadow-[0_0_100px_-20px_rgba(0,0,0,0.5)] transition-all duration-500 selection:bg-accent/30">

                {/* SIDEBAR NAVIGATION */}
                <div className="w-80 bg-muted/20 border-r border-border/40 flex flex-col shrink-0 overflow-hidden">
                    <div className="p-8 pb-4">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-2xl bg-accent flex items-center justify-center text-white shadow-lg shadow-accent/20">
                                <Settings size={22} className="animate-pulse-slow" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-black uppercase tracking-tight leading-none">Settings</DialogTitle>
                                <DialogDescription className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mt-1 opacity-60">User Account</DialogDescription>
                            </div>
                        </div>

                        <div className="relative group mb-4">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-accent transition-colors" />
                            <Input
                                placeholder="Search settings..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-10 pl-10 bg-background/40 border-border/40 rounded-xl text-xs font-bold"
                            />
                        </div>
                    </div>

                    <ScrollArea className="flex-1 px-4 pb-8">
                        <div className="space-y-6">
                            <SettingsGroup label="Personal">
                                <SettingsNavItem
                                    id="account" icon={User} label="Profile & Account"
                                    active={activeCategory === "account"} onClick={() => setActiveCategory("account")}
                                />
                                <SettingsNavItem
                                    id="billing" icon={CreditCard} label="Plans & Billing"
                                    active={activeCategory === "billing"} onClick={() => setActiveCategory("billing")}
                                />
                                <SettingsNavItem
                                    id="notifications" icon={Bell} label="Notifications"
                                    active={activeCategory === "notifications"} onClick={() => setActiveCategory("notifications")}
                                />
                            </SettingsGroup>

                            <SettingsGroup label="Workspace">
                                <SettingsNavItem
                                    id="appearance" icon={Palette} label="Appearance"
                                    active={activeCategory === "appearance"} onClick={() => setActiveCategory("appearance")}
                                />
                                <SettingsNavItem
                                    id="canvas" icon={Zap} label="Canvas Engine"
                                    active={activeCategory === "canvas"} onClick={() => setActiveCategory("canvas")}
                                />
                                <SettingsNavItem
                                    id="shortcuts" icon={Keyboard} label="Shortcuts"
                                    active={activeCategory === "shortcuts"} onClick={() => setActiveCategory("shortcuts")}
                                />
                            </SettingsGroup>

                            <SettingsGroup label="System">
                                <SettingsNavItem
                                    id="security" icon={Shield} label="Security"
                                    active={activeCategory === "security"} onClick={() => setActiveCategory("security")}
                                />
                                <SettingsNavItem
                                    id="storage" icon={Cloud} label="Cloud Sync"
                                    active={activeCategory === "storage"} onClick={() => setActiveCategory("storage")}
                                />
                                <SettingsNavItem
                                    id="performance" icon={Cpu} label="Performance"
                                    active={activeCategory === "performance"} onClick={() => setActiveCategory("performance")}
                                />
                            </SettingsGroup>
                        </div>
                    </ScrollArea>
                </div>

                {/* MAIN CONTENT AREA */}
                <div className="flex-1 flex flex-col bg-background/50 relative overflow-hidden">
                    <div className="absolute inset-0 bg-grid-dots opacity-[0.03] pointer-events-none" />

                    <Tabs value={activeCategory} className="flex-1 flex flex-col">
                        <ScrollArea className="flex-1">
                            <div className="max-w-3xl mx-auto p-12 lg:p-16">

                                <TabsContent value="account" className="m-0 space-y-12 animate-in fade-in slide-in-from-right-4 duration-500">
                                    <HeaderSection
                                        title="Account Profile"
                                        description="Manage your digital identity and personal information."
                                    />

                                    <div className="flex items-center gap-8 p-8 border border-border/50 rounded-[2rem] bg-muted/10 relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                            <User size={120} strokeWidth={1} />
                                        </div>
                                        <Avatar className="w-24 h-24 border-4 border-background shadow-2xl">
                                            <AvatarImage src="/placeholder-user.jpg" />
                                            <AvatarFallback className="bg-accent text-white font-black text-2xl">AC</AvatarFallback>
                                        </Avatar>
                                        <div className="space-y-4 relative z-10">
                                            <div>
                                                <h4 className="text-xl font-black uppercase tracking-tight">Alex Carter</h4>
                                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">alex.carter@studio.ai</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button className="h-9 px-4 rounded-xl bg-foreground text-background font-black uppercase text-[10px] tracking-widest hover:bg-accent hover:text-white transition-all shadow-lg">Upload New</Button>
                                                <Button variant="outline" className="h-9 px-4 rounded-xl border-border/60 font-black uppercase text-[10px] tracking-widest">Remove</Button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid gap-6">
                                        <div className="grid grid-cols-2 gap-6">
                                            <SettingsInput label="First Name" defaultValue="Alex" />
                                            <SettingsInput label="Last Name" defaultValue="Carter" />
                                        </div>
                                        <SettingsInput label="Email Address" defaultValue="alex.carter@studio.ai" icon={Mail} />
                                        <SettingsInput label="Studio Name" defaultValue="Hyperion Visuals" placeholder="Creative Lab" />
                                    </div>

                                    <SectionGroup label="Regional Settings">
                                        <div className="space-y-4">
                                            <SettingsToggle
                                                icon={Globe} label="Public Profile"
                                                description="Make your work visible to other creators in the community."
                                                defaultChecked
                                            />
                                            <SettingsToggle
                                                icon={Zap} label="AI Copilot"
                                                description="Enable intelligent suggestions and automated layout optimization."
                                                defaultChecked
                                            />
                                        </div>
                                    </SectionGroup>
                                </TabsContent>

                                <TabsContent value="billing" className="m-0 space-y-12 animate-in fade-in slide-in-from-right-4 duration-500">
                                    <HeaderSection
                                        title="Subscription & Billing"
                                        description="High-performance tools for elite creative workflows."
                                    />

                                    <div className="p-10 rounded-[2.5rem] bg-foreground text-background shadow-2xl relative overflow-hidden group">
                                        <div className="absolute inset-0 bg-grid-graph opacity-10 pointer-events-none" />
                                        <div className="absolute top-[-50%] right-[-10%] w-[400px] h-[400px] bg-accent/20 blur-[100px] rounded-full group-hover:bg-accent/30 transition-all duration-1000" />

                                        <div className="relative z-10">
                                            <Badge className="bg-accent text-white border-none mb-6 px-3 py-1 font-black tracking-widest">PRO PLAN ACTIVATED</Badge>
                                            <h4 className="text-5xl font-black uppercase tracking-tighter leading-none mb-2">Studio Pro</h4>
                                            <p className="text-background/60 font-bold uppercase text-xs tracking-[0.2em] mb-8">Unlimited Infinite Canvases • 100GB Cloud Storage</p>

                                            <div className="flex items-end justify-between">
                                                <div>
                                                    <span className="text-4xl font-black tabular-nums">$12</span>
                                                    <span className="text-sm font-bold opacity-40 ml-2">/ MONTHLY</span>
                                                </div>
                                                <div className="flex gap-3">
                                                    <Button className="bg-background text-foreground hover:bg-accent hover:text-white font-black uppercase text-[10px] tracking-widest rounded-xl h-12 px-6">Manage Billing</Button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <SectionGroup label="Payment Method">
                                        <div className="p-6 border border-border/50 rounded-3xl bg-muted/5 flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-xl bg-background border border-border flex items-center justify-center">
                                                    <CreditCard size={20} className="text-muted-foreground" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black uppercase tracking-tight">Mastercard •••• 4242</p>
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Expires 12/26</p>
                                                </div>
                                            </div>
                                            <Button variant="ghost" className="text-xs font-bold uppercase text-accent hover:bg-accent/10">Replace</Button>
                                        </div>
                                    </SectionGroup>
                                </TabsContent>

                                <TabsContent value="appearance" className="m-0 space-y-12 animate-in fade-in slide-in-from-right-4 duration-500">
                                    <HeaderSection
                                        title="Appearance"
                                        description="Tailor the interface to match your creative environment."
                                    />

                                    <div className="grid grid-cols-3 gap-6">
                                        <ThemeOption
                                            active={theme === 'light'}
                                            onClick={() => setTheme('light')}
                                            icon={Sun} label="Light Industrial"
                                            type="light"
                                        />
                                        <ThemeOption
                                            active={theme === 'dark'}
                                            onClick={() => setTheme('dark')}
                                            icon={Moon} label="Midnight Studio"
                                            type="dark"
                                        />
                                        <ThemeOption
                                            active={theme === 'system'}
                                            onClick={() => setTheme('system')}
                                            icon={Monitor} label="Adaptive Matrix"
                                            type="system"
                                        />
                                    </div>

                                    <SectionGroup label="Canvas Customization">
                                        <div className="space-y-8">
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Grid Opacity</label>
                                                    <span className="text-xs font-bold font-mono">40%</span>
                                                </div>
                                                <Slider defaultValue={[40]} max={100} step={1} className="cursor-pointer" />
                                            </div>
                                            <SettingsToggle
                                                icon={Sparkles} label="Acrylic Effects"
                                                description="Enable high-quality background blur and translucency."
                                                defaultChecked
                                            />
                                            <SettingsToggle
                                                icon={MousePointer2} label="Cursor Smoothing"
                                                description="Interpolate pointer movement for fluid visual feedback."
                                                defaultChecked
                                            />
                                        </div>
                                    </SectionGroup>
                                </TabsContent>

                                <TabsContent value="canvas" className="m-0 space-y-12 animate-in fade-in slide-in-from-right-4 duration-500">
                                    <HeaderSection
                                        title="Canvas Engine"
                                        description="Optimization settings for the infinite rendering core."
                                    />

                                    <div className="p-8 border-2 border-accent/20 rounded-[2rem] bg-accent/5 flex items-center gap-6 relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 p-4 animate-pulse">
                                            <Zap size={40} className="text-accent opacity-20" />
                                        </div>
                                        <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center text-white shrink-0 shadow-xl">
                                            <Cpu size={28} />
                                        </div>
                                        <div className="space-y-1">
                                            <h4 className="text-lg font-black uppercase tracking-tight">Hardware Acceleration</h4>
                                            <p className="text-xs text-muted-foreground font-medium">Bypassing browser event queue for 1:1 hardware polling rate. (Concepts-Grade Latency)</p>
                                        </div>
                                        <Switch defaultChecked className="ml-auto" />
                                    </div>

                                    <SectionGroup label="Input Optimization">
                                        <div className="space-y-6">
                                            <SettingsToggle
                                                icon={PenTool} label="Predictive Strokes"
                                                description="Use motion vectors to anticipate pen movement and eliminate display lag."
                                                defaultChecked
                                            />
                                            <SettingsToggle
                                                icon={HardDrive} label="Binary Caching"
                                                description="Pre-load assets into GPU memory for instant zooming and panning."
                                                defaultChecked
                                            />
                                        </div>
                                    </SectionGroup>
                                </TabsContent>
                            </div>
                        </ScrollArea>
                    </Tabs>
                </div>
            </DialogContent>
        </Dialog>
    )
}

function SettingsGroup({ label, children }: { label: string, children: React.ReactNode }) {
    return (
        <div className="space-y-1">
            <h3 className="px-4 text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground/40 mb-3">{label}</h3>
            <div className="space-y-0.5">
                {children}
            </div>
        </div>
    )
}

function SettingsNavItem({ id, icon: Icon, label, active, onClick }: any) {
    return (
        <button
            onClick={onClick}
            className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-300 group relative",
                active
                    ? "bg-background text-foreground shadow-lg shadow-black/5"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
        >
            <div className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300",
                active ? "bg-accent text-white shadow-lg shadow-accent/20" : "bg-muted group-hover:bg-muted-foreground/10"
            )}>
                <Icon size={16} strokeWidth={active ? 2.5 : 2} />
            </div>
            <span className={cn(
                "text-[11px] font-bold uppercase tracking-tight transition-all",
                active ? "translate-x-1" : "group-hover:translate-x-0.5"
            )}>{label}</span>
            {active && (
                <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-accent animate-in zoom-in duration-500" />
            )}
        </button>
    )
}

function HeaderSection({ title, description }: { title: string, description: string }) {
    return (
        <div className="space-y-2">
            <h3 className="text-4xl font-black uppercase tracking-tighter leading-none">{title}</h3>
            <p className="text-sm font-medium text-muted-foreground max-w-lg">{description}</p>
            <Separator className="bg-border/40 mt-8" />
        </div>
    )
}

function SectionGroup({ label, children }: { label: string, children: React.ReactNode }) {
    return (
        <div className="space-y-6">
            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/60 pl-1">{label}</h4>
            {children}
        </div>
    )
}

function SettingsInput({ label, icon: Icon, ...props }: any) {
    return (
        <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">{label}</label>
            <div className="relative group">
                {Icon && (
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-accent transition-colors">
                        <Icon size={16} />
                    </div>
                )}
                <Input
                    {...props}
                    className={cn(
                        "h-12 bg-muted/20 border-border/50 rounded-2xl font-bold text-xs focus-visible:ring-accent/20 focus-visible:border-accent transition-all",
                        Icon && "pl-12"
                    )}
                />
            </div>
        </div>
    )
}

function SettingsToggle({ icon: Icon, label, description, defaultChecked }: any) {
    return (
        <div className="flex items-center justify-between p-5 border border-border/40 rounded-3xl bg-muted/5 hover:bg-muted/10 transition-all group">
            <div className="flex items-center gap-5">
                <div className="w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center text-muted-foreground group-hover:text-accent transition-colors">
                    <Icon size={20} />
                </div>
                <div>
                    <p className="text-xs font-black uppercase tracking-tight">{label}</p>
                    <p className="text-[10px] font-medium text-muted-foreground">{description}</p>
                </div>
            </div>
            <Switch defaultChecked={defaultChecked} />
        </div>
    )
}

function ThemeOption({ active, onClick, icon: Icon, label, type }: any) {
    return (
        <button
            onClick={onClick}
            className={cn(
                "group flex flex-col items-center gap-4 p-6 rounded-[2.5rem] border-2 transition-all duration-300 relative overflow-hidden",
                active
                    ? "bg-accent/5 border-accent shadow-xl shadow-accent/5"
                    : "bg-muted/10 border-border/40 hover:border-accent/40 hover:bg-muted/20"
            )}
        >
            <div className={cn(
                "w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-all duration-500",
                active ? "bg-accent text-white scale-110 rotate-3 shadow-2xl shadow-accent/40" : "bg-background border border-border/50 text-muted-foreground group-hover:scale-105"
            )}>
                <Icon size={32} strokeWidth={1.5} />
            </div>
            <span className={cn(
                "text-[10px] font-black uppercase tracking-widest transition-colors",
                active ? "text-accent" : "text-muted-foreground group-hover:text-foreground"
            )}>{label}</span>
            {active && (
                <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-accent flex items-center justify-center text-white animate-in zoom-in-50 duration-500">
                    <Check size={14} strokeWidth={4} />
                </div>
            )}
        </button>
    )
}