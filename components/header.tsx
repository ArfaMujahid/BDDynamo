"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Settings, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import Image from "next/image"

interface HeaderProps {
  onConfigureClick: () => void
}

export function Header({ onConfigureClick }: HeaderProps) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleThemeToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    console.log("Theme toggle clicked, current theme:", theme)
    setTheme(theme === "dark" ? "light" : "dark")
  }

  const handleConfigureClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    console.log("Configure button clicked")
    onConfigureClick()
  }

  return (
    <header className="text-center mb-8">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-8 relative overflow-hidden transition-colors duration-200">
        {/* BDDynamo Brand Colors Background Pattern */}
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-50/80 via-orange-50/80 to-blue-50/80 dark:from-yellow-900/20 dark:via-orange-900/20 dark:to-blue-900/20 pointer-events-none" />

        {/* Action Buttons */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          {mounted && (
            <Button
              onClick={handleThemeToggle}
              variant="outline"
              size="icon"
              className="w-10 h-10 p-0 bg-white/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center"
              aria-label="Toggle theme"
              type="button"
            >
              <div className="w-full h-full flex items-center justify-center">
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-yellow-500" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                )}
              </div>
            </Button>
          )}
          <Button
            onClick={handleConfigureClick}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-md transition-all duration-200"
            type="button"
          >
            <Settings className="h-4 w-4 mr-2" />
            Configure Tools
          </Button>
        </div>

        <div className="relative z-10">
          {/* BDDynamo Logo and Brand */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="relative">
              <img
                src="/logo.svg"
                alt="BDDynamo Logo"
                width={64}
                height={64}
                className="drop-shadow-lg"
              />
            </div>
            <h1 className="text-5xl font-bold">
              <span className="text-blue-800 dark:text-blue-400">BDD</span>
              <span className="bg-gradient-to-r from-orange-500 to-yellow-500 bg-clip-text text-transparent">ynamo</span>
            </h1>
          </div>

          <p className="text-xl text-slate-700 dark:text-slate-300 font-medium mb-2 transition-colors">
            Intelligent BDD Test Automation Platform
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 transition-colors mb-3">
            Transform JIRA tickets into comprehensive test cases with AI-powered analysis
          </p>
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 border border-blue-200 dark:border-blue-700">
            <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
              Powered by 3E AI Platform
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
