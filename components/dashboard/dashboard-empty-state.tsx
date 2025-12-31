"use client"

import { Plus, FolderPlus, Sparkles, LayoutTemplate } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  type: "projects" | "folders" | "trash" | "search"
  onCreateProject?: () => void
  onCreateFolder?: () => void
  onClearSearch?: () => void
}

export function DashboardEmptyState({ type, onCreateProject, onCreateFolder, onClearSearch }: EmptyStateProps) {
  const config = {
    projects: {
      icon: Sparkles,
      title: "No Masterpieces Yet",
      desc: "Your canvas is waiting for your next big idea. Start from scratch or use a blueprint.",
      primaryAction: { label: "Create First Drawing", onClick: onCreateProject, icon: Plus },
      secondaryAction: { label: "Browse Templates", onClick: onCreateProject, icon: LayoutTemplate }
    },
    folders: {
      icon: FolderPlus,
      title: "Collections are Empty",
      desc: "Organize your projects into meaningful groups. Better design starts with better structure.",
      primaryAction: { label: "New Collection", onClick: onCreateFolder, icon: FolderPlus }
    },
    trash: {
      icon: Sparkles,
      title: "Bin is Empty",
      desc: "Deleted items will appear here for a limited time. Stay clean and focused.",
    },
    search: {
      icon: Sparkles,
      title: "No Results Found",
      desc: "We couldn't find anything matching your search. Try a different keyword or filter.",
      primaryAction: { label: "Clear Search", onClick: onClearSearch, icon: Plus }
    }
  }[type]

  const Icon = config.icon

  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-in fade-in zoom-in-95 duration-700">
      <div className="w-20 h-20 rounded-[2.5rem] bg-accent/5 border border-accent/10 flex items-center justify-center mb-8 shadow-inner group">
        <Icon size={32} className="text-accent/40 group-hover:text-accent transition-colors duration-500 group-hover:scale-110 group-hover:rotate-12" />
      </div>

      <h3 className="text-2xl font-black uppercase tracking-tighter text-foreground mb-3">{config.title}</h3>
      <p className="text-sm font-medium text-muted-foreground max-w-sm mb-10 leading-relaxed">{config.desc}</p>

      <div className="flex flex-wrap items-center justify-center gap-4">
        {config.primaryAction && (
          <Button 
            onClick={config.primaryAction.onClick}
            className="h-12 px-8 rounded-2xl bg-foreground text-background hover:bg-foreground/90 font-black uppercase tracking-wider text-xs shadow-xl transition-all active:scale-95"
          >
            <config.primaryAction.icon size={14} className="mr-2" />
            {config.primaryAction.label}
          </Button>
        )}
        
        {config.secondaryAction && (
          <Button 
            variant="outline"
            onClick={config.secondaryAction.onClick}
            className="h-12 px-8 rounded-2xl border-border/50 bg-background/50 hover:bg-accent/10 hover:text-accent hover:border-accent/30 font-black uppercase tracking-wider text-xs transition-all active:scale-95"
          >
            <config.secondaryAction.icon size={14} className="mr-2" />
            {config.secondaryAction.label}
          </Button>
        )}
      </div>
    </div>
  )
}
