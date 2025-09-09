"use client"

import { Badge } from "@/components/ui/badge"
import { Search, FileText, Zap, Bug, CheckCircle, Upload, Trophy } from "lucide-react"

type WorkflowStep = "analyze" | "details" | "generate" | "review-test" | "review-bug" | "create" | "results"

interface WorkflowProgressProps {
  currentStep: WorkflowStep
  onStepClick?: (step: WorkflowStep) => void
}

export function WorkflowProgress({ currentStep, onStepClick }: WorkflowProgressProps) {
  const steps = [
    { id: "analyze" as WorkflowStep, label: "Analyze", icon: Search, color: "blue" },
    { id: "details" as WorkflowStep, label: "Review", icon: FileText, color: "green" },
    { id: "generate" as WorkflowStep, label: "Generate", icon: Zap, color: "yellow" },
    { id: "review-test" as WorkflowStep, label: "Tests", icon: CheckCircle, color: "orange" },
    { id: "review-bug" as WorkflowStep, label: "Bugs", icon: Bug, color: "red" },
    { id: "create" as WorkflowStep, label: "Create", icon: Upload, color: "blue" },
    { id: "results" as WorkflowStep, label: "Results", icon: Trophy, color: "green" },
  ]

  // Filter steps based on current workflow
  const visibleSteps = steps.filter((step) => {
    if (step.id === "review-test") {
      return currentStep === "review-test" || currentStep === "create" || currentStep === "results"
    }
    if (step.id === "review-bug") {
      return (
        currentStep === "review-bug" ||
        (currentStep === "create" && step.id !== "review-test") ||
        (currentStep === "results" && step.id !== "review-test")
      )
    }
    return true
  })

  const currentIndex = visibleSteps.findIndex((step) => step.id === currentStep)

  const handleStepClick = (stepId: WorkflowStep, index: number) => {
    if (onStepClick && index <= currentIndex) {
      onStepClick(stepId)
    }
  }

  const getStepColor = (step: any, isActive: boolean, isCompleted: boolean) => {
    if (isActive) {
      switch (step.color) {
        case "yellow":
          return "bg-gradient-to-r from-yellow-400 to-orange-500"
        case "orange":
          return "bg-gradient-to-r from-orange-500 to-red-500"
        case "green":
          return "bg-gradient-to-r from-green-500 to-green-600"
        case "red":
          return "bg-gradient-to-r from-red-500 to-red-600"
        default:
          return "bg-gradient-to-r from-blue-500 to-blue-600"
      }
    }
    return isCompleted ? "bg-green-500" : "bg-slate-300 dark:bg-slate-600"
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6 mb-8">
      <div className="relative">
        {/* Progress line */}
        <div className="absolute top-6 left-6 right-6 h-0.5 bg-slate-200 dark:bg-slate-600">
          <div
            className="h-full bg-green-400 transition-all duration-500"
            style={{ width: `${(currentIndex / Math.max(visibleSteps.length - 1, 1)) * 100}%` }}
          />
        </div>

        {/* Steps */}
        <div className="relative flex justify-between">
          {visibleSteps.map((step, index) => {
            const Icon = step.icon
            const isActive = index === currentIndex
            const isCompleted = index < currentIndex
            const isClickable = index <= currentIndex && onStepClick

            return (
              <div key={step.id} className="flex flex-col items-center">
                <div
                  className={`
                    relative z-10 flex items-center justify-center w-12 h-12 rounded-full 
                    text-white shadow-lg transition-all duration-300
                    ${getStepColor(step, isActive, isCompleted)}
                    ${isClickable ? "cursor-pointer hover:scale-110 hover:shadow-xl" : ""}
                  `}
                  onClick={() => isClickable && handleStepClick(step.id, index)}
                  role={isClickable ? "button" : undefined}
                  tabIndex={isClickable ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (isClickable && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault()
                      handleStepClick(step.id, index)
                    }
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="mt-3 text-center">
                  <p
                    className={`text-sm font-medium ${
                      isActive
                        ? "text-slate-900 dark:text-slate-100"
                        : isCompleted
                          ? "text-green-600 dark:text-green-400"
                          : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {step.label}
                  </p>

                  {isActive && (
                    <Badge className="text-xs mt-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700">
                      Current
                    </Badge>
                  )}

                  {isCompleted && isClickable && (
                    <Badge className="text-xs mt-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700">
                      Completed
                    </Badge>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
