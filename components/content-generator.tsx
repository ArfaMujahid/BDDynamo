"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { BugDescriptionInput } from "@/components/bug-description-input"
import { LoadingState } from "@/components/loading-state"
import { Zap, Bug, ArrowLeft, Info, FileText, Sparkles } from "lucide-react"

interface TicketData {
  id: string
  key: string
  title: string
  description: string
  acceptanceCriteria: string
  status: string
  priority: string
  assignee: string
  reporter: string
  qaEngineer: string
  storyPoints: string
  sprint: string
  epic?: string
  created: string
  updated: string
  components: string[]
  labels: string[]
  linkedIssues: LinkedIssue[]
  attachments: Attachment[]
  comments: Comment[]
  worklog: WorklogEntry[]
  customFields: CustomField[]
  resolution?: string
  dueDate?: string
  environment?: string
  affectedVersions: string[]
  fixVersions: string[]
}

interface LinkedIssue {
  id: string
  key: string
  summary: string
  status: string
  type: string
  relationship: string
  url?: string
}

interface Attachment {
  id: string
  filename: string
  size: number
  created: string
  author: string
  mimeType: string
  downloadUrl?: string
}

interface Comment {
  id: string
  author: string
  body: string
  created: string
  updated?: string
}

interface WorklogEntry {
  id: string
  author: string
  timeSpent: string
  description: string
  started: string
}

interface CustomField {
  id: string
  name: string
  value: string
}

interface ContentGeneratorProps {
  ticketData: TicketData
  onGenerateContent: (type: "test" | "bug", bugDescription?: string) => void
  onBugTicketsGenerated: (bugTickets: any[], images?: any[]) => void
  onBackToDetails: () => void
}

