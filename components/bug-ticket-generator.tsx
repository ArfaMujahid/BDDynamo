"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import {
  Bug,
  CheckCircle,
  Square,
  Upload,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  Plus,
  Minus,
  ArrowLeft,
  Info,
  Edit2,
  Save,
  X,
  Trash2,
  ChevronUp,
  GripVertical,
  Merge,
  RefreshCw,
  Loader2,
} from "lucide-react"

import { BugTicket, TicketData } from "@/lib/types"

interface BugTicketGeneratorProps {
  bugTickets: BugTicket[]
  onBugTicketsChange: (bugTickets: BugTicket[]) => void
  onCreateTickets: (selectedBugTickets: BugTicket[]) => void
  onBackToDetails: () => void
  ticketData: TicketData | null
}

export function BugTicketGenerator({
  bugTickets,
  onBugTicketsChange,
  onCreateTickets,
  onBackToDetails,
  ticketData,
}: BugTicketGeneratorProps) {
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set())
  const [allCollapsed, setAllCollapsed] = useState(false)
  const [editingBugTicket, setEditingBugTicket] = useState<string | null>(null)
  const [editingData, setEditingData] = useState<Partial<BugTicket>>({})
  const [isMerging, setIsMerging] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set())
  const [regenerationProgress, setRegenerationProgress] = useState<Record<string, number>>({})
  const [mergingIds, setMergingIds] = useState<Set<string>>(new Set())
  const [mergeProgress, setMergeProgress] = useState<Record<string, number>>({})
  const { toast } = useToast()

  // Auto-select tickets with Critical severity and confidence > 90%
  useEffect(() => {
    const updatedBugTickets = bugTickets.map((bt) => ({
      ...bt,
      selected: bt.severity === "Critical" && bt.confidence > 90
    }))
    
    // Only update if there's a change to avoid infinite loops
    const hasChanges = updatedBugTickets.some((bt, index) => bt.selected !== bugTickets[index].selected)
    if (hasChanges) {
      onBugTicketsChange(updatedBugTickets)
    }
  }, [bugTickets.length]) // Only run when the number of tickets changes (initial load)

  const selectedCount = bugTickets.filter((bt) => bt.selected).length
  const allSelected = bugTickets.length > 0 && selectedCount === bugTickets.length
  const averageConfidence = bugTickets.reduce((acc, bt) => acc + bt.confidence, 0) / bugTickets.length

  const toggleSelectAll = () => {
    const newBugTickets = bugTickets.map((bt) => ({ ...bt, selected: !allSelected }))
    onBugTicketsChange(newBugTickets)
  }

  const toggleBugTicketSelection = (id: string) => {
    // Don't allow toggling disabled bug tickets
    const bugTicket = bugTickets.find(bt => bt.id === id)
    if (bugTicket?.disabled) return
    
    const newBugTickets = bugTickets.map((bt) => (bt.id === id ? { ...bt, selected: !bt.selected } : bt))
    onBugTicketsChange(newBugTickets)
  }

  const updateBugTicketSeverity = (id: string, severity: string) => {
    const newBugTickets = bugTickets.map((bt) => (bt.id === id ? { ...bt, severity: severity as any } : bt))
    onBugTicketsChange(newBugTickets)
  }

  const updateBugTicketPriority = (id: string, priority: string) => {
    const newBugTickets = bugTickets.map((bt) => (bt.id === id ? { ...bt, priority: priority as any } : bt))
    onBugTicketsChange(newBugTickets)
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
      setExpandedCards(new Set(bugTickets.map((bt) => bt.id)))
    } else {
      setExpandedCards(new Set())
    }
    setAllCollapsed(!allCollapsed)
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "Critical":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
      case "High":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800"
      case "Medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800"
      case "Low":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Highest":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
      case "High":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800"
      case "Medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800"
      case "Low":
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800"
      case "Lowest":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return "text-green-600 dark:text-green-400"
    if (confidence >= 75) return "text-yellow-600 dark:text-yellow-400"
    return "text-orange-600 dark:text-orange-400"
  }

  const startEditing = (bugTicket: BugTicket) => {
    setEditingBugTicket(bugTicket.id)
    setEditingData({ ...bugTicket })
  }

  const cancelEditing = () => {
    setEditingBugTicket(null)
    setEditingData({})
  }

  const saveEditing = () => {
    if (editingBugTicket && editingData) {
      const newBugTickets = bugTickets.map((bt) => (bt.id === editingBugTicket ? { ...bt, ...editingData } : bt))
      onBugTicketsChange(newBugTickets)
      setEditingBugTicket(null)
      setEditingData({})
    }
  }

  const updateEditingData = (field: string, value: any) => {
    setEditingData((prev) => ({ ...prev, [field]: value }))
  }

  // Functions for editing reproduction steps
  const addReproductionStep = () => {
    if (editingData.stepsToReproduce) {
      setEditingData((prev) => ({
        ...prev,
        stepsToReproduce: [...prev.stepsToReproduce!, ""],
      }))
    }
  }

  const updateReproductionStep = (index: number, value: string) => {
    if (editingData.stepsToReproduce) {
      const newSteps = [...editingData.stepsToReproduce]
      newSteps[index] = value
      setEditingData((prev) => ({ ...prev, stepsToReproduce: newSteps }))
    }
  }

  const removeReproductionStep = (index: number) => {
    if (editingData.stepsToReproduce) {
      const newSteps = editingData.stepsToReproduce.filter((_, i) => i !== index)
      setEditingData((prev) => ({ ...prev, stepsToReproduce: newSteps }))
    }
  }

  const moveReproductionStep = (index: number, direction: "up" | "down") => {
    if (!editingData.stepsToReproduce) return

    const newSteps = [...editingData.stepsToReproduce]
    const targetIndex = direction === "up" ? index - 1 : index + 1

    if (targetIndex >= 0 && targetIndex < newSteps.length) {
      // Swap the steps
      ;[newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]]
      setEditingData((prev) => ({ ...prev, stepsToReproduce: newSteps }))
    }
  }

  const handleDeleteBugTicket = (id: string) => {
    const updatedBugTickets = bugTickets.filter((bt) => bt.id !== id)
    onBugTicketsChange(updatedBugTickets)
    
    toast({
      title: "Bug Ticket Deleted",
      description: "The bug ticket has been removed successfully.",
    })
  }

  const handleDeleteSelectedBugTickets = () => {
    const selectedBugTickets = bugTickets.filter((bt) => bt.selected)
    const updatedBugTickets = bugTickets.filter((bt) => !bt.selected)
    onBugTicketsChange(updatedBugTickets)
    
    toast({
      title: "Bug Tickets Deleted",
      description: `${selectedBugTickets.length} bug ticket(s) have been removed successfully.`,
    })
  }

  const handleMergeBugTickets = async () => {
    const selectedBugTickets = bugTickets.filter((bt) => bt.selected)
    
    if (selectedBugTickets.length < 2) {
      toast({
        title: "Insufficient Selection",
        description: "Please select at least 2 bug tickets to merge.",
        variant: "destructive",
      })
      return
    }

    setIsMerging(true)

    // Add all selected bug tickets to merging IDs and initialize progress
    selectedBugTickets.forEach(bt => {
      setMergingIds(prev => new Set(prev).add(bt.id))
      setMergeProgress(prev => ({ ...prev, [bt.id]: 5 })) // Start from 5%
    })

    // Step 1: Immediately disable the selected bug tickets during the merge process
    const bugTicketsWithDisabled = bugTickets.map((bt) => {
      if (bt.selected) {
        return { ...bt, disabled: true }
      }
      return bt
    })
    onBugTicketsChange(bugTicketsWithDisabled)

    // Simulate progress updates for all selected bug tickets
    const progressIntervals = selectedBugTickets.map(bt => {
      return setInterval(() => {
        setMergeProgress(prev => {
          const currentProgress = prev[bt.id] || 5
          if (currentProgress < 85) { // Stop at 85% instead of 90%
            const increment = Math.random() * 8 + 2 // Random increment between 2-10%
            const newProgress = Math.min(Math.round(currentProgress + increment), 85)
            return { ...prev, [bt.id]: newProgress }
          }
          return prev
        })
      }, 300) // Slower updates for more realistic feel
    })

    try {
      const response = await fetch('/api/jira/merge-bug-tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ bugTickets: selectedBugTickets }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to merge bug tickets')
      }

      // Complete progress for all selected bug tickets
      progressIntervals.forEach(interval => clearInterval(interval))
      selectedBugTickets.forEach(bt => {
        setMergeProgress(prev => ({ ...prev, [bt.id]: 100 }))
      })
      
      // Brief delay to show 100% completion
      await new Promise(resolve => setTimeout(resolve, 500))

      // Step 2: After successful merge, remove the merged bug tickets completely
      const remainingBugTickets = bugTickets.filter((bt) => !bt.selected)
      const updatedBugTickets = [...remainingBugTickets, result.mergedBugTicket]
      
      onBugTicketsChange(updatedBugTickets)

      toast({
        title: "Bug Tickets Merged Successfully",
        description: `${result.originalCount} bug tickets have been merged into 1 unified bug ticket.`,
      })

    } catch (error) {
      console.error('Error merging bug tickets:', error)
      progressIntervals.forEach(interval => clearInterval(interval))
      
      // Step 3: On error, re-enable the bug tickets (remove disabled state)
      const bugTicketsReEnabled = bugTickets.map((bt) => {
        if (bt.selected) {
          return { ...bt, disabled: false }
        }
        return bt
      })
      onBugTicketsChange(bugTicketsReEnabled)
      
      toast({
        title: "Merge Failed",
        description: error instanceof Error ? error.message : "Failed to merge bug tickets",
        variant: "destructive",
      })
    } finally {
      setIsMerging(false)
      
      // Ensure all merging IDs are cleared
      selectedBugTickets.forEach(bt => {
        setMergingIds(prev => {
          const newSet = new Set(prev)
          newSet.delete(bt.id)
          return newSet
        })
        
        // Clean up progress state
        setMergeProgress(prev => {
          const newProgress = { ...prev }
          delete newProgress[bt.id]
          return newProgress
        })
      })
    }
  }

  const handleRegenerateBugTicket = async (bugTicket: BugTicket) => {
    setRegeneratingIds(prev => new Set(prev).add(bugTicket.id))
    
    // Initialize progress
    setRegenerationProgress(prev => ({ ...prev, [bugTicket.id]: 5 })) // Start from 5% instead of 0%

    // Immediately disable the bug ticket during regeneration
    const bugTicketsWithDisabled = bugTickets.map((bt) => {
      if (bt.id === bugTicket.id) {
        return { ...bt, disabled: true }
      }
      return bt
    })
    onBugTicketsChange(bugTicketsWithDisabled)

    // Simulate progress updates
    const progressInterval = setInterval(() => {
      setRegenerationProgress(prev => {
        const currentProgress = prev[bugTicket.id] || 5
        if (currentProgress < 85) { // Stop at 85% instead of 90%
          const increment = Math.random() * 8 + 2 // Random increment between 2-10%
          const newProgress = Math.min(Math.round(currentProgress + increment), 85)
          return { ...prev, [bugTicket.id]: newProgress }
        }
        return prev
      })
    }, 300) // Slower updates for more realistic feel

    try {
      const response = await fetch('/api/jira/regenerate-bug-tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bugTickets: [bugTicket],
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to regenerate bug ticket')
      }

      // Complete progress
      clearInterval(progressInterval)
      setRegenerationProgress(prev => ({ ...prev, [bugTicket.id]: 100 }))
      
      // Brief delay to show 100% completion
      await new Promise(resolve => setTimeout(resolve, 300))
      
      // Update the bug ticket with regenerated content
      const updatedBugTickets = bugTickets.map((bt) => {
        if (bt.id === bugTicket.id) {
          return {
            ...result.regeneratedBugTickets[0],
            disabled: false
          }
        }
        return bt
      })
      
      onBugTicketsChange(updatedBugTickets)

      toast({
        title: "Bug Ticket Regenerated Successfully",
        description: "The bug ticket has been enhanced with improved content.",
      })

    } catch (error) {
      clearInterval(progressInterval)
      console.error('Error regenerating bug ticket:', error)
      
      // Re-enable the bug ticket on error
      const bugTicketsReEnabled = bugTickets.map((bt) => {
        if (bt.id === bugTicket.id) {
          return { ...bt, disabled: false }
        }
        return bt
      })
      onBugTicketsChange(bugTicketsReEnabled)
      
      toast({
        title: "Regeneration Failed",
        description: error instanceof Error ? error.message : "Failed to regenerate bug ticket",
        variant: "destructive",
      })
    } finally {
      setRegeneratingIds(prev => {
        const newSet = new Set(prev)
        newSet.delete(bugTicket.id)
        return newSet
      })
      
      // Clean up progress state
      setRegenerationProgress(prev => {
        const newProgress = { ...prev }
        delete newProgress[bugTicket.id]
        return newProgress
      })
    }
  }

  const handleRegenerateBugTickets = async (bugTicketsToRegenerate?: BugTicket[]) => {
    const ticketsToRegenerate = bugTicketsToRegenerate || bugTickets.filter((bt) => bt.selected)
    
    if (ticketsToRegenerate.length === 0) {
      toast({
        title: "No Selection",
        description: "Please select at least 1 bug ticket to regenerate.",
        variant: "destructive",
      })
      return
    }

    setIsRegenerating(true)

    // Add all selected bug tickets to regenerating IDs and initialize progress
    ticketsToRegenerate.forEach(bt => {
      setRegeneratingIds(prev => new Set(prev).add(bt.id))
      setRegenerationProgress(prev => ({ ...prev, [bt.id]: 5 })) // Start from 5% instead of 0%
    })

    // Immediately disable the selected bug tickets during regeneration
    const bugTicketsWithDisabled = bugTickets.map((bt) => {
      if (ticketsToRegenerate.some(rbt => rbt.id === bt.id)) {
        return { ...bt, disabled: true }
      }
      return bt
    })
    onBugTicketsChange(bugTicketsWithDisabled)

    // Simulate progress updates for all selected bug tickets
    const progressIntervals = ticketsToRegenerate.map(bt => {
      return setInterval(() => {
        setRegenerationProgress(prev => {
          const currentProgress = prev[bt.id] || 5
          if (currentProgress < 85) { // Stop at 85% instead of 90%
            const increment = Math.random() * 8 + 2 // Random increment between 2-10%
            const newProgress = Math.min(Math.round(currentProgress + increment), 85)
            return { ...prev, [bt.id]: newProgress }
          }
          return prev
        })
      }, 300) // Slower updates for more realistic feel
    })

    try {
      const response = await fetch('/api/jira/regenerate-bug-tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ bugTickets: ticketsToRegenerate }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to regenerate bug tickets')
      }

      // Complete progress for all selected bug tickets
      progressIntervals.forEach(interval => clearInterval(interval))
      ticketsToRegenerate.forEach(bt => {
        setRegenerationProgress(prev => ({ ...prev, [bt.id]: 100 }))
      })
      
      // Brief delay to show 100% completion
      await new Promise(resolve => setTimeout(resolve, 300))
      
      // Update the bug tickets with regenerated content
      const updatedBugTickets = bugTickets.map((bt) => {
        const regenerated = result.regeneratedBugTickets.find((rbt: BugTicket) => rbt.id === bt.id)
        if (regenerated) {
          return {
            ...regenerated,
            disabled: false
          }
        }
        return bt
      })
      
      onBugTicketsChange(updatedBugTickets)

      toast({
        title: "Bug Tickets Regenerated Successfully",
        description: `${result.originalCount} bug ticket(s) have been enhanced with improved content.`,
      })

    } catch (error) {
      progressIntervals.forEach(interval => clearInterval(interval))
      console.error('Error regenerating bug tickets:', error)
      
      // Re-enable the bug tickets on error
      const bugTicketsReEnabled = bugTickets.map((bt) => {
        if (ticketsToRegenerate.some(rbt => rbt.id === bt.id)) {
          return { ...bt, disabled: false }
        }
        return bt
      })
      onBugTicketsChange(bugTicketsReEnabled)
      
      toast({
        title: "Regeneration Failed",
        description: error instanceof Error ? error.message : "Failed to regenerate bug tickets",
        variant: "destructive",
      })
    } finally {
      setIsRegenerating(false)
      
      // Ensure all regenerating IDs are cleared
      ticketsToRegenerate.forEach(bt => {
        setRegeneratingIds(prev => {
          const newSet = new Set(prev)
          newSet.delete(bt.id)
          return newSet
        })
        
        // Clean up progress state
        setRegenerationProgress(prev => {
          const newProgress = { ...prev }
          delete newProgress[bt.id]
          return newProgress
        })
      })
    }
  }

  // Calculate statistics
  const severityDistribution = bugTickets.reduce(
    (acc, bt) => {
      acc[bt.severity] = (acc[bt.severity] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const priorityDistribution = bugTickets.reduce(
    (acc, bt) => {
      acc[bt.priority] = (acc[bt.priority] || 0) + 1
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
            {selectedCount} of {bugTickets.length} selected
          </span>
          <Button
            onClick={() => onCreateTickets(bugTickets.filter((bt) => bt.selected))}
            disabled={selectedCount === 0}
            className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white"
          >
            <Upload className="h-4 w-4 mr-2" />
            Create {selectedCount} Bug Tickets
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Bugs</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{bugTickets.length}</p>
              </div>
              <Bug className="h-8 w-8 text-red-500" />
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
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Critical</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {severityDistribution.Critical || 0}
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <CardHeader className="bg-gradient-to-r from-red-50 via-orange-50 to-yellow-50 dark:from-red-900/20 dark:via-orange-900/20 dark:to-yellow-900/20">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Bug className="h-5 w-5 text-red-600 dark:text-red-400" />
              Review & Edit Bug Tickets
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

              {/* Merge Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleMergeBugTickets}
                disabled={selectedCount < 2 || isMerging}
                className="border-blue-300 dark:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-700 bg-transparent dark:bg-transparent text-blue-700 dark:text-blue-300 disabled:opacity-50"
              >
                {isMerging ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Merge className="h-4 w-4 mr-2" />
                )}
                {isMerging ? "Merging..." : `Merge ${selectedCount} Tickets`}
              </Button>

              {/* Regenerate Button */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={selectedCount === 0 || isRegenerating}
                    className="border-green-300 dark:border-green-600 hover:bg-green-50 dark:hover:bg-green-700 bg-transparent dark:bg-transparent text-green-700 dark:text-green-300 disabled:opacity-50"
                  >
                    {isRegenerating ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4 mr-2" />
                    )}
                    {isRegenerating ? "Regenerating..." : `Regenerate ${selectedCount} Tickets`}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="max-w-md">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
                      <RefreshCw className="h-5 w-5" />
                      Regenerate Bug Tickets
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div className="space-y-3">
                        <p className="text-slate-600 dark:text-slate-400">
                          Are you sure you want to regenerate the selected bug tickets? This will enhance them with improved content using AI.
                        </p>
                        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                            SELECTED TICKETS:
                          </p>
                          <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                            {selectedCount} ticket{selectedCount !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => handleRegenerateBugTickets()}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      Regenerate {selectedCount} Ticket{selectedCount !== 1 ? 's' : ''}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* Delete Button */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={selectedCount === 0}
                    className="border-red-300 dark:border-red-600 hover:bg-red-50 dark:hover:bg-red-700 bg-transparent dark:bg-transparent text-red-700 dark:text-red-300 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Selected ({selectedCount})
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="max-w-md">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                      <Trash2 className="h-5 w-5" />
                      Delete Bug Tickets
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div className="space-y-3">
                        <p className="text-slate-600 dark:text-slate-400">
                          Are you sure you want to delete the selected bug tickets? This action cannot be undone.
                        </p>
                        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                            SELECTED TICKETS:
                          </p>
                          <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                            {selectedCount} ticket{selectedCount !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteSelectedBugTickets}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Delete {selectedCount} Ticket{selectedCount !== 1 ? 's' : ''}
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
      <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
        <Info className="h-4 w-4 text-red-600 dark:text-red-400" />
        <AlertDescription className="text-red-800 dark:text-red-200">
          Review the generated bug tickets below. You can edit severity and priority levels, modify reproduction steps,
          select which bugs to create, and expand each ticket to see detailed information. Use the{" "}
          <strong>Severity</strong> dropdown to set how critical the bug is, and the <strong>Priority</strong> dropdown
          to set how urgently it should be fixed. Only selected bug tickets will be created in JIRA.
        </AlertDescription>
      </Alert>

      {/* Bug Tickets */}
      <div className="space-y-4">
        {bugTickets.map((bugTicket) => (
          <Card
            key={bugTicket.id}
            className={`relative transition-all duration-200 shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 ${
              bugTicket.disabled
                ? "opacity-60 bg-slate-100 dark:bg-slate-700/50 border-slate-300 dark:border-slate-600"
                : bugTicket.selected
                ? "ring-2 ring-red-500 bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-700"
                : "hover:shadow-xl"
            }`}
          >
            {/* Regeneration Loading Overlay */}
            {regeneratingIds.has(bugTicket.id) && (
              <div className="absolute inset-0 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg z-10 flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600 mx-auto mb-3" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Regenerating Bug Ticket
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Please wait...
                  </p>
                  {regenerationProgress[bugTicket.id] && (
                    <div className="w-32 mx-auto">
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span>Progress</span>
                        <span>{regenerationProgress[bugTicket.id]}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${regenerationProgress[bugTicket.id]}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Merge Loading Overlay */}
            {mergingIds.has(bugTicket.id) && (
              <div className="absolute inset-0 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg z-10 flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Merging Bug Ticket
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Please wait...
                  </p>
                  {mergeProgress[bugTicket.id] && (
                    <div className="w-32 mx-auto">
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span>Progress</span>
                        <span>{mergeProgress[bugTicket.id]}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${mergeProgress[bugTicket.id]}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            <Collapsible open={expandedCards.has(bugTicket.id)} onOpenChange={() => toggleCardExpansion(bugTicket.id)}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <Checkbox
                        checked={bugTicket.selected}
                        onCheckedChange={() => toggleBugTicketSelection(bugTicket.id)}
                        onClick={(e) => e.stopPropagation()}
                        disabled={bugTicket.disabled}
                        className="mt-1"
                      />
                      <div className="flex-1 space-y-3">
                        {editingBugTicket === bugTicket.id ? (
                          <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
                            <Input
                              value={editingData.title || ""}
                              onChange={(e) => updateEditingData("title", e.target.value)}
                              className="text-lg font-semibold bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                              placeholder="Bug ticket title"
                            />
                            <Textarea
                              value={editingData.description || ""}
                              onChange={(e) => updateEditingData("description", e.target.value)}
                              className="text-sm bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                              placeholder="Bug description"
                              rows={3}
                            />

                            {/* Editable Reproduction Steps */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                  Steps to Reproduce:
                                </label>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={addReproductionStep}
                                  className="h-7 px-2 text-xs border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 bg-transparent"
                                >
                                  <Plus className="h-3 w-3 mr-1" />
                                  Add Step
                                </Button>
                              </div>
                              <div className="space-y-2">
                                {(editingData.stepsToReproduce || []).map((step, index) => (
                                  <div key={index} className="flex items-start gap-2 group">
                                    <Badge className="bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800 text-xs px-2 py-1 shrink-0 mt-2">
                                      {index + 1}
                                    </Badge>
                                    <div className="flex-1">
                                      <Textarea
                                        value={step}
                                        onChange={(e) => updateReproductionStep(index, e.target.value)}
                                        className="min-h-[60px] resize-none bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                                        placeholder={`Step ${index + 1}...`}
                                      />
                                    </div>
                                    <div className="flex flex-col gap-1 mt-2">
                                      {/* Move Up Button */}
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => moveReproductionStep(index, "up")}
                                        disabled={index === 0}
                                        className="h-6 w-6 p-0 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 disabled:opacity-30"
                                        title="Move step up"
                                      >
                                        <ChevronUp className="h-3 w-3" />
                                      </Button>
                                      {/* Drag Handle */}
                                      <div className="h-6 w-6 flex items-center justify-center text-slate-300 dark:text-slate-600 cursor-grab">
                                        <GripVertical className="h-3 w-3" />
                                      </div>
                                      {/* Move Down Button */}
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => moveReproductionStep(index, "down")}
                                        disabled={index === (editingData.stepsToReproduce?.length || 0) - 1}
                                        className="h-6 w-6 p-0 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 disabled:opacity-30"
                                        title="Move step down"
                                      >
                                        <ChevronDown className="h-3 w-3" />
                                      </Button>
                                      {/* Delete Button */}
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => removeReproductionStep(index)}
                                        className="h-6 w-6 p-0 text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 mt-1"
                                        title="Delete step"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Expected and Actual Results */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1">
                                  Expected Result:
                                </label>
                                <Textarea
                                  value={editingData.expectedResult || ""}
                                  onChange={(e) => updateEditingData("expectedResult", e.target.value)}
                                  className="min-h-[80px] resize-none bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                                  placeholder="What should happen..."
                                />
                              </div>
                              <div>
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1">
                                  Actual Result:
                                </label>
                                <Textarea
                                  value={editingData.actualResult || ""}
                                  onChange={(e) => updateEditingData("actualResult", e.target.value)}
                                  className="min-h-[80px] resize-none bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                                  placeholder="What actually happens..."
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                onClick={saveEditing}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <Save className="h-4 w-4 mr-1" />
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={cancelEditing}
                                className="border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 bg-transparent dark:bg-transparent text-slate-700 dark:text-slate-300"
                              >
                                <X className="h-4 w-4 mr-1" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <h4 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                              {bugTicket.title}
                            </h4>
                            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                              {bugTicket.description}
                            </p>
                          </div>
                        )}

                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="flex items-center gap-2">
                            <div className="flex flex-col items-center">
                              <AlertTriangle className="h-4 w-4 text-red-500" />
                              <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">Severity</span>
                            </div>
                            <Select
                              value={bugTicket.severity}
                              onValueChange={(value) => updateBugTicketSeverity(bugTicket.id, value)}
                            >
                              <SelectTrigger
                                className="w-32 h-8 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Critical">Critical</SelectItem>
                                <SelectItem value="High">High</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="Low">Low</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex flex-col items-center">
                              <AlertTriangle className="h-4 w-4 text-orange-500" />
                              <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">Priority</span>
                            </div>
                            <Select
                              value={bugTicket.priority}
                              onValueChange={(value) => updateBugTicketPriority(bugTicket.id, value)}
                            >
                              <SelectTrigger
                                className="w-32 h-8 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Highest">Highest</SelectItem>
                                <SelectItem value="High">High</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="Low">Low</SelectItem>
                                <SelectItem value="Lowest">Lowest</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Badge className={getSeverityColor(bugTicket.severity)}>{bugTicket.severity} Severity</Badge>

                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Confidence:</span>
                            <div className="flex items-center gap-2">
                              <Progress value={bugTicket.confidence} className="w-16 h-2" />
                              <span className={`text-xs font-medium ${getConfidenceColor(bugTicket.confidence)}`}>
                                {bugTicket.confidence.toFixed(2)}%
                              </span>
                            </div>
                          </div>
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
                            disabled={regeneratingIds.has(bugTicket.id) || isRegenerating}
                            className="text-green-500 hover:text-green-700 dark:text-green-400 dark:hover:text-green-200 disabled:opacity-50"
                            title="Regenerate this bug ticket"
                          >
                            {regeneratingIds.has(bugTicket.id) ? (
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
                              Regenerate Bug Ticket
                            </AlertDialogTitle>
                            <AlertDialogDescription asChild>
                              <div className="space-y-3">
                                <p className="text-slate-600 dark:text-slate-400">
                                  Are you sure you want to regenerate this bug ticket? This will enhance it with improved content using AI.
                                </p>
                                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                                    TICKET TITLE:
                                  </p>
                                  <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed max-h-20 overflow-y-auto">
                                    {bugTicket.title}
                                  </p>
                                </div>
                              </div>
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleRegenerateBugTicket(bugTicket)}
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
                          startEditing(bugTicket)
                        }}
                        className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        title="Edit this bug ticket"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => e.stopPropagation()}
                            className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-200"
                            title="Delete this bug ticket"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="max-w-md">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                              <Trash2 className="h-5 w-5" />
                              Delete Bug Ticket
                            </AlertDialogTitle>
                            <AlertDialogDescription asChild>
                              <div className="space-y-3">
                                <p className="text-slate-600 dark:text-slate-400">
                                  Are you sure you want to delete this bug ticket? This action cannot be undone.
                                </p>
                                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-medium">
                                    TICKET TITLE:
                                  </p>
                                  <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed max-h-20 overflow-y-auto">
                                    {bugTicket.title}
                                  </p>
                                </div>
                              </div>
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteBugTicket(bugTicket.id)}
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
                        expandedCards.has(bugTicket.id) ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <CardContent className="pt-0 pb-6">
                  <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 space-y-4 border border-slate-200 dark:border-slate-600">
                    {/* Environment */}
                    <div>
                      <h5 className="text-sm font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide mb-2 flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        Environment
                      </h5>
                      <p className="text-slate-700 dark:text-slate-300 text-sm">{bugTicket.environment}</p>
                    </div>

                    {/* Steps to Reproduce */}
                    <div>
                      <h5 className="text-sm font-semibold text-orange-700 dark:text-orange-400 uppercase tracking-wide mb-2 flex items-center gap-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                        Steps to Reproduce
                      </h5>
                      <div className="space-y-2">
                        {bugTicket.stepsToReproduce.map((step, index) => (
                          <div key={index} className="flex items-start gap-3 text-sm">
                            <Badge className="bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800 text-xs px-2 py-1 shrink-0">
                              {index + 1}
                            </Badge>
                            <span className="text-slate-700 dark:text-slate-300 flex-1">{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Expected Result */}
                    <div>
                      <h5 className="text-sm font-semibold text-green-700 dark:text-green-400 uppercase tracking-wide mb-2 flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        Expected Result
                      </h5>
                      <div className="flex items-start gap-3 text-sm">
                        <Badge className="bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800 text-xs px-2 py-1 shrink-0">
                          EXPECTED
                        </Badge>
                        <span className="text-slate-700 dark:text-slate-300 flex-1">{bugTicket.expectedResult}</span>
                      </div>
                    </div>

                    {/* Actual Result */}
                    <div>
                      <h5 className="text-sm font-semibold text-red-700 dark:text-red-400 uppercase tracking-wide mb-2 flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        Actual Result
                      </h5>
                      <div className="flex items-start gap-3 text-sm">
                        <Badge className="bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800 text-xs px-2 py-1 shrink-0">
                          ACTUAL
                        </Badge>
                        <span className="text-slate-700 dark:text-slate-300 flex-1">{bugTicket.actualResult}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        ))}
      </div>
    </div>
  )
}
