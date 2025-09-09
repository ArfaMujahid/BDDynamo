"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { TestCaseEditor } from "@/components/test-case-editor"
import { Edit2 } from "lucide-react"
import {
  CheckCircle,
  Square,
  Upload,
  TrendingUp,
  Shield,
  Layers,
  ChevronDown,
  Plus,
  Minus,
  ArrowLeft,
  Info,
  BarChart3,
  Merge,
  Loader2,
  Trash2,
  RefreshCw,
} from "lucide-react"
import { BDDStep, TestCase, TicketData } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

interface TestCaseReviewProps {
  testCases: TestCase[]
  onTestCasesChange: (testCases: TestCase[]) => void
  onCreateTickets: (selectedTestCases: TestCase[]) => void
  onBackToDetails: () => void
  ticketData: TicketData | null
}

export function TestCaseReview({
  testCases,
  onTestCasesChange,
  onCreateTickets,
  onBackToDetails,
  ticketData,
}: TestCaseReviewProps) {
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set())
  const [allCollapsed, setAllCollapsed] = useState(false)
  const [editingTestCase, setEditingTestCase] = useState<TestCase | null>(null)
  const [showEditor, setShowEditor] = useState(false)
  const [isMerging, setIsMerging] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set())
  const [regenerationProgress, setRegenerationProgress] = useState<Record<string, number>>({})
  const [mergingIds, setMergingIds] = useState<Set<string>>(new Set())
  const [mergeProgress, setMergeProgress] = useState<Record<string, number>>({})
  const { toast } = useToast()

  const selectedCount = testCases.filter((tc) => tc.selected).length
  const allSelected = testCases.length > 0 && selectedCount === testCases.length
  const averageConfidence = testCases.reduce((acc, tc) => acc + tc.confidence, 0) / testCases.length

  const toggleSelectAll = () => {
    const newTestCases = testCases.map((tc) => ({ ...tc, selected: !allSelected }))
    onTestCasesChange(newTestCases)
  }

  const toggleTestCaseSelection = (id: string) => {
    // Don't allow toggling disabled test cases
    const testCase = testCases.find(tc => tc.id === id)
    if (testCase?.disabled) return
    
    const newTestCases = testCases.map((tc) => (tc.id === id ? { ...tc, selected: !tc.selected } : tc))
    onTestCasesChange(newTestCases)
  }

  const updateTestCaseType = (id: string, type: string) => {
    const newTestCases = testCases.map((tc) => (tc.id === id ? { ...tc, type } : tc))
    onTestCasesChange(newTestCases)
  }

  const handleDeleteTestCase = (id: string) => {
    const updatedTestCases = testCases.filter((tc) => tc.id !== id)
    onTestCasesChange(updatedTestCases)
    
    toast({
      title: "Test Case Deleted",
      description: "The test case has been removed successfully.",
    })
  }

  const handleDeleteSelectedTestCases = () => {
    const selectedTestCases = testCases.filter((tc) => tc.selected)
    const updatedTestCases = testCases.filter((tc) => !tc.selected)
    onTestCasesChange(updatedTestCases)
    
    toast({
      title: "Test Cases Deleted",
      description: `${selectedTestCases.length} test cases have been removed successfully.`,
    })
  }

  const toggleCardExpansion = (id: string) => {
    const newExpanded = new Set(expandedCards)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedCards(newExpanded)
  }

  const toggleCollapseAll = () => {
    if (allCollapsed) {
      setExpandedCards(new Set(testCases.map((tc) => tc.id)))
    } else {
      setExpandedCards(new Set())
    }
    setAllCollapsed(!allCollapsed)
  }

  const handleEditTestCase = (testCase: TestCase) => {
    setEditingTestCase(testCase)
    setShowEditor(true)
  }

  const handleSaveTestCase = (updatedTestCase: TestCase) => {
    const newTestCases = testCases.map((tc) => (tc.id === updatedTestCase.id ? updatedTestCase : tc))
    onTestCasesChange(newTestCases)
    setEditingTestCase(null)
    setShowEditor(false)
  }

  const handleMergeTestCases = async () => {
    const selectedTestCases = testCases.filter((tc) => tc.selected)
    
    if (selectedTestCases.length < 2) {
      toast({
        title: "Insufficient Selection",
        description: "Please select at least 2 test cases to merge.",
        variant: "destructive",
      })
      return
    }

    setIsMerging(true)

    // Add all selected test cases to merging IDs and initialize progress
    selectedTestCases.forEach(tc => {
      setMergingIds(prev => new Set(prev).add(tc.id))
      setMergeProgress(prev => ({ ...prev, [tc.id]: 5 })) // Start from 5%
    })

    // Step 1: Immediately disable the selected test cases during the merge process
    const testCasesWithDisabled = testCases.map((tc) => {
      if (tc.selected) {
        return { ...tc, disabled: true }
      }
      return tc
    })
    onTestCasesChange(testCasesWithDisabled)

    // Simulate progress updates for all selected test cases
    const progressIntervals = selectedTestCases.map(tc => {
      return setInterval(() => {
        setMergeProgress(prev => {
          const currentProgress = prev[tc.id] || 5
          if (currentProgress < 85) { // Stop at 85% instead of 90%
            const increment = Math.random() * 8 + 2 // Random increment between 2-10%
            const newProgress = Math.min(Math.round(currentProgress + increment), 85)
            return { ...prev, [tc.id]: newProgress }
          }
          return prev
        })
      }, 300) // Slower updates for more realistic feel
    })

    try {
      const response = await fetch('/api/jira/merge-test-cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          testCases: selectedTestCases,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to merge test cases')
      }

      // Complete progress for all selected test cases
      progressIntervals.forEach(interval => clearInterval(interval))
      selectedTestCases.forEach(tc => {
        setMergeProgress(prev => ({ ...prev, [tc.id]: 100 }))
      })
      
      // Brief delay to show 100% completion
      await new Promise(resolve => setTimeout(resolve, 500))

      // Step 2: After successful merge, remove the merged test cases completely
      const remainingTestCases = testCases.filter((tc) => !tc.selected)
      const updatedTestCases = [...remainingTestCases, result.mergedTestCase]
      
      onTestCasesChange(updatedTestCases)

      toast({
        title: "Test Cases Merged Successfully",
        description: `${result.originalCount} test cases have been merged into 1 unified test case.`,
      })

    } catch (error) {
      console.error('Error merging test cases:', error)
      progressIntervals.forEach(interval => clearInterval(interval))
      
      // Step 3: On error, re-enable the test cases (remove disabled state)
      const testCasesReEnabled = testCases.map((tc) => {
        if (tc.selected) {
          return { ...tc, disabled: false }
        }
        return tc
      })
      onTestCasesChange(testCasesReEnabled)
      
      toast({
        title: "Merge Failed",
        description: error instanceof Error ? error.message : "Failed to merge test cases",
        variant: "destructive",
      })
    } finally {
      setIsMerging(false)
      
      // Ensure all merging IDs are cleared
      selectedTestCases.forEach(tc => {
        setMergingIds(prev => {
          const newSet = new Set(prev)
          newSet.delete(tc.id)
          return newSet
        })
        
        // Clean up progress state
        setMergeProgress(prev => {
          const newProgress = { ...prev }
          delete newProgress[tc.id]
          return newProgress
        })
      })
    }
  }

  const handleRegenerateTestCase = async (testCase: TestCase) => {
    setRegeneratingIds(prev => new Set(prev).add(testCase.id))
    
    // Initialize progress
    setRegenerationProgress(prev => ({ ...prev, [testCase.id]: 5 })) // Start from 5% instead of 0%

    // Immediately disable the test case during regeneration
    const testCasesWithDisabled = testCases.map((tc) => {
      if (tc.id === testCase.id) {
        return { ...tc, disabled: true }
      }
      return tc
    })
    onTestCasesChange(testCasesWithDisabled)

    // Simulate progress updates
    const progressInterval = setInterval(() => {
      setRegenerationProgress(prev => {
        const currentProgress = prev[testCase.id] || 5
        if (currentProgress < 85) { // Stop at 85% instead of 90%
          const increment = Math.random() * 8 + 2 // Random increment between 2-10%
          const newProgress = Math.min(Math.round(currentProgress + increment), 85)
          return { ...prev, [testCase.id]: newProgress }
        }
        return prev
      })
    }, 300) // Slower updates for more realistic feel

    try {
      const response = await fetch('/api/jira/regenerate-test-cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          testCases: [testCase],
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to regenerate test case')
      }

      // Complete progress
      clearInterval(progressInterval)
      setRegenerationProgress(prev => ({ ...prev, [testCase.id]: 100 }))
      
      // Brief delay to show 100% completion
      await new Promise(resolve => setTimeout(resolve, 300))
      
      // Update the test case with regenerated content
      const updatedTestCases = testCases.map((tc) => {
        if (tc.id === testCase.id) {
          return {
            ...result.regeneratedTestCases[0],
            disabled: false
          }
        }
        return tc
      })
      
      onTestCasesChange(updatedTestCases)

      toast({
        title: "Test Case Regenerated Successfully",
        description: "The test case has been enhanced with improved content.",
      })

    } catch (error) {
      clearInterval(progressInterval)
      console.error('Error regenerating test case:', error)
      
      // Re-enable the test case on error
      const testCasesReEnabled = testCases.map((tc) => {
        if (tc.id === testCase.id) {
          return { ...tc, disabled: false }
        }
        return tc
      })
      onTestCasesChange(testCasesReEnabled)
      
      toast({
        title: "Regeneration Failed",
        description: error instanceof Error ? error.message : "Failed to regenerate test case",
        variant: "destructive",
      })
    } finally {
      setRegeneratingIds(prev => {
        const newSet = new Set(prev)
        newSet.delete(testCase.id)
        return newSet
      })
      
      // Clean up progress state
      setRegenerationProgress(prev => {
        const newProgress = { ...prev }
        delete newProgress[testCase.id]
        return newProgress
      })
    }
  }

  const handleRegenerateSelectedTestCases = async () => {
    const selectedTestCases = testCases.filter((tc) => tc.selected)
    
    if (selectedTestCases.length === 0) {
      toast({
        title: "No Selection",
        description: "Please select at least 1 test case to regenerate.",
        variant: "destructive",
      })
      return
    }

    setIsRegenerating(true)

    // Add all selected test cases to regenerating IDs and initialize progress
    selectedTestCases.forEach(tc => {
      setRegeneratingIds(prev => new Set(prev).add(tc.id))
      setRegenerationProgress(prev => ({ ...prev, [tc.id]: 5 })) // Start from 5% instead of 0%
    })

    // Immediately disable the selected test cases during regeneration
    const testCasesWithDisabled = testCases.map((tc) => {
      if (tc.selected) {
        return { ...tc, disabled: true }
      }
      return tc
    })
    onTestCasesChange(testCasesWithDisabled)

    // Simulate progress updates for all selected test cases
    const progressIntervals = selectedTestCases.map(tc => {
      return setInterval(() => {
        setRegenerationProgress(prev => {
          const currentProgress = prev[tc.id] || 5
          if (currentProgress < 85) { // Stop at 85% instead of 90%
            const increment = Math.random() * 8 + 2 // Random increment between 2-10%
            const newProgress = Math.min(Math.round(currentProgress + increment), 85)
            return { ...prev, [tc.id]: newProgress }
          }
          return prev
        })
      }, 300) // Slower updates for more realistic feel
    })

    try {
      const response = await fetch('/api/jira/regenerate-test-cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          testCases: selectedTestCases,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to regenerate test cases')
      }

      // Complete progress for all selected test cases
      progressIntervals.forEach(interval => clearInterval(interval))
      selectedTestCases.forEach(tc => {
        setRegenerationProgress(prev => ({ ...prev, [tc.id]: 100 }))
      })
      
      // Brief delay to show 100% completion
      await new Promise(resolve => setTimeout(resolve, 500))

      // Update the test cases with regenerated content
      const updatedTestCases = testCases.map((tc) => {
        if (tc.selected) {
          const regeneratedTC = result.regeneratedTestCases.find((rtc: TestCase) => rtc.id === tc.id)
          return regeneratedTC ? { ...regeneratedTC, disabled: false } : { ...tc, disabled: false }
        }
        return tc
      })
      
      onTestCasesChange(updatedTestCases)

      toast({
        title: "Test Cases Regenerated Successfully",
        description: `${result.originalCount} test cases have been enhanced with improved content.`,
      })

    } catch (error) {
      console.error('Error regenerating test cases:', error)
      progressIntervals.forEach(interval => clearInterval(interval))
      
      // Re-enable the test cases on error
      const testCasesReEnabled = testCases.map((tc) => {
        if (tc.selected) {
          return { ...tc, disabled: false }
        }
        return tc
      })
      onTestCasesChange(testCasesReEnabled)
      
      toast({
        title: "Regeneration Failed",
        description: error instanceof Error ? error.message : "Failed to regenerate test cases",
        variant: "destructive",
      })
    } finally {
      setIsRegenerating(false)
      
      // Ensure all regenerating IDs are cleared
      selectedTestCases.forEach(tc => {
        setRegeneratingIds(prev => {
          const newSet = new Set(prev)
          newSet.delete(tc.id)
          return newSet
        })
        
        // Clean up progress state
        setRegenerationProgress(prev => {
          const newProgress = { ...prev }
          delete newProgress[tc.id]
          return newProgress
        })
      })
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
      case "Medium":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800"
      case "Low":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "Security":
        return <Shield className="h-4 w-4" />
      case "Integration":
        return <Layers className="h-4 w-4" />
      default:
        return <CheckCircle className="h-4 w-4" />
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return "text-green-600 dark:text-green-400"
    if (confidence >= 75) return "text-yellow-600 dark:text-yellow-400"
    return "text-orange-600 dark:text-orange-400"
  }

  const getStepColor = (stepType: string) => {
    switch (stepType) {
      case "given":
        return {
          bg: "bg-blue-100 dark:bg-blue-900/30",
          text: "text-blue-700 dark:text-blue-300",
          border: "border-blue-200 dark:border-blue-800",
        }
      case "when":
        return {
          bg: "bg-purple-100 dark:bg-purple-900/30",
          text: "text-purple-700 dark:text-purple-300",
          border: "border-purple-200 dark:border-purple-800",
        }
      case "then":
        return {
          bg: "bg-green-100 dark:bg-green-900/30",
          text: "text-green-700 dark:text-green-300",
          border: "border-green-200 dark:border-green-800",
        }
      default:
        return {
          bg: "bg-slate-100 dark:bg-slate-700",
          text: "text-slate-700 dark:text-slate-300",
          border: "border-slate-200 dark:border-slate-600",
        }
    }
  }

  // Calculate statistics
  const typeDistribution = testCases.reduce(
    (acc, tc) => {
      acc[tc.type] = (acc[tc.type] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const priorityDistribution = testCases.reduce(
    (acc, tc) => {
      acc[tc.priority] = (acc[tc.priority] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={onBackToDetails}
          className="flex items-center gap-2 bg-transparent dark:bg-transparent border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Ticket Details
        </Button>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600 dark:text-slate-400">
            {selectedCount} of {testCases.length} selected
          </span>
          <Button
            onClick={() => onCreateTickets(testCases.filter((tc) => tc.selected))}
            disabled={selectedCount === 0}
            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white"
          >
            <Upload className="h-4 w-4 mr-2" />
            Create {selectedCount} Test Tickets
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Cases</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{testCases.length}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Selected</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{selectedCount}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Avg Confidence</p>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {averageConfidence.toFixed(2)}%
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">High Priority</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{priorityDistribution.High || 0}</p>
              </div>
              <Shield className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <CardHeader className="bg-gradient-to-r from-yellow-50 via-orange-50 to-blue-50 dark:from-yellow-900/20 dark:via-orange-900/20 dark:to-blue-900/20">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Review & Edit Test Cases
              {ticketData && (
                <Badge className="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800 ml-2">
                  {ticketData.id}
                </Badge>
              )}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleSelectAll}
                className="border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 bg-transparent dark:bg-transparent text-slate-700 dark:text-slate-300"
              >
                {allSelected ? <Square className="h-4 w-4 mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                {allSelected ? "Deselect All" : "Select All"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={toggleCollapseAll}
                className="border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 bg-transparent dark:bg-transparent text-slate-700 dark:text-slate-300"
              >
                {allCollapsed ? <Plus className="h-4 w-4 mr-2" /> : <Minus className="h-4 w-4 mr-2" />}
                {allCollapsed ? "Expand All" : "Collapse All"}
              </Button>

              <Button
                size="sm"
                onClick={handleMergeTestCases}
                disabled={selectedCount < 2 || isMerging}
                variant="outline"
                className="border-blue-300 dark:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-700 dark:text-blue-300"
              >
                {isMerging ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Merge className="h-4 w-4 mr-2" />
                )}
                {isMerging ? "Merging..." : `Merge ${selectedCount} Cases`}
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="sm"
                    onClick={() => {}}
                    disabled={selectedCount === 0 || isRegenerating}
                    variant="outline"
                    className="border-yellow-300 dark:border-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300"
                  >
                    {isRegenerating ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4 mr-2" />
                    )}
                    {isRegenerating ? "Regenerating..." : `Regenerate ${selectedCount} Cases`}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="max-w-md">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
                      <RefreshCw className="h-5 w-5" />
                      Regenerate Test Cases
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div className="space-y-3">
                        <p className="text-slate-600 dark:text-slate-400">
                          Are you sure you want to regenerate the selected test cases? This will enhance them with improved content using AI.
                        </p>
                        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                            SELECTED TEST CASES:
                          </p>
                          <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                            {selectedCount} test case{selectedCount !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleRegenerateSelectedTestCases}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      Regenerate {selectedCount} Test Case{selectedCount !== 1 ? 's' : ''}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="sm"
                    disabled={selectedCount === 0}
                    variant="outline"
                    className="border-red-300 dark:border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-700 dark:text-red-300"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete {selectedCount} Cases
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="max-w-md">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                      <Trash2 className="h-5 w-5" />
                      Delete Test Cases
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div className="space-y-3">
                        <p className="text-slate-600 dark:text-slate-400">
                          Are you sure you want to delete the selected test cases? This action cannot be undone.
                        </p>
                        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                            SELECTED TEST CASES:
                          </p>
                          <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                            {selectedCount} test case{selectedCount !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteSelectedTestCases}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Delete {selectedCount} Test Case{selectedCount !== 1 ? 's' : ''}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <span>Avg Confidence:</span>
                <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800">
                  {averageConfidence.toFixed(2)}%
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info Alert */}
      <Alert className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
        <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertDescription className="text-blue-800 dark:text-blue-200">
          Review the generated test cases below. You can edit test types, modify BDD steps, select which
          cases to create, merge multiple selected cases into one unified test case, regenerate individual or multiple test cases with AI enhancement, and expand each case to see the detailed BDD steps. Only selected test cases will be created
          as JIRA tickets.
        </AlertDescription>
      </Alert>

      {/* Test Cases */}
      <div className="space-y-4">
        {testCases.map((testCase) => (
          <Card
            key={testCase.id}
            className={`relative transition-all duration-200 shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 ${
              testCase.disabled
                ? "opacity-50 bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 cursor-not-allowed"
                : testCase.selected
                ? "ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-700"
                : "hover:shadow-xl"
            }`}
          >
            {/* Regeneration Loading Overlay */}
            {regeneratingIds.has(testCase.id) && (
              <div className="absolute inset-0 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg z-10 flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-600 mx-auto mb-3" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Regenerating Test Case
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Please wait...
                  </p>
                  {regenerationProgress[testCase.id] && (
                    <div className="w-32 mx-auto">
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span>Progress</span>
                        <span>{regenerationProgress[testCase.id]}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div
                          className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${regenerationProgress[testCase.id]}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Merge Loading Overlay */}
            {mergingIds.has(testCase.id) && (
              <div className="absolute inset-0 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg z-10 flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Merging Test Case
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Please wait...
                  </p>
                  {mergeProgress[testCase.id] && (
                    <div className="w-32 mx-auto">
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span>Progress</span>
                        <span>{mergeProgress[testCase.id]}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${mergeProgress[testCase.id]}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            <Collapsible open={expandedCards.has(testCase.id)} onOpenChange={() => toggleCardExpansion(testCase.id)}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <Checkbox
                        checked={testCase.selected}
                        onCheckedChange={() => toggleTestCaseSelection(testCase.id)}
                        onClick={(e) => e.stopPropagation()}
                        disabled={testCase.disabled || regeneratingIds.has(testCase.id) || mergingIds.has(testCase.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 space-y-3">
                        <div>
                          <h4 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2 break-words leading-tight">
                            {testCase.title}
                          </h4>
                          <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed break-words">
                            {testCase.scenario}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="flex items-center gap-2">
                            {getTypeIcon(testCase.type)}
                            <Select
                              value={testCase.type}
                              onValueChange={(value) => updateTestCaseType(testCase.id, value)}
                              disabled={testCase.disabled || regeneratingIds.has(testCase.id) || mergingIds.has(testCase.id)}
                            >
                              <SelectTrigger
                                className="w-32 h-8 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Smoke Test">Smoke Test</SelectItem>
                                <SelectItem value="Development Test">Development Test</SelectItem>
                                <SelectItem value="Functional Test">Functional Test</SelectItem>
                                <SelectItem value="Functional">Functional</SelectItem>
                                <SelectItem value="Non-Functional Test">Non-Functional Test</SelectItem>
                                <SelectItem value="Performance Test">Performance Test</SelectItem>
                                <SelectItem value="Security Test">Security Test</SelectItem>
                                <SelectItem value="Security">Security</SelectItem>
                                <SelectItem value="Integration/E2E Test">Integration/E2E Test</SelectItem>
                                <SelectItem value="Integration">Integration</SelectItem>
                                <SelectItem value="Regression Test">Regression Test</SelectItem>
                                <SelectItem value="UAT Test">UAT Test</SelectItem>
                                <SelectItem value="Post-Production Test">Post-Production Test</SelectItem>
                                <SelectItem value="Data/Content Test">Data/Content Test</SelectItem>
                                <SelectItem value="UI">UI</SelectItem>
                                <SelectItem value="API">API</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Badge className={getPriorityColor(testCase.priority)}>{testCase.priority} Priority</Badge>

                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Confidence:</span>
                            <div className="flex items-center gap-2">
                              <Progress value={testCase.confidence} className="w-16 h-2" />
                              <span className={`text-xs font-medium ${getConfidenceColor(testCase.confidence)}`}>
                                {testCase.confidence.toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {testCase.tags.map((tag) => (
                            <Badge
                              key={tag}
                              variant="outline"
                              className="border-purple-300 text-purple-700 dark:border-purple-600 dark:text-purple-300 text-xs break-words max-w-xs"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => e.stopPropagation()}
                            disabled={testCase.disabled || regeneratingIds.has(testCase.id) || mergingIds.has(testCase.id)}
                            className="text-teal-500 hover:text-teal-700 dark:text-teal-400 dark:hover:text-teal-200 hover:bg-teal-100/50 dark:hover:bg-teal-900/20"
                          >
                            {regeneratingIds.has(testCase.id) ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="max-w-md">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
                              <RefreshCw className="h-5 w-5" />
                              Regenerate Test Case
                            </AlertDialogTitle>
                            <AlertDialogDescription asChild>
                              <div className="space-y-3">
                                <p className="text-slate-600 dark:text-slate-400">
                                  Are you sure you want to regenerate this test case? This will enhance it with improved content using AI.
                                </p>
                                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                                    TEST CASE TITLE:
                                  </p>
                                  <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed max-h-20 overflow-y-auto">
                                    {testCase.title}
                                  </p>
                                </div>
                              </div>
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleRegenerateTestCase(testCase)}
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              Regenerate
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (!testCase.disabled) {
                            handleEditTestCase(testCase)
                          }
                        }}
                        disabled={testCase.disabled || regeneratingIds.has(testCase.id) || mergingIds.has(testCase.id)}
                        className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => e.stopPropagation()}
                            disabled={testCase.disabled || regeneratingIds.has(testCase.id) || mergingIds.has(testCase.id)}
                            className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-200"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="max-w-md">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                              <Trash2 className="h-5 w-5" />
                              Delete Test Case
                            </AlertDialogTitle>
                            <AlertDialogDescription asChild>
                              <div className="space-y-3">
                                <p className="text-slate-600 dark:text-slate-400">
                                  Are you sure you want to delete this test case? This action cannot be undone.
                                </p>
                                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                                    TEST CASE TITLE:
                                  </p>
                                  <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed max-h-20 overflow-y-auto">
                                    {testCase.title}
                                  </p>
                                </div>
                              </div>
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteTestCase(testCase.id)}
                              className="bg-red-600 hover:bg-red-700 text-white"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>

                    <ChevronDown
                      className={`h-5 w-5 text-slate-400 dark:text-slate-500 transition-transform ${
                        expandedCards.has(testCase.id) ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <CardContent className="pt-0 pb-6">
                  <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 space-y-3 border border-slate-200 dark:border-slate-600">
                    {/* Mixed BDD Steps */}
                    <div>
                      <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-3">
                        BDD Steps
                      </h5>
                      <div className="space-y-2">
                        {testCase.steps.map((step, index) => {
                          const colors = getStepColor(step.type)
                          return (
                            <div key={index} className="flex items-start gap-3 text-sm">
                              <Badge
                                className={`${colors.bg} ${colors.text} ${colors.border} text-xs px-2 py-1 shrink-0 font-bold`}
                              >
                                {step.type.toUpperCase()}
                              </Badge>
                              <span className="text-slate-700 dark:text-slate-300 flex-1 break-words">{step.text || step.description}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        ))}
      </div>

      {/* Test Case Editor Modal */}
      {editingTestCase && (
        <TestCaseEditor
          testCase={editingTestCase}
          open={showEditor}
          onOpenChange={setShowEditor}
          onSave={handleSaveTestCase}
        />
      )}
    </div>
  )
}
