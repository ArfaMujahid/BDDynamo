// Shared types for BDD test cases

export interface BDDStep {
  type: "GIVEN" | "WHEN" | "THEN" | "AND" | "given" | "when" | "then"
  description?: string
  text?: string
}

export interface TestCase {
  id: string
  title: string
  description?: string
  priority: "Critical" | "High" | "Normal" | "Medium" | "Low"
  type: string
  category?: string
  tags: string[]
  scenario: string
  steps: BDDStep[]
  selected: boolean
  confidence: number
  disabled?: boolean // For UI state management (merged test cases)
  // Legacy format support
  given?: string
  when?: string
  then?: string
}

export interface BugTicket {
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
  confidenceReason?: string
  additionalNotes?: string
  affectedComponents?: string[]
  userImpact?: string
  potentialCauses?: string[]
  disabled?: boolean // For UI state management (merged bug tickets)
}

export interface TicketData {
  id: string
  title: string
}