"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Settings, ChevronLeft, ChevronRight, Search, Zap, CheckCircle, Upload, Sparkles } from "lucide-react"

type WorkflowStep = "analyze" | "generate" | "review" | "create"

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  onConfigClick: () => void
  currentStep: WorkflowStep
}

export function Sidebar({ collapsed, onToggle, onConfigClick, currentStep }: SidebarProps) {
  const steps = [
    { id: "analyze", label: "Analyze", icon: Search, description: "Ticket Analysis" },
    { id: "generate", label: "Generate", icon: Zap, description: "AI Generation" },
    { id: "review", label: "Review", icon: CheckCircle, description: "Review & Edit" },
    { id: "create", label: "Create", icon: Upload, description: "Create Tickets" },
  ]

  return (
    <div
      className={`fixed left-0 top-0 h-full bg-black/20 backdrop-blur-xl border-r border-white/10 transition-all duration-300 z-20 ${collapsed ? "w-16" : "w-64"}`}
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between">
            {!collapsed && (
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                    <div className="w-3 h-2 bg-orange-500 rounded-full"></div>
                  </div>
                  <div className="flex gap-1">
                    <div className="w-3 h-2 bg-blue-500 rounded-full"></div>
                    <div className="w-2 h-2 bg-blue-700 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">
                    <span style={{ color: '#1E3A8A' }}>BDD</span>
                    <span className="text-orange-300">ynamo</span>
                  </h1>
                  <p className="text-xs text-slate-300">Test Automation</p>
                </div>
              </div>
            )}
            <Button variant="ghost" size="icon" onClick={onToggle} className="text-white hover:bg-white/10">
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 p-4">
          <div className="space-y-2">
            {steps.map((step, index) => {
              const Icon = step.icon
              const isActive = currentStep === step.id
              const isCompleted = steps.findIndex((s) => s.id === currentStep) > index

              return (
                <div
                  key={step.id}
                  className={`relative flex items-center gap-3 p-3 rounded-lg transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30"
                      : isCompleted
                        ? "bg-green-500/10 border border-green-500/20"
                        : "hover:bg-white/5"
                  }`}
                >
                  <div
                    className={`flex items-center justify-center w-8 h-8 rounded-full ${
                      isActive
                        ? "bg-gradient-to-r from-blue-500 to-purple-600"
                        : isCompleted
                          ? "bg-green-500"
                          : "bg-slate-700"
                    }`}
                  >
                    <Icon className="h-4 w-4 text-white" />
                  </div>

                  {!collapsed && (
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-white">{step.label}</p>
                          <p className="text-xs text-slate-400">{step.description}</p>
                        </div>
                        {isCompleted && <CheckCircle className="h-4 w-4 text-green-400" />}
                        {isActive && <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Stats */}
        {!collapsed && (
          <div className="p-4 border-t border-white/10">
            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg p-3 border border-purple-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-purple-400" />
                <span className="text-sm font-medium text-white">AI Insights</span>
              </div>
              <div className="space-y-1 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>Coverage</span>
                  <Badge variant="secondary" className="text-xs">
                    94%
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Confidence</span>
                  <Badge variant="secondary" className="text-xs">
                    High
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Settings */}
        <div className="p-4 border-t border-white/10">
          <Button
            variant="ghost"
            onClick={onConfigClick}
            className={`w-full text-white hover:bg-white/10 ${collapsed ? "px-0" : ""}`}
          >
            <Settings className="h-4 w-4" />
            {!collapsed && <span className="ml-2">Settings</span>}
          </Button>
        </div>
      </div>
    </div>
  )
}
