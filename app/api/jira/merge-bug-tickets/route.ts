import { NextRequest, NextResponse } from "next/server"
import { BugTicket } from "@/lib/types"
import { customAIClient } from "@/lib/jira-mcp-utils"

export async function POST(request: NextRequest) {
  try {
    const { bugTickets } = await request.json()

    if (!bugTickets || !Array.isArray(bugTickets) || bugTickets.length < 2) {
      return NextResponse.json(
        { error: "At least 2 bug tickets are required for merging" },
        { status: 400 }
      )
    }

    // Get the selected model from environment or default
    const selectedModel = process.env.SELECTED_LLM_MODEL?.replace(/"/g, '') || "gpt-4o"

    if (!process.env.CUSTOM_AI_API_URL || !process.env.CUSTOM_AI_API_KEY) {
      return NextResponse.json(
        { error: "LLM configuration not found. Please configure CUSTOM_AI_API_URL and CUSTOM_AI_API_KEY." },
        { status: 400 }
      )
    }

    // Calculate dynamic token limit based on prompt content (generous like bug ticket generation)
    const calculateTokenLimit = (promptText: string, systemMessage: string, isRetry: boolean = false): number => {
      // Rough estimation: 1 token ≈ 4 characters for English text
      const inputTokens = Math.ceil((promptText.length + systemMessage.length) / 4)
      
      // Base response tokens needed for JSON structure (generous like bug tickets)
      const baseResponseTokens = isRetry ? 800 : 1500
      
      // Estimate tokens for merged bug ticket (generous allocation)
      const tokensForMergedBugTicket = isRetry ? 2000 : 3500
      
      const estimatedResponseTokens = baseResponseTokens + tokensForMergedBugTicket
      
      // Add 75% buffer for safety (same as bug ticket generation)
      const bufferMultiplier = isRetry ? 1.5 : 1.75
      const totalEstimatedTokens = Math.ceil((inputTokens + estimatedResponseTokens) * bufferMultiplier)
      
      // Set generous bounds (same as bug ticket generation)
      const minTokens = isRetry ? 4000 : 8000
      const maxTokens = isRetry ? 16000 : 32000
      
      const calculatedTokens = Math.max(minTokens, Math.min(maxTokens, totalEstimatedTokens))
      
      console.log('Token calculation for bug merge (generous):', {
        inputTokens,
        estimatedResponseTokens,
        totalEstimatedTokens,
        finalTokenLimit: calculatedTokens,
        isRetry,
        promptLength: promptText.length,
        systemMessageLength: systemMessage.length
      })
      
      return calculatedTokens
    }

    // Create a simplified prompt for retry attempts
    const createSimplifiedPrompt = (bugTickets: BugTicket[]): string => {
      const bugTicketsContent = bugTickets.map((bt: BugTicket, index: number) => `
Bug Ticket ${index + 1}: ${bt.title}
Severity: ${bt.severity} | Priority: ${bt.priority}
Key Steps: ${bt.stepsToReproduce.slice(0, 2).join('; ')}
Issue: ${bt.actualResult.substring(0, 100)}...
`).join("\n")

      return `Merge these bug tickets into one comprehensive bug ticket. Return ONLY JSON:

${bugTicketsContent}

JSON format:
{
  "title": "Brief merged title",
  "description": "Combined description", 
  "severity": "Highest severity",
  "priority": "Highest priority",
  "type": "Bug",
  "environment": "Combined environment",
  "stepsToReproduce": ["step1", "step2"],
  "expectedResult": "Combined expected result",
  "actualResult": "Combined actual result",
  "affectedComponents": ["component1"],
  "userImpact": "Combined impact",
  "potentialCauses": ["cause1"]
}

Keep response brief and complete.`
    }

    // Create full prompt
    const createFullPrompt = (bugTickets: BugTicket[]): string => {
      const bugTicketsContent = bugTickets.map((bt: BugTicket, index: number) => `
Bug Ticket ${index + 1}:
Title: ${bt.title}
Description: ${bt.description}
Severity: ${bt.severity}
Priority: ${bt.priority}
Environment: ${bt.environment}
Steps to Reproduce:
${bt.stepsToReproduce.map((step, i) => `  ${i + 1}. ${step}`).join("\n")}
Expected Result: ${bt.expectedResult}
Actual Result: ${bt.actualResult}
Affected Components: ${bt.affectedComponents?.join(", ") || "N/A"}
User Impact: ${bt.userImpact || "N/A"}
Potential Causes: ${bt.potentialCauses?.join(", ") || "N/A"}
Additional Notes: ${bt.additionalNotes || "N/A"}
`).join("\n---\n")

      return `You are tasked with merging multiple bug tickets into a single, comprehensive bug ticket. 

Here are the bug tickets to merge:
${bugTicketsContent}

Please create a unified bug ticket that:
1. Combines the issues logically into a coherent problem description
2. Merges all relevant reproduction steps in a logical order
3. Uses the highest severity and priority among all bug tickets
4. Combines all unique affected components
5. Creates a comprehensive title that represents all merged issues
6. Consolidates user impact and potential causes
7. Maintains all critical information from the original tickets

Return ONLY a valid JSON object in the following format (no markdown, no additional text):
{
  "title": "Merged bug ticket title",
  "description": "Combined comprehensive description of all issues",
  "severity": "Highest severity from all tickets",
  "priority": "Highest priority from all tickets",
  "type": "Bug",
  "environment": "Combined environment information",
  "stepsToReproduce": [
    "Step 1: Combined reproduction step",
    "Step 2: Next logical step"
  ],
  "expectedResult": "Combined expected behavior",
  "actualResult": "Combined actual behavior (the merged bug)",
  "affectedComponents": ["array", "of", "unique", "components"],
  "userImpact": "Combined user impact description",
  "potentialCauses": ["array", "of", "potential", "causes"],
  "additionalNotes": "Any additional merged context or workarounds"
}

IMPORTANT:
- Return ONLY the JSON object, no markdown formatting
- Ensure the merged bug ticket is comprehensive, logical, and maintains the quality of the original tickets
- Keep the response detailed but well-structured`
    }

    const systemMessage = "You are an expert bug analyst. Return only valid JSON without markdown formatting."
    
    // Retry mechanism with simplified prompt
    const attemptMerge = async (attempt: number = 1): Promise<any> => {
      const isRetry = attempt > 1
      const currentPrompt = isRetry ? createSimplifiedPrompt(bugTickets) : createFullPrompt(bugTickets)
      const dynamicTokenLimit = calculateTokenLimit(currentPrompt, systemMessage, isRetry)

      console.log(`Bug merge attempt ${attempt}: Using ${isRetry ? 'simplified' : 'full'} prompt with ${dynamicTokenLimit} tokens`)

      try {
        const response = await customAIClient.post('/chat/completions', {
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: systemMessage
            },
            {
              role: "user",
              content: currentPrompt
            }
          ],
          temperature: 0.3,
          max_tokens: dynamicTokenLimit,
        })

        // Check if response was truncated
        const finishReason = response.data.choices?.[0]?.finish_reason
        const content = response.data.choices?.[0]?.message?.content

        if (!content || finishReason === "length") {
          if (attempt < 2) {
            console.warn(`Attempt ${attempt} failed (${finishReason || 'no content'}), retrying with simplified prompt`)
            return attemptMerge(attempt + 1)
          }
          throw new Error(`Failed to get complete response after ${attempt} attempts`)
        }

        return response
      } catch (error) {
        if (attempt < 2) {
          console.warn(`Bug merge attempt ${attempt} failed, retrying with simplified prompt`)
          return attemptMerge(attempt + 1)
        }
        throw error
      }
    }

    // Make the API call to the LLM
    let response
    try {
      response = await attemptMerge()
    } catch (apiError) {
      console.error("LLM API Error:", apiError)
      return NextResponse.json(
        { error: "Failed to communicate with LLM API" },
        { status: 500 }
      )
    }

    const content = response.data.choices?.[0]?.message?.content

    if (!content) {
      console.error("No content received from LLM. Full response:", JSON.stringify(response.data, null, 2))
      return NextResponse.json(
        { error: "No content received from LLM" },
        { status: 500 }
      )
    }

    console.log("Raw LLM response content:", content)

    // Parse the JSON response from LLM with improved error handling
    let mergedBugTicket
    try {
      // First try to extract JSON from markdown code blocks
      let jsonContent = content
      
      // Remove markdown code block markers if present
      if (content.includes('```json')) {
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/)
        if (jsonMatch) {
          jsonContent = jsonMatch[1]
        }
      } else if (content.includes('```')) {
        const jsonMatch = content.match(/```\s*([\s\S]*?)\s*```/)
        if (jsonMatch) {
          jsonContent = jsonMatch[1]
        }
      } else {
        // Try to extract JSON object from the response
        const jsonMatch = content.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          jsonContent = jsonMatch[0]
        }
      }

      console.log("Extracted JSON content:", jsonContent)
      
      // Try to fix common JSON truncation issues
      let cleanedContent = jsonContent.trim()
      
      // If the JSON ends abruptly, try to close it properly
      if (!cleanedContent.endsWith('}')) {
        // Count open braces vs close braces
        const openBraces = (cleanedContent.match(/\{/g) || []).length
        const closeBraces = (cleanedContent.match(/\}/g) || []).length
        
        if (openBraces > closeBraces) {
          // Add missing closing braces
          const missingBraces = openBraces - closeBraces
          cleanedContent += '}'.repeat(missingBraces)
          console.log("Added missing closing braces:", missingBraces)
        }
      }
      
      mergedBugTicket = JSON.parse(cleanedContent)
    } catch (parseError) {
      console.error("Failed to parse LLM response:", parseError)
      console.error("Content that failed to parse:", content)
      
      // Create fallback merged bug ticket
      console.log("Creating fallback merged bug ticket...")
      const allComponents = [...new Set(bugTickets.flatMap(bt => bt.affectedComponents || []))]
      const allCauses = [...new Set(bugTickets.flatMap(bt => bt.potentialCauses || []))]
      const highestSeverity = bugTickets.reduce((highest, bt) => {
        const severities = ['Critical', 'High', 'Medium', 'Low']
        const currentIndex = severities.indexOf(bt.severity)
        const highestIndex = severities.indexOf(highest)
        return currentIndex < highestIndex ? bt.severity : highest
      }, 'Low')
      const highestPriority = bugTickets.reduce((highest, bt) => {
        const priorities = ['Highest', 'High', 'Medium', 'Low', 'Lowest']
        const currentIndex = priorities.indexOf(bt.priority)
        const highestIndex = priorities.indexOf(highest)
        return currentIndex < highestIndex ? bt.priority : highest
      }, 'Lowest')

      mergedBugTicket = {
        title: `Merged Bug: ${bugTickets.map(bt => bt.title.substring(0, 30)).join(' + ')}`,
        description: `Combined bug report covering: ${bugTickets.map(bt => bt.description.substring(0, 50)).join('; ')}`,
        severity: highestSeverity,
        priority: highestPriority,
        type: "Bug",
        environment: bugTickets.map(bt => bt.environment).join(', '),
        stepsToReproduce: bugTickets.flatMap(bt => bt.stepsToReproduce).slice(0, 8),
        expectedResult: bugTickets.map(bt => bt.expectedResult).join(' | '),
        actualResult: bugTickets.map(bt => bt.actualResult).join(' | '),
        affectedComponents: allComponents.slice(0, 10),
        userImpact: bugTickets.map(bt => bt.userImpact).filter(Boolean).join(' | '),
        potentialCauses: allCauses.slice(0, 8),
        additionalNotes: "Merged from multiple bug tickets"
      }
      console.log("Created fallback merged bug ticket")
    }

    // Calculate average confidence from merged bug tickets
    const averageConfidence = bugTickets.reduce((sum: number, bt: BugTicket) => sum + bt.confidence, 0) / bugTickets.length

    // Create the final merged bug ticket
    const finalMergedBugTicket: BugTicket = {
      id: `merged-bug-${Date.now()}`,
      title: mergedBugTicket.title,
      description: mergedBugTicket.description,
      severity: mergedBugTicket.severity,
      priority: mergedBugTicket.priority,
      type: mergedBugTicket.type || "Bug",
      environment: mergedBugTicket.environment,
      stepsToReproduce: mergedBugTicket.stepsToReproduce || [],
      expectedResult: mergedBugTicket.expectedResult,
      actualResult: mergedBugTicket.actualResult,
      selected: true, // Auto-select the merged bug ticket
      confidence: averageConfidence,
      affectedComponents: mergedBugTicket.affectedComponents || [],
      userImpact: mergedBugTicket.userImpact,
      potentialCauses: mergedBugTicket.potentialCauses || [],
      additionalNotes: mergedBugTicket.additionalNotes
    }

    return NextResponse.json({
      success: true,
      mergedBugTicket: finalMergedBugTicket,
      originalCount: bugTickets.length
    })

  } catch (error) {
    console.error("Error merging bug tickets:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}