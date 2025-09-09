"use client"

import { Badge } from "@/components/ui/badge"
import { Search, Zap, CheckCircle, Upload } from "lucide-react"

type WorkflowStep = "analyze" | "generate" | "review" | "create"

interface WorkflowStepsProps {
  currentStep: WorkflowStep
}

export function WorkflowSteps({ currentStep }: WorkflowStepsProps) {
  const steps = [
    { id: "analyze", label: "Analyze Ticket", icon: Search },
    { id: "generate", label: "Generate Tests", icon: Zap },
    { id: "review", label: "Review & Edit", icon: CheckCircle },
    { id: "create", label: "Create Tickets", icon: Upload },
  ]

  const currentIndex = steps.findIndex((step) => step.id === currentStep)

  return (
    <div className="bg-black/20 backdrop-blur-sm border-b border-white/10 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon
            const isActive = index === currentIndex
            const isCompleted = index < currentIndex
            const isUpcoming = index > currentIndex

            return (
              <div key={step.id} className="flex items-center">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex items-center justify-center w-10 h-10 rounded-full transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg shadow-blue-500/25"
                        : isCompleted
                          ? "bg-green-500"
                          : "bg-slate-700"
                    }`}
                  >
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        isActive ? "text-white" : isCompleted ? "text-green-400" : "text-slate-400"
                      }`}
                    >
                      {step.label}
                    </p>
                    {isActive && (
                      <Badge variant="secondary" className="text-xs mt-1">
                        In Progress
                      </Badge>
                    )}
                    {isCompleted && (
                      <Badge className="text-xs mt-1 bg-green-500/20 text-green-400 border-green-500/30">
                        Completed
                      </Badge>
                    )}
                  </div>
                </div>

                {index < steps.length - 1 && (
                  <div className={`w-16 h-0.5 mx-4 ${isCompleted ? "bg-green-500" : "bg-slate-700"}`} />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