export function ContentGenerator({ ticketData, onGenerateContent, onBugTicketsGenerated, onBackToDetails }: ContentGeneratorProps) {
  const [selectedOption, setSelectedOption] = useState<"test" | "bug" | null>(null)
  const [isGeneratingBugTickets, setIsGeneratingBugTickets] = useState(false)

  const handleGenerateTests = () => {
    onGenerateContent("test")
  }

  const handleBugTicketGeneration = async (bugDescription: string, images?: any[]) => {
    setIsGeneratingBugTickets(true)
    try {
      // This will be called from BugDescriptionInput
      // The actual API call logic will be moved here from BugDescriptionInput
      const response = await fetch('/api/jira/generate-bug-tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bugDescription: bugDescription.trim(),
          images: images || []
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      if (!data.bugTickets || !Array.isArray(data.bugTickets)) {
        throw new Error('Invalid response format: missing bug tickets array')
      }

      onBugTicketsGenerated(data.bugTickets, images)
    } catch (err) {
      console.error('Error generating bug tickets:', err)
      // Handle error - you might want to show an error state
    } finally {
      setIsGeneratingBugTickets(false)
    }
  }

  if (isGeneratingBugTickets) {
    return (
      <LoadingState
        text="Analyzing bug description and generating comprehensive bug tickets... This may take a few moments as our AI creates detailed reproduction steps and analysis."
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onBackToDetails} className="flex items-center gap-2 bg-transparent">
          <ArrowLeft className="h-4 w-4" />
          Back to Ticket Details
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600 dark:text-slate-400">Choose generation type:</span>
        </div>
      </div>

      {/* Ticket Summary */}
      <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
          <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Ticket Summary - {ticketData.key}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">{ticketData.title}</h3>
              <p className="text-slate-700 dark:text-slate-300 text-sm line-clamp-3">{ticketData.description}</p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-600">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Status</span>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{ticketData.status}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Priority</span>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{ticketData.priority}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Assignee</span>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{ticketData.assignee}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Story Points</span>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{ticketData.storyPoints}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info Alert */}
      <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
        <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertDescription className="text-blue-800 dark:text-blue-200">
          All ticket data including description, acceptance criteria, components, and attachments will be used to generate comprehensive content.
          Choose what you'd like to generate from this ticket.
        </AlertDescription>
      </Alert>

      {/* Generation Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Test Case Generation */}
        <div className="flex">
          <Card
            className={`shadow-lg border-2 transition-all cursor-pointer hover:shadow-xl bg-white dark:bg-slate-800 flex-1 flex flex-col ${
              selectedOption === "test"
                ? "border-yellow-400 dark:border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20"
                : "border-slate-200 dark:border-slate-700 hover:border-yellow-300 dark:hover:border-yellow-600"
            }`}
            onClick={() => setSelectedOption("test")}
          >
            <CardHeader className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
              <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                Generate BDD Test Cases
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4 flex-1 flex flex-col">
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                AI will analyze the complete ticket data (description, acceptance criteria, components, attachments, etc.)
                and generate comprehensive Behavior-Driven Development (BDD) test scenarios covering:
              </p>
              <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2 list-disc list-inside">
                <li>Functional test scenarios with Given-When-Then format</li>
                <li>Edge cases and error handling scenarios</li>
                <li>Security and performance considerations</li>
                <li>Integration and API testing scenarios</li>
                <li>User interface and user experience tests</li>
              </ul>
              
              <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <p className="text-xs font-medium text-yellow-800 dark:text-yellow-200 mb-2">Data to be analyzed:</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-yellow-700 dark:text-yellow-300">
                  <span>• Description & Requirements</span>
                  <span>• Acceptance Criteria</span>
                  <span>• Components ({ticketData.components.length})</span>
                  <span>• Attachments ({ticketData.attachments.length})</span>
                  <span>• Labels ({ticketData.labels.length})</span>
                  <span>• Linked Issues ({ticketData.linkedIssues.length})</span>
                </div>
              </div>
              <div className="pt-4 mt-auto">
                <Button
                  onClick={handleGenerateTests}
                  disabled={selectedOption !== "test"}
                  className={`w-full ${
                    selectedOption === "test"
                      ? "bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-600 hover:to-orange-700"
                      : "bg-slate-300 dark:bg-slate-600"
                  } text-white flex items-center justify-center gap-2`}
                >
                  <Zap className="h-4 w-4" />
                  Generate Test Cases
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bug Ticket Generation */}
        <div className="flex">
          {selectedOption === "bug" ? (
            <div className="flex-1">
              <BugDescriptionInput
                onBugTicketsGenerated={onBugTicketsGenerated}
                onGenerateBugTickets={handleBugTicketGeneration}
              />
            </div>
          ) : (
            <Card
              className="shadow-lg border-2 transition-all cursor-pointer hover:shadow-xl bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-red-300 dark:hover:border-red-600 flex-1 flex flex-col"
              onClick={() => setSelectedOption("bug")}
            >
              <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20">
                <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Bug className="h-5 w-5 text-red-600" />
                  Generate Bug Tickets
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4 flex-1 flex flex-col">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  AI will analyze your bug description (including screenshots and context) and generate comprehensive bug tickets covering:
                </p>
                <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2 list-disc list-inside">
                  <li>Detailed steps to reproduce the issue</li>
                  <li>Expected vs actual behavior descriptions</li>
                  <li>Severity and priority classifications</li>
                  <li>Environment and configuration details</li>
                  <li>Screenshot support for visual bugs</li>
                  <li>Comprehensive bug analysis and categorization</li>
                </ul>
                
                <div className="mt-6 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
                  <p className="text-xs font-medium text-red-800 dark:text-red-200 mb-2">Bug report features:</p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-red-700 dark:text-red-300">
                    <span>• Screenshot Upload Support</span>
                    <span>• Drag & Drop Images</span>
                    <span>• Severity Classification</span>
                    <span>• Priority Assignment</span>
                    <span>• Environment Details</span>
                    <span>• Reproduction Steps</span>
                  </div>
                </div>
                <div className="pt-4 mt-auto">
                  <Button
                    onClick={() => setSelectedOption("bug")}
                    disabled={selectedOption !== "bug"}
                    className={`w-full ${
                      selectedOption === "bug"
                        ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                        : "bg-slate-300 dark:bg-slate-600"
                    } text-white flex items-center justify-center gap-2`}
                  >
                    <Bug className="h-4 w-4" />
                    Start Bug Report
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Bug Ticket Features - Show when bug option is selected */}
      {selectedOption === "bug" && (
        <div className="space-y-6">
          {/* Info Alert */}
          <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
            <Info className="h-4 w-4 text-red-600 dark:text-red-400" />
            <AlertDescription className="text-red-800 dark:text-red-200">
              Describe bugs or issues you've identified, and AI will generate structured bug tickets with:
            </AlertDescription>
          </Alert>

          {/* Features List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-1">
                      Detailed steps to reproduce the issue
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Clear, actionable steps that developers can follow to reproduce the bug
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Bug className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-1">
                      Expected vs actual behavior descriptions
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Clear distinction between what should happen and what actually occurs
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-1">
                      Severity and priority classifications
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Appropriate severity levels and priority assignments for proper triage
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Info className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-1">
                      Environment and configuration details
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Context about where the bug occurs and system configuration
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="flex items-center justify-center gap-4 pt-4">
        <div className="text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Quick Actions</p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedOption("test")
                handleGenerateTests()
              }}
              className="border-yellow-300 text-yellow-700 hover:bg-yellow-50 dark:hover:bg-yellow-900/20"
            >
              <Zap className="h-4 w-4 mr-1" />
              Quick Test Generation
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedOption("bug")}
              className="border-red-300 text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <Bug className="h-4 w-4 mr-1" />
              Describe Bug First
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
