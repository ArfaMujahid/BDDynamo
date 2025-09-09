"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FlaskRoundIcon as Flask, ChevronDown, CheckSquare, Square, Plus, Minus } from "lucide-react"

interface TestCase {
  id: string
  title: string
  type: string
  tags: string[]
  given: string[]
  when: string[]
  then: string[]
  selected: boolean
}

interface TestCasesSectionProps {
  testCases: TestCase[]
  onTestCasesChange: (testCases: TestCase[]) => void
  onCreateTickets: (selectedTestCases: TestCase[]) => void
}

export function TestCasesSection({ testCases, onTestCasesChange, onCreateTickets }: TestCasesSectionProps) {
  const [allCollapsed, setAllCollapsed] = useState(false)
  const [collapsedCards, setCollapsedCards] = useState<Set<string>>(new Set())

  const selectedCount = testCases.filter((tc) => tc.selected).length
  const allSelected = testCases.length > 0 && selectedCount === testCases.length

  const toggleSelectAll = () => {
    const newTestCases = testCases.map((tc) => ({ ...tc, selected: !allSelected }))
    onTestCasesChange(newTestCases)
  }

  const toggleTestCaseSelection = (id: string) => {
    const newTestCases = testCases.map((tc) => (tc.id === id ? { ...tc, selected: !tc.selected } : tc))
    onTestCasesChange(newTestCases)
  }

  const updateTestCaseType = (id: string, type: string) => {
    const newTestCases = testCases.map((tc) => (tc.id === id ? { ...tc, type } : tc))
    onTestCasesChange(newTestCases)
  }

  const toggleCollapseAll = () => {
    if (allCollapsed) {
      setCollapsedCards(new Set())
    } else {
      setCollapsedCards(new Set(testCases.map((tc) => tc.id)))
    }
    setAllCollapsed(!allCollapsed)
  }

  const toggleCardCollapse = (id: string) => {
    const newCollapsed = new Set(collapsedCards)
    if (newCollapsed.has(id)) {
      newCollapsed.delete(id)
    } else {
      newCollapsed.add(id)
    }
    setCollapsedCards(newCollapsed)
  }

  const handleCreateTickets = () => {
    const selectedTestCases = testCases.filter((tc) => tc.selected)
    onCreateTickets(selectedTestCases)
  }

  return (
    <Card className="shadow-lg border-slate-200 dark:border-slate-700">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <CardTitle className="flex items-center gap-3">
            <Flask className="h-5 w-5 text-yellow-500" />
            Generated BDD Test Cases
          </CardTitle>

          <div className="flex items-center gap-3 flex-wrap">
            <Button variant="outline" size="sm" onClick={toggleCollapseAll}>
              {allCollapsed ? <Plus className="h-4 w-4 mr-2" /> : <Minus className="h-4 w-4 mr-2" />}
              {allCollapsed ? "Expand All" : "Collapse All"}
            </Button>

            <Button variant="outline" size="sm" onClick={toggleSelectAll}>
              {allSelected ? <Square className="h-4 w-4 mr-2" /> : <CheckSquare className="h-4 w-4 mr-2" />}
              {allSelected ? "Deselect All" : "Select All"}
            </Button>

            <Button
              onClick={handleCreateTickets}
              disabled={selectedCount === 0}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Test Tickets ({selectedCount})
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {testCases.map((testCase) => (
          <Card
            key={testCase.id}
            className={`transition-all duration-200 ${
              testCase.selected ? "ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-950/20" : "hover:shadow-md"
            }`}
          >
            <Collapsible open={!collapsedCards.has(testCase.id)} onOpenChange={() => toggleCardCollapse(testCase.id)}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <Checkbox
                        checked={testCase.selected}
                        onCheckedChange={() => toggleTestCaseSelection(testCase.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">{testCase.title}</h4>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary">{testCase.type}</Badge>
                          {testCase.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 transition-transform ${
                        collapsedCards.has(testCase.id) ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  {/* Test Case Type Selector */}
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400 min-w-[100px]">
                      Test Type:
                    </span>
                    <Select value={testCase.type} onValueChange={(value) => updateTestCaseType(testCase.id, value)}>
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Functional">Functional</SelectItem>
                        <SelectItem value="Integration">Integration</SelectItem>
                        <SelectItem value="UI">UI</SelectItem>
                        <SelectItem value="API">API</SelectItem>
                        <SelectItem value="Performance">Performance</SelectItem>
                        <SelectItem value="Security">Security</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* BDD Steps */}
                  <div className="space-y-3">
                    {/* Given */}
                    <div className="space-y-2">
                      <h5 className="text-sm font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">
                        Given
                      </h5>
                      {testCase.given.map((step, index) => (
                        <div key={index} className="flex items-start gap-2 text-sm">
                          <span className="font-bold text-blue-600 dark:text-blue-400 min-w-[60px] bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded text-xs">
                            GIVEN
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">{step}</span>
                        </div>
                      ))}
                    </div>

                    {/* When */}
                    <div className="space-y-2">
                      <h5 className="text-sm font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wide">
                        When
                      </h5>
                      {testCase.when.map((step, index) => (
                        <div key={index} className="flex items-start gap-2 text-sm">
                          <span className="font-bold text-purple-600 dark:text-purple-400 min-w-[60px] bg-purple-100 dark:bg-purple-900/30 px-2 py-1 rounded text-xs">
                            WHEN
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">{step}</span>
                        </div>
                      ))}
                    </div>

                    {/* Then */}
                    <div className="space-y-2">
                      <h5 className="text-sm font-semibold text-green-700 dark:text-green-400 uppercase tracking-wide">
                        Then
                      </h5>
                      {testCase.then.map((step, index) => (
                        <div key={index} className="flex items-start gap-2 text-sm">
                          <span className="font-bold text-green-600 dark:text-green-400 min-w-[60px] bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded text-xs">
                            THEN
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        ))}
      </CardContent>
    </Card>
  )
}
