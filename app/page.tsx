"use client"

import { useState, useEffect } from "react"
import { Header } from "@/components/header"
import { WorkflowProgress } from "@/components/workflow-progress"
import { TicketAnalyzer } from "@/components/ticket-analyzer"
import { TicketDetails } from "@/components/ticket-details"
import { TestCaseReview } from "@/components/test-case-review"
import { BugTicketGenerator } from "@/components/bug-ticket-generator"
import { CreatedTicketsView } from "@/components/created-tickets-view"
import { UnifiedConfigurationModal } from "@/components/unified-configuration-modal"
import { ConfigurationGuard } from "@/components/configuration-guard"
import { LoadingState } from "@/components/loading-state"
import { Toaster } from "@/components/ui/toaster"
import { useToast } from "@/hooks/use-toast"
import { ContentGenerator } from "@/components/content-generator"
import { useTicketData } from "@/hooks/use-ticket-data"
import { BDDStep, TestCase } from "@/lib/types"

type WorkflowStep = "analyze" | "details" | "generate" | "review-test" | "review-bug" | "create" | "results"

// Keep interfaces for now, but they should be centralized
interface TicketData {
  id: string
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


interface BugTicket {
  id: string
  title: string
  description: string
  severity: "Critical" | "High" | "Medium" | "Low"
  priority: "Highest" | "High" | "Medium" | "Low" | "Lowest"
  type: string
  environment: string
  stepsToReproduce: string[]
  expectedResult: string
  actualResult: string
  selected: boolean
  confidence: number
}

interface CreatedTicket {
  id: string
  key: string
  title: string
  type: "Test" | "Bug"
  url: string
  status: string
  created: string
}

export default function Home() {
  const [currentStep, setCurrentStep] = useState<WorkflowStep>("analyze")
  const {
    ticketData,
    testCases,
    loading: isLoading,
    error,
    getTicket,
    generateTests,
    createTickets,
    setTicketData,
    setTestCases,
  } = useTicketData()
  const [bugTickets, setBugTickets] = useState<BugTicket[]>([])
  const [bugTicketImages, setBugTicketImages] = useState<any[]>([])
  const [createdTickets, setCreatedTickets] = useState<CreatedTicket[]>([])
  const [showConfig, setShowConfig] = useState(false)
  const [loadingText, setLoadingText] = useState("")

  const { toast } = useToast()

  useEffect(() => {
    console.log('useEffect triggered, ticketData:', ticketData);
    if (ticketData) {
      console.log('Ticket data received, navigating to details step:', ticketData);
      setCurrentStep("details")
    }
  }, [ticketData])

  useEffect(() => {
    if (testCases.length > 0) {
      console.log('Test cases received, navigating to review-test step:', testCases);
      setCurrentStep("review-test")
    }
  }, [testCases])

  // Fix the configuration handler
  const handleConfigureClick = () => {
    console.log("Configuration modal opening...")
    setShowConfig(true)
  }

  // Add navigation handler - replace the existing handleStepNavigation function
  const handleStepNavigation = (targetStep: WorkflowStep) => {
    console.log("Navigating to step:", targetStep) // Debug log

    // Define step hierarchy
    const stepHierarchy: WorkflowStep[] = [
      "analyze",
      "details",
      "generate",
      "review-test",
      "review-bug",
      "create",
      "results",
    ]
    const currentIndex = stepHierarchy.indexOf(currentStep)
    const targetIndex = stepHierarchy.indexOf(targetStep)

    // Allow navigation to any completed step or current step
    if (targetIndex <= currentIndex || targetStep === currentStep) {
      setCurrentStep(targetStep)

      // Clear data when going back to earlier steps
      if (targetStep === "analyze") {
        setTicketData(null)
        setTestCases([])
        setBugTickets([])
        setCreatedTickets([])
      } else if (targetStep === "details") {
        setTestCases([])
        setBugTickets([])
        setCreatedTickets([])
      } else if (targetStep === "generate") {
        setTestCases([])
        setBugTickets([])
        setCreatedTickets([])
      }

      // Show success message for navigation
      if (targetStep !== currentStep) {
        toast({
          title: "Navigation",
          description: `Returned to ${targetStep} step`,
        })
      }
    }
  }

  const handleTicketAnalysis = async (ticketUrl: string) => {
    console.log('handleTicketAnalysis called with:', ticketUrl);
    setLoadingText("Fetching comprehensive JIRA ticket data...")
    try {
      await getTicket(ticketUrl)
      console.log('getTicket completed successfully');
    } catch (error) {
      console.error('Error in handleTicketAnalysis:', error);
    }
  }

  // Replace the generate test cases handler
  const handleGenerateContent = async (type: "test" | "bug", bugDescription?: string) => {
    if (type === "test") {
      setLoadingText("AI is analyzing requirements and generating comprehensive BDD test cases...")
      await generateTests()
    } else if (type === "bug" && bugDescription) {
      setLoadingText("AI is analyzing the bug description and generating suggested bug tickets...")
      try {
        const response = await fetch('/api/jira/generate-bug-tickets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            bugDescription: bugDescription.trim()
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

        console.log('Generated bug tickets:', data)
        setBugTickets(data.bugTickets)
        setBugTicketImages([])
        setCurrentStep("review-bug")
        
        toast({
          title: "Bug Tickets Generated",
          description: `Successfully generated ${data.bugTickets.length} bug tickets`,
        })
      } catch (error) {
        console.error('Error generating bug tickets:', error)
        toast({
          title: "Generation Failed",
          description: error instanceof Error ? error.message : 'Failed to generate bug tickets',
          variant: "destructive",
        })
      }
    }
  }

  const handleBugTicketsGenerated = (bugTickets: BugTicket[], images?: any[]) => {
    setBugTickets(bugTickets)
    setBugTicketImages(images || [])
    setCurrentStep("review-bug")
    
    toast({
      title: "Bug Tickets Generated",
      description: `Successfully generated ${bugTickets.length} bug tickets`,
    })
  }

  const handleCreateTickets = async (selectedItems: (TestCase | BugTicket)[], type: "test" | "bug") => {
    if (type === "test" && ticketData) {
      setLoadingText(`Creating ${selectedItems.length} JIRA test tickets...`)
      const result = await createTickets(selectedItems, ticketData.id, false) // Create individual test tickets, not subtasks
      if (result) {
        setCreatedTickets(result.createdTickets || result.created_tickets)
        setCurrentStep("results")
      }
    } else if (type === "bug") {
      setLoadingText(`Creating ${selectedItems.length} JIRA bug tickets...`)
      try {
        const response = await fetch('/api/jira/create-bug-tickets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            bugTickets: selectedItems,
            parentTicketKey: ticketData?.id || 'STANDALONE',
            attachedImages: bugTicketImages
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
        }

        const result = await response.json()
        console.log('Bug tickets created:', result)
        
        if (result.createdTickets) {
          setCreatedTickets(result.createdTickets)
          setCurrentStep("results")
          toast({
            title: "Bug Tickets Created",
            description: `Successfully created ${result.createdTickets.length} bug tickets`,
          })
        }
      } catch (error) {
        console.error('Error creating bug tickets:', error)
        toast({
          title: "Creation Failed",
          description: error instanceof Error ? error.message : 'Failed to create bug tickets',
          variant: "destructive",
        })
      }
    }
  }

  const handleBackToAnalyze = () => {
    setCurrentStep("analyze")
    setTicketData(null)
    setTestCases([])
    setBugTickets([])
    setCreatedTickets([])
  }

  const handleBackToDetails = () => {
    setCurrentStep("details")
    setTestCases([])
    setBugTickets([])
  }

  const handleTestCasesChange = (updatedTestCases: TestCase[]) => {
    setTestCases(updatedTestCases)
  }

  return (
    <ConfigurationGuard>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-orange-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-colors duration-200">
        <div className="container mx-auto px-4 py-6 max-w-7xl">
          <Header onConfigureClick={handleConfigureClick} />

          <WorkflowProgress currentStep={currentStep} onStepClick={handleStepNavigation} />

          <main className="space-y-8">
            {isLoading && <LoadingState text={loadingText} />}

            {!isLoading && currentStep === "analyze" && (
              <TicketAnalyzer
                onAnalyze={handleTicketAnalysis}
                loading={isLoading}
                error={error}
              />
            )}

            {!isLoading && currentStep === "details" && ticketData && (
              <TicketDetails
                ticketData={ticketData}
                onGenerateContent={() => setCurrentStep("generate")}
                onBackToAnalyze={handleBackToAnalyze}
              />
            )}

            {!isLoading && currentStep === "generate" && ticketData && (
              <ContentGenerator
                ticketData={ticketData}
                onGenerateContent={handleGenerateContent}
                onBugTicketsGenerated={handleBugTicketsGenerated}
                onBackToDetails={() => setCurrentStep("details")}
              />
            )}

            {!isLoading && currentStep === "review-test" && testCases.length > 0 && (
              <TestCaseReview
                testCases={testCases}
                onTestCasesChange={handleTestCasesChange}
                onCreateTickets={(selected) => handleCreateTickets(selected, "test")}
                onBackToDetails={handleBackToDetails}
                ticketData={ticketData}
              />
            )}

            {!isLoading && currentStep === "review-bug" && bugTickets.length > 0 && (
              <BugTicketGenerator
                bugTickets={bugTickets}
                onBugTicketsChange={setBugTickets}
                onCreateTickets={(selected) => handleCreateTickets(selected, "bug")}
                onBackToDetails={handleBackToDetails}
                ticketData={ticketData}
              />
            )}

            {!isLoading && currentStep === "results" && createdTickets.length > 0 && (
              <CreatedTicketsView
                createdTickets={createdTickets}
                onStartNew={handleBackToAnalyze}
                ticketData={ticketData}
              />
            )}
          </main>
        </div>

        <UnifiedConfigurationModal open={showConfig} onOpenChange={setShowConfig} />
        <Toaster />
      </div>
    </ConfigurationGuard>
  )
}
