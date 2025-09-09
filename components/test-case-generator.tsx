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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  TestTube,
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
} from "lucide-react"
import { BDDStep, TestCase, TicketData } from "@/lib/types"

interface TestCaseGeneratorProps {
  testCases: TestCase[]
  onTestCasesChange: (testCases: TestCase[]) => void
  onCreateTestCases: (selectedTestCases: TestCase[]) => void
  onBackToDetails: () => void
  ticketData: TicketData | null
}

export function TestCaseGenerator({
  testCases,
  onTestCasesChange,
  onCreateTestCases,
  onBackToDetails,
  ticketData,
}: TestCaseGeneratorProps) {
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set())
  const [allCollapsed, setAllCollapsed] = useState(false)
  const [editingTestCase, setEditingTestCase] = useState<string | null>(null)
  const [editingData, setEditingData] = useState<Partial<TestCase>>({})

  const selectedCount = testCases.filter((tc) => tc.selected).length
  const allSelected = testCases.length > 0 && selectedCount === testCases.length
  const averageConfidence = testCases.reduce((acc, tc) => acc + tc.confidence, 0) / testCases.length

  const toggleSelectAll = () => {
    const newTestCases = testCases.map((tc) => ({ ...tc, selected: !allSelected }))
    onTestCasesChange(newTestCases)
  }

  const toggleTestCaseSelection = (id: string) => {
    const newTestCases = testCases.map((tc) => (tc.id === id ? { ...tc, selected: !tc.selected } : tc))
    onTestCasesChange(newTestCases)
  }

  const updateTestCasePriority = (id: string, priority: string) => {
    const newTestCases = testCases.map((tc) => (tc.id === id ? { ...tc, priority: priority as any } : tc))
    onTestCasesChange(newTestCases)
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Critical":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
      case "High":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800"
      case "Normal":
      case "Medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800"
      case "Low":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
    }
  }

  const getStepTypeColor = (type: string) => {
    switch (type) {
      case "GIVEN":
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800"
      case "WHEN":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800"
      case "THEN":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
      case "AND":
        return "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800"
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return "text-green-600 dark:text-green-400"
    if (confidence >= 75) return "text-yellow-600 dark:text-yellow-400"
    return "text-orange-600 dark:text-orange-400"
  }

  const startEditing = (testCase: TestCase) => {
    setEditingTestCase(testCase.id)
    setEditingData({ ...testCase })
  }

  const cancelEditing = () => {
    setEditingTestCase(null)
    setEditingData({})
  }

  const saveEditing = () => {
    if (editingTestCase && editingData) {
      const newTestCases = testCases.map((tc) => (tc.id === editingTestCase ? { ...tc, ...editingData } : tc))
      onTestCasesChange(newTestCases)
      setEditingTestCase(null)
      setEditingData({})
    }
  }

  const updateEditingData = (field: string, value: any) => {
    setEditingData((prev) => ({ ...prev, [field]: value }))
  }

  // Functions for editing BDD steps
  const addBDDStep = (type: "GIVEN" | "WHEN" | "THEN" | "AND" = "GIVEN") => {
    if (editingData.steps) {
      setEditingData((prev) => ({
        ...prev,
        steps: [...prev.steps!, { type, description: "" }],
      }))
    }
  }

  const updateBDDStep = (index: number, field: "type" | "description", value: string) => {
    if (editingData.steps) {
      const newSteps = [...editingData.steps]
      newSteps[index] = { ...newSteps[index], [field]: value }
      setEditingData((prev) => ({ ...prev, steps: newSteps }))
    }
  }

  const removeBDDStep = (index: number) => {
    if (editingData.steps) {
      const newSteps = editingData.steps.filter((_, i) => i !== index)
      setEditingData((prev) => ({ ...prev, steps: newSteps }))
    }
  }

  const moveBDDStep = (index: number, direction: "up" | "down") => {
    if (!editingData.steps) return

    const newSteps = [...editingData.steps]
    const targetIndex = direction === "up" ? index - 1 : index + 1

    if (targetIndex >= 0 && targetIndex < newSteps.length) {
      // Swap the steps
      ;[newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]]
      setEditingData((prev) => ({ ...prev, steps: newSteps }))
    }
  }

  // Calculate statistics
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
            onClick={() => onCreateTestCases(testCases.filter((tc) => tc.selected))}
            disabled={selectedCount === 0}
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
          >
            <Upload className="h-4 w-4 mr-2" />
            Create {selectedCount} Test Cases
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Tests</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{testCases.length}</p>
              </div>
              <TestTube className="h-8 w-8 text-blue-500" />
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
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Critical + High</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{(priorityDistribution.Critical || 0) + (priorityDistribution.High || 0)}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <CardHeader className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-blue-900/20 dark:via-indigo-900/20 dark:to-purple-900/20">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TestTube className="h-5 w-5 text-blue-600 dark:text-blue-400" />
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
          Review the generated BDD test cases below. You can edit priority levels, modify test steps
          (GIVEN, WHEN, THEN, AND), select which test cases to create, and expand each test case to see detailed BDD
          scenarios.
        </AlertDescription>
      </Alert>

      {/* Test Cases */}
      <div className="space-y-4">
        {testCases.map((testCase) => (
          <Card
            key={testCase.id}
            className={`transition-all duration-200 shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 ${
              testCase.selected
                ? "ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-700"
                : "hover:shadow-xl"
            }`}
          >
            <Collapsible open={expandedCards.has(testCase.id)} onOpenChange={() => toggleCardExpansion(testCase.id)}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <Checkbox
                        checked={testCase.selected}
                        onCheckedChange={() => toggleTestCaseSelection(testCase.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1"
                      />
                      <div className="flex-1 space-y-3">
                        {editingTestCase === testCase.id ? (
                          <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
                            <Input
                              value={editingData.title || ""}
                              onChange={(e) => updateEditingData("title", e.target.value)}
                              className="text-lg font-semibold bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                              placeholder="Test case title"
                            />
                            <Textarea
                              value={editingData.description || ""}
                              onChange={(e) => updateEditingData("description", e.target.value)}
                              className="text-sm bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                              placeholder="Test case description"
                              rows={3}
                            />

                            {/* Editable BDD Steps */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                  BDD Test Steps:
                                </label>
                                <div className="flex gap-1">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => addBDDStep("GIVEN")}
                                    className="h-7 px-2 text-xs border-blue-300 dark:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-700 bg-transparent text-blue-600 dark:text-blue-400"
                                  >
                                    + GIVEN
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => addBDDStep("WHEN")}
                                    className="h-7 px-2 text-xs border-orange-300 dark:border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-700 bg-transparent text-orange-600 dark:text-orange-400"
                                  >
                                    + WHEN
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => addBDDStep("THEN")}
                                    className="h-7 px-2 text-xs border-green-300 dark:border-green-600 hover:bg-green-50 dark:hover:bg-green-700 bg-transparent text-green-600 dark:text-green-400"
                                  >
                                    + THEN
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => addBDDStep("AND")}
                                    className="h-7 px-2 text-xs border-purple-300 dark:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-700 bg-transparent text-purple-600 dark:text-purple-400"
                                  >
                                    + AND
                                  </Button>
                                </div>
                              </div>
                              <div className="space-y-2">
                                {(editingData.steps || []).map((step, index) => (
                                  <div key={index} className="flex items-start gap-2 group">
                                    <Select
                                      value={step.type}
                                      onValueChange={(value) => updateBDDStep(index, "type", value)}
                                    >
                                      <SelectTrigger className="w-20 h-8 text-xs border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="GIVEN">GIVEN</SelectItem>
                                        <SelectItem value="WHEN">WHEN</SelectItem>
                                        <SelectItem value="THEN">THEN</SelectItem>
                                        <SelectItem value="AND">AND</SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <div className="flex-1">
                                      <Textarea
                                        value={step.description}
                                        onChange={(e) => updateBDDStep(index, "description", e.target.value)}
                                        className="min-h-[60px] resize-none bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                                        placeholder={`${step.type} step description...`}
                                      />
                                    </div>
                                    <div className="flex flex-col gap-1 mt-2">
                                      {/* Move Up Button */}
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => moveBDDStep(index, "up")}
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
                                        onClick={() => moveBDDStep(index, "down")}
                                        disabled={index === (editingData.steps?.length || 0) - 1}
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
                                        onClick={() => removeBDDStep(index)}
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
                              {testCase.title}
                            </h4>
                            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                              {testCase.description}
                            </p>
                          </div>
                        )}

                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="flex items-center gap-2">
                            <div className="flex flex-col items-center">
                              <AlertTriangle className="h-4 w-4 text-blue-500" />
                              <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">Priority</span>
                            </div>
                            <Select
                              value={testCase.priority}
                              onValueChange={(value) => updateTestCasePriority(testCase.id, value)}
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
                                <SelectItem value="Normal">Normal</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="Low">Low</SelectItem>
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
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          startEditing(testCase)
                        }}
                        className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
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
                  <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 space-y-4 border border-slate-200 dark:border-slate-600">
                    {/* BDD Steps */}
                    <div>
                      <h5 className="text-sm font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        BDD Test Steps
                      </h5>
                      <div className="space-y-2">
                        {testCase.steps.map((step, index) => (
                          <div key={index} className="flex items-start gap-3 text-sm">
                            <Badge className={getStepTypeColor(step.type)}>{step.type}</Badge>
                            <span className="text-slate-700 dark:text-slate-300 flex-1">{step.description || step.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Test Case Metadata */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-600">
                      <div>
                        <h6 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                          Category
                        </h6>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{testCase.category}</p>
                      </div>
                      <div>
                        <h6 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                          Type
                        </h6>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{testCase.type}</p>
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
