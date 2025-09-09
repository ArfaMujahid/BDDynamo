"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Edit2, Save, X, Plus, Trash2, ChevronUp, ChevronDown, GripVertical } from "lucide-react"
import { TestCase, BDDStep } from "@/lib/types"

interface TestCaseEditorProps {
  testCase: TestCase
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (updatedTestCase: TestCase) => void
}

export function TestCaseEditor({ testCase, open, onOpenChange, onSave }: TestCaseEditorProps) {
  const [editedTestCase, setEditedTestCase] = useState<TestCase>(testCase)
  const [newTag, setNewTag] = useState("")

  const handleSave = () => {
    onSave(editedTestCase)
    onOpenChange(false)
  }

  const handleCancel = () => {
    setEditedTestCase(testCase)
    onOpenChange(false)
  }

  const updateField = (field: keyof TestCase, value: any) => {
    setEditedTestCase((prev) => ({ ...prev, [field]: value }))
  }

  const addStep = (type: "GIVEN" | "WHEN" | "THEN" | "AND" = "GIVEN") => {
    const newStep: BDDStep = {
      type,
      description: "",
      text: ""
    }
    updateField("steps", [...editedTestCase.steps, newStep])
  }

  const updateStep = (index: number, field: keyof BDDStep, value: string) => {
    const newSteps = [...editedTestCase.steps]
    newSteps[index] = { ...newSteps[index], [field]: value }
    updateField("steps", newSteps)
  }

  const removeStep = (index: number) => {
    const newSteps = editedTestCase.steps.filter((_, i) => i !== index)
    updateField("steps", newSteps)
  }

  const moveStep = (index: number, direction: "up" | "down") => {
    const newSteps = [...editedTestCase.steps]
    const targetIndex = direction === "up" ? index - 1 : index + 1

    if (targetIndex >= 0 && targetIndex < newSteps.length) {
      [newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]]
      updateField("steps", newSteps)
    }
  }

  const addTag = () => {
    if (newTag.trim() && !editedTestCase.tags.includes(newTag.trim())) {
      updateField("tags", [...editedTestCase.tags, newTag.trim()])
      setNewTag("")
    }
  }

  const removeTag = (tagToRemove: string) => {
    updateField("tags", editedTestCase.tags.filter(tag => tag !== tagToRemove))
  }

  const getStepColor = (stepType: string) => {
    switch (stepType) {
      case "GIVEN":
      case "given":
        return {
          bg: "bg-blue-100 dark:bg-blue-900/30",
          text: "text-blue-700 dark:text-blue-300",
          border: "border-blue-200 dark:border-blue-800",
        }
      case "WHEN":
      case "when":
        return {
          bg: "bg-orange-100 dark:bg-orange-900/30",
          text: "text-orange-700 dark:text-orange-300",
          border: "border-orange-200 dark:border-orange-800",
        }
      case "THEN":
      case "then":
        return {
          bg: "bg-green-100 dark:bg-green-900/30",
          text: "text-green-700 dark:text-green-300",
          border: "border-green-200 dark:border-green-800",
        }
      case "AND":
        return {
          bg: "bg-purple-100 dark:bg-purple-900/30",
          text: "text-purple-700 dark:text-purple-300",
          border: "border-purple-200 dark:border-purple-800",
        }
      default:
        return {
          bg: "bg-slate-100 dark:bg-slate-700",
          text: "text-slate-700 dark:text-slate-300",
          border: "border-slate-200 dark:border-slate-600",
        }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit2 className="h-5 w-5" />
            Edit Test Case
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={editedTestCase.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Test case title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <Select value={editedTestCase.type} onValueChange={(value) => updateField("type", value)}>
                <SelectTrigger>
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select value={editedTestCase.priority} onValueChange={(value) => updateField("priority", value as "Critical" | "High" | "Normal" | "Medium" | "Low")}>
                <SelectTrigger>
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
            <div className="space-y-2">
              <Label htmlFor="confidence">Confidence (%)</Label>
              <Input
                id="confidence"
                type="number"
                value={editedTestCase.confidence}
                readOnly
                className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              />
            </div>
          </div>


          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {editedTestCase.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="flex items-center gap-1">
                  {tag}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => removeTag(tag)}
                    className="h-4 w-4 p-0 hover:bg-transparent"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Add tag"
                onKeyPress={(e) => e.key === "Enter" && addTag()}
              />
              <Button type="button" onClick={addTag} size="sm">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* BDD Steps */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold">BDD Steps</Label>
              <div className="flex gap-1">
                <Button type="button" size="sm" variant="outline" onClick={() => addStep("GIVEN")} className="h-8 px-2 text-xs">
                  + GIVEN
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => addStep("WHEN")} className="h-8 px-2 text-xs">
                  + WHEN
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => addStep("THEN")} className="h-8 px-2 text-xs">
                  + THEN
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => addStep("AND")} className="h-8 px-2 text-xs">
                  + AND
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              {editedTestCase.steps.map((step, index) => {
                const colors = getStepColor(step.type)
                return (
                  <div key={index} className="flex items-center gap-3 p-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 group hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                    <Select
                      value={step.type}
                      onValueChange={(value) => updateStep(index, "type", value)}
                    >
                      <SelectTrigger className="w-20 h-8 text-xs border-slate-300 dark:border-slate-600">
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
                        value={step.description || step.text || ""}
                        onChange={(e) => updateStep(index, "description", e.target.value)}
                        className="min-h-[60px] resize-none border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700"
                        placeholder={`${step.type} step description...`}
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => moveStep(index, "up")}
                        disabled={index === 0}
                        className="h-7 w-7 p-0 text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move step up"
                      >
                        <ChevronUp className="h-3 w-3" />
                      </Button>
                      
                      <div className="h-7 w-7 flex items-center justify-center text-slate-300 dark:text-slate-600 cursor-grab hover:text-slate-500 dark:hover:text-slate-400" title="Drag to reorder">
                        <GripVertical className="h-3 w-3" />
                      </div>
                      
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => moveStep(index, "down")}
                        disabled={index === editedTestCase.steps.length - 1}
                        className="h-7 w-7 p-0 text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move step down"
                      >
                        <ChevronDown className="h-3 w-3" />
                      </Button>
                      
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeStep(index)}
                        className="h-7 w-7 p-0 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 ml-1"
                        title="Delete step"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>

            {editedTestCase.steps.length === 0 && (
              <div className="text-center py-8 text-slate-500">
                No BDD steps yet. Click the buttons above to add steps.
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleCancel}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button type="button" onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
