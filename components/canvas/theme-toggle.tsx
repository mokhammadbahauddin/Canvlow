"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  // Prevent hydration mismatch
  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div className="w-10 h-10 rounded-full glass-panel opacity-0" />
  }

  const isDark = theme === "dark"

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      data-ui="true"
      className={cn(
        "group relative w-10 h-10 rounded-full glass-panel flex items-center justify-center transition-all duration-300 active:scale-90 cursor-pointer",
        "hover:border-indigo-500/50 hover:shadow-[0_0_15px_rgba(129,140,248,0.2)]"
      )}
      aria-label="Toggle theme"
    >
      <div className="relative w-5 h-5">
        <Sun 
          className={cn(
            "absolute inset-0 transition-all duration-500 rotate-0 scale-100 dark:-rotate-90 dark:scale-0 text-amber-500",
          )} 
        />
        <Moon 
          className={cn(
            "absolute inset-0 transition-all duration-500 rotate-90 scale-0 dark:rotate-0 dark:scale-100 text-indigo-400",
          )} 
        />
      </div>
    </button>
  )
}
