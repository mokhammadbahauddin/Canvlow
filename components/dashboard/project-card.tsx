"use client"

import { useState, memo } from "react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {
    Star, MoreHorizontal, RefreshCcw, Trash2, Edit2, Home, Folder,
    CheckCircle2, ArrowUpRight
} from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { MiniPreview } from "./mini-preview"

export const ProjectCard = memo(function ProjectCard({
    project,
    folders,
    isSelected,
    isInTrash,
    onOpen,
    onPin,
    onDelete,
    onRestore,
    onPurge,
    onRename,
    onSelect,
    onDragStart,
    moveProjectToFolder
}: any) {
    const [isEditing, setIsEditing] = useState(false)
    const [val, setVal] = useState(project.title)
    const [isRemoving, setIsRemoving] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const CHAR_LIMIT = 48

    const handleDelete = (e: React.MouseEvent | React.PointerEvent) => {
        e.stopPropagation()
        setIsRemoving(true)
        setTimeout(() => {
            if (isInTrash) onPurge()
            else onDelete()
            setIsRemoving(false)
        }, 300)
    }

    const handleInteraction = (e: React.MouseEvent) => {
        if (isInTrash) {
            toast.error("Project Locked", { description: "You must restore this project before you can open it." });
            return;
        }
        onOpen();
    }

    return (
        <div
            role="button"
            tabIndex={0}
            data-nav-item="true"
            draggable={!isInTrash}
            onDragStart={(e) => {
                setIsDragging(true);
                onDragStart(e);
                e.dataTransfer.setData("text/plain", project.id);
            }}
            onDragEnd={() => setIsDragging(false)}
            onClick={handleInteraction}
            className={cn(
                "group relative flex flex-col cursor-pointer rounded-2xl overflow-hidden bg-background border-[3px] border-border transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-2 hover:shadow-[0_40px_80px_-15px_rgba(0,0,0,0.3)] hover:border-accent/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent focus-visible:ring-offset-4",
                isSelected ? "border-accent ring-2 ring-accent/20" : "",
                isDragging && "opacity-40 scale-95",
                isRemoving && "opacity-0 scale-95 duration-200"
            )}
            data-testid="project-card"
        >
            <div className="aspect-[16/10] bg-muted/20 border-b border-border relative overflow-hidden flex items-center justify-center p-6 group-hover:bg-muted/40 transition-colors duration-500">
                <div className="absolute inset-0 bg-grid-dots opacity-[0.03] group-hover:opacity-[0.07] transition-opacity" />
                <div className="absolute top-4 left-4 z-30 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                    <button
                        onClick={(e) => { e.stopPropagation(); onSelect(e); }}
                        onPointerDown={(e) => { e.stopPropagation(); onSelect(e); }}
                        className={cn(
                            "w-9 h-9 rounded-xl border backdrop-blur-md flex items-center justify-center transition-all shadow-sm hover:scale-110 active:scale-90 outline-none focus-visible:ring-2 focus-visible:ring-accent",
                            isSelected ? "bg-accent text-white border-accent shadow-accent/20" : "bg-background/80 border-border/60 hover:border-accent/40"
                        )}
                    >
                        {isSelected ? <CheckCircle2 size={18} strokeWidth={3} /> : <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />}
                    </button>
                </div>
                <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-110">
                    <MiniPreview paths={project.paths} />
                </div>
                <div className="absolute top-4 right-4 z-30 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                    {!isInTrash && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onPin(); }}
                            onPointerDown={(e) => e.stopPropagation()}
                            className={cn(
                                "w-9 h-9 rounded-xl border backdrop-blur-md flex items-center justify-center transition-all shadow-sm hover:scale-110 active:scale-90 outline-none focus-visible:ring-2 focus-visible:ring-amber-500",
                                project.pinned
                                    ? "bg-amber-500 text-white border-amber-500/20 shadow-amber-500/20"
                                    : "bg-background/80 border-border/60 text-muted-foreground hover:text-amber-500 hover:border-amber-500/40"
                            )}
                            title={project.pinned ? "Unpin from Favorites" : "Pin to Favorites"}
                        >
                            <Star size={16} fill={project.pinned ? "currentColor" : "none"} className={cn("transition-transform", project.pinned && "scale-110")} />
                        </button>
                    )}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                onClick={e => { e.stopPropagation(); }}
                                onPointerDown={e => e.stopPropagation()}
                                className="w-9 h-9 rounded-xl bg-background/80 backdrop-blur-md border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-background transition-all shadow-sm active:scale-90"
                            >
                                <MoreHorizontal size={18} />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-2xl p-2 min-w-[180px] shadow-2xl border-border/40 backdrop-blur-xl bg-background/95">
                            {isInTrash ? (
                                <>
                                    <DropdownMenuItem className="rounded-xl px-3 py-2.5 focus:bg-green-500 focus:text-white transition-colors cursor-pointer gap-2" onClick={(e) => { e.stopPropagation(); onRestore(); }}>
                                        <RefreshCcw size={14} strokeWidth={3} />
                                        <span className="font-bold text-xs uppercase tracking-widest">Restore Project</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator className="bg-border/40" />
                                    <DropdownMenuItem className="text-red-500 rounded-xl px-3 py-2.5 focus:bg-red-500 focus:text-white transition-colors cursor-pointer gap-2" onClick={(e) => { e.stopPropagation(); if (confirm("Permanently destroy this project?")) onPurge(); }}>
                                        <Trash2 size={14} />
                                        <span className="font-bold text-xs uppercase tracking-widest">Destroy Permanently</span>
                                    </DropdownMenuItem>
                                </>
                            ) : (
                                <>
                                    <DropdownMenuItem className="rounded-xl px-3 py-2.5 focus:bg-accent focus:text-white transition-colors cursor-pointer gap-2" onClick={(e) => { e.stopPropagation(); onPin(); }}>
                                        <Star size={14} className={project.pinned ? "fill-current" : ""} />
                                        <span className="font-bold text-xs uppercase tracking-widest">{project.pinned ? "Unpin Project" : "Pin to Favorites"}</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="rounded-xl px-3 py-2.5 focus:bg-accent focus:text-white transition-colors cursor-pointer gap-2" onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}>
                                        <Edit2 size={14} />
                                        <span className="font-bold text-xs uppercase tracking-widest">Rename Workspace</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator className="bg-border/40" />
                                    <DropdownMenuLabel className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 px-3 py-2">Transfer to</DropdownMenuLabel>
                                    <DropdownMenuItem className="rounded-xl px-3 py-2 focus:bg-accent focus:text-white transition-colors cursor-pointer gap-2" onClick={(e) => { e.stopPropagation(); moveProjectToFolder(project.id, null); toast.success("Moved to Root"); }}>
                                        <Home size={14} />
                                        <span className="font-bold text-xs uppercase tracking-widest leading-none">Root Library</span>
                                    </DropdownMenuItem>
                                    {folders.filter((f: any) => !f.deleted && f.id !== project.folderId).map((f: any) => (
                                        <DropdownMenuItem className="rounded-xl px-3 py-2 focus:bg-accent focus:text-white transition-colors cursor-pointer gap-2" key={f.id} onClick={(e) => { e.stopPropagation(); moveProjectToFolder(project.id, f.id); toast.success(`Moved to ${f.name}`); }}>
                                            <Folder size={14} />
                                            <span className="font-bold text-xs uppercase tracking-widest leading-none truncate">{f.name}</span>
                                        </DropdownMenuItem>
                                    ))}
                                    <DropdownMenuSeparator className="bg-border/40" />
                                    <DropdownMenuItem className="text-red-500 rounded-xl px-3 py-2.5 focus:bg-red-500 focus:text-white transition-colors cursor-pointer gap-2" onClick={handleDelete}>
                                        <Trash2 size={14} />
                                        <span className="font-bold text-xs uppercase tracking-widest">Delete Workspace</span>
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
            <div className="p-6 flex flex-col justify-between flex-1 bg-gradient-to-b from-transparent to-muted/5">
                <div className="flex flex-col gap-2">
                    {isEditing ? (
                        <Input
                            autoFocus
                            maxLength={CHAR_LIMIT}
                            value={val}
                            onClick={e => e.stopPropagation()}
                            onChange={e => setVal(e.target.value)}
                            onBlur={() => { setIsEditing(false); onRename(val) }}
                            onKeyDown={e => e.key === "Enter" && setIsEditing(false)}
                            className="h-10 bg-muted/20 border-accent/50 rounded-xl font-bold text-sm px-3 focus-visible:ring-accent/20 transition-all"
                        />
                    ) : <h3 className="font-black text-sm uppercase tracking-tight text-foreground/90 group-hover:text-accent transition-colors duration-300 truncate">{project.title}</h3>}
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 mt-1">
                        <span>Edited {new Date(project.lastModified).toLocaleDateString()}</span>
                        <span>{project.paths?.length || 0} nodes</span>
                    </div>
                </div>
            </div>
        </div>
    )
})
