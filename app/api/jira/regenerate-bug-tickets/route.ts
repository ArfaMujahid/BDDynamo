import { NextRequest, NextResponse } from "next/server"
import { BugTicket } from "@/lib/types"
import { customAIClient } from "@/lib/jira-mcp-utils"

export async function POST(request: NextRequest) {
  try {
    const { bugTickets } = await request.json()

    if (!bugTickets || !Array.isArray(bugTickets) || bugTickets.length === 0) {
      return NextResponse.json(
        { error: "At least 1 bug ticket is required for regeneration" },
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

    // Calculate dynamic token limit based on prompt content
    const calculateTokenLimit = (promptText: string, systemMessage: string, isRetry: boolean = false): number => {
      // Rough estimation: 1 token ≈ 4 characters for English text
      const inputTokens = Math.ceil((promptText.length + systemMessage.length) / 4)
      
      // Base response tokens needed for JSON structure
      const baseResponseTokens = isRetry ? 800 : 1500
      
      // Estimate tokens per regenerated bug ticket
      const tokensPerBugTicket = isRetry ? 2000 : 3500
      const tokensForBugTickets = tokensPerBugTicket * bugTickets.length
      
      const estimatedResponseTokens = baseResponseTokens + tokensForBugTickets
      
      // Add 75% buffer for safety
      const bufferMultiplier = isRetry ? 1.5 : 1.75
      const totalEstimatedTokens = Math.ceil((inputTokens + estimatedResponseTokens) * bufferMultiplier)
      
      // Set generous bounds
      const minTokens = isRetry ? 4000 : 8000
      const maxTokens = isRetry ? 20000 : 40000
      
      const calculatedTokens = Math.max(minTokens, Math.min(maxTokens, totalEstimatedTokens))
      
      console.log('Token calculation for bug regeneration:', {
        inputTokens,
        estimatedResponseTokens,
        totalEstimatedTokens,
        finalTokenLimit: calculatedTokens,
        isRetry,
        bugTicketCount: bugTickets.length,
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
Description: ${bt.description.substring(0, 200)}...
Key Steps: ${bt.stepsToReproduce.slice(0, 3).join('; ')}
Issue: ${bt.actualResult.substring(0, 100)}...
`).join("\n")

      return `Regenerate and improve these bug tickets. Return ONLY JSON array:

${bugTicketsContent}

JSON format:
[
  {
    "title": "Improved title",
    "description": "Enhanced description", 
    "severity": "Same or adjusted severity",
    "priority": "Same or adjusted priority",
    "type": "Bug",
    "environment": "Environment info",
    "stepsToReproduce": ["step1", "step2"],
    "expectedResult": "Expected result",
    "actualResult": "Actual result",
    "affectedComponents": ["component1"],
    "userImpact": "User impact",
    "potentialCauses": ["cause1"]
  }
]

Keep response concise but comprehensive.`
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

      return `You are tasked with regenerating and improving existing bug tickets. Analyze each bug ticket and create enhanced versions that:

1. Improve clarity and comprehensiveness of the title and description
2. Enhance reproduction steps for better clarity and completeness
3. Maintain or improve the severity and priority appropriately
4. Add relevant affected components and potential causes
5. Ensure logical flow and completeness of reproduction steps
6. Fix any issues or gaps in the original bug tickets
7. Improve user impact descriptions and technical details

Here are the bug tickets to regenerate:
${bugTicketsContent}

Please regenerate each bug ticket with improvements while maintaining the core issue and functionality. 

Return ONLY a valid JSON array in the following format (no markdown, no additional text):
[
  {
    "title": "Enhanced bug ticket title",
    "description": "Improved comprehensive description",
    "severity": "Appropriate severity level",
    "priority": "Appropriate priority level",
    "type": "Bug",
    "environment": "Environment information",
    "stepsToReproduce": [
      "Step 1: Clear reproduction step",
      "Step 2: Next logical step"
    ],
    "expectedResult": "Clear expected behavior",
    "actualResult": "Clear actual behavior (the bug)",
    "affectedComponents": ["array", "of", "affected", "components"],
    "userImpact": "Description of user impact",
    "potentialCauses": ["array", "of", "potential", "causes"],
    "additionalNotes": "Any additional context or workarounds"
  }
]

IMPORTANT:
- Return ONLY the JSON array, no markdown formatting
- Maintain the same number of bug tickets as input
- Ensure each regenerated bug ticket is improved but maintains the original issue intent
- Keep the response comprehensive but well-structured`
    }

    const systemMessage = "You are an expert bug analyst. Return only valid JSON without markdown formatting."
    
    // Retry mechanism with simplified prompt
    const attemptRegeneration = async (attempt: number = 1): Promise<any> => {
      const isRetry = attempt > 1
      const currentPrompt = isRetry ? createSimplifiedPrompt(bugTickets) : createFullPrompt(bugTickets)
      const dynamicTokenLimit = calculateTokenLimit(currentPrompt, systemMessage, isRetry)

      console.log(`Bug regeneration attempt ${attempt}: Using ${isRetry ? 'simplified' : 'full'} prompt with ${dynamicTokenLimit} tokens`)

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
          temperature: 0.4, // Slightly higher for more creative regeneration
          max_tokens: dynamicTokenLimit,
        })

        // Check if response was truncated
        const finishReason = response.data.choices?.[0]?.finish_reason
        const content = response.data.choices?.[0]?.message?.content

        if (!content || finishReason === "length") {
          if (attempt < 2) {
            console.warn(`Attempt ${attempt} failed (${finishReason || 'no content'}), retrying with simplified prompt`)
            return attemptRegeneration(attempt + 1)
          }
          throw new Error(`Failed to get complete response after ${attempt} attempts`)
        }

        return response
      } catch (error) {
        if (attempt < 2) {
          console.warn(`Bug regeneration attempt ${attempt} failed, retrying with simplified prompt`)
          return attemptRegeneration(attempt + 1)
        }
        throw error
      }
    }

    // Make the API call to the LLM
    let response
    try {
      response = await attemptRegeneration()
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
    let regeneratedBugTickets
    let jsonContent = content
    let cleanedContent = ''
    
    try {
      // First try to extract JSON from markdown code blocks
      jsonContent = content
      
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
        // Try to extract JSON array from the response
        const jsonMatch = content.match(/\[[\s\S]*\]/)
        if (jsonMatch) {
          jsonContent = jsonMatch[0]
        }
      }

      console.log("Extracted JSON content:", jsonContent)
      
      // Try to fix common JSON truncation issues
      cleanedContent = jsonContent.trim()
      
      // If the JSON ends abruptly, try to close it properly
      if (!cleanedContent.endsWith(']')) {
        // Count open brackets vs close brackets
        const openBrackets = (cleanedContent.match(/\[/g) || []).length
        const closeBrackets = (cleanedContent.match(/\]/g) || []).length
        
        if (openBrackets > closeBrackets) {
          // Add missing closing brackets
          const missingBrackets = openBrackets - closeBrackets
          cleanedContent += ']'.repeat(missingBrackets)
          console.log("Added missing closing brackets:", missingBrackets)
        }
      }
      
      regeneratedBugTickets = JSON.parse(cleanedContent)
    } catch (parseError) {
      console.error("Failed to parse LLM response:", parseError)
      console.error("Content that failed to parse:", content)
      
      // Create fallback regenerated bug tickets with minor improvements
      console.log("Creating fallback regenerated bug tickets...")
      regeneratedBugTickets = bugTickets.map((bt, index) => ({
        title: `Enhanced: ${bt.title}`,
        description: `Improved description: ${bt.description}`,
        severity: bt.severity,
        priority: bt.priority,
        type: bt.type,
        environment: bt.environment,
        stepsToReproduce: bt.stepsToReproduce.map((step: string) => `Enhanced: ${step}`),
        expectedResult: bt.expectedResult,
        actualResult: bt.actualResult,
        affectedComponents: [...(bt.affectedComponents || []), 'regenerated'],
        userImpact: bt.userImpact,
        potentialCauses: [...(bt.potentialCauses || []), 'needs-investigation'],
        additionalNotes: `${bt.additionalNotes || ''} [Regenerated for improvement]`
      }))
      console.log("Created fallback regenerated bug tickets")
    }

    // Ensure we have an array and the right number of bug tickets
    if (!Array.isArray(regeneratedBugTickets)) {
      regeneratedBugTickets = [regeneratedBugTickets]
    }

    // Create the final regenerated bug tickets with preserved IDs and metadata
    const finalRegeneratedBugTickets: BugTicket[] = bugTickets.map((originalBT, index) => {
      const regenerated = regeneratedBugTickets[index] || regeneratedBugTickets[0] || {}
      
      return {
        id: originalBT.id, // Preserve original ID
        title: regenerated.title || `Regenerated: ${originalBT.title}`,
        description: regenerated.description || originalBT.description,
        severity: regenerated.severity || originalBT.severity,
        priority: regenerated.priority || originalBT.priority,
        type: regenerated.type || originalBT.type,
        environment: regenerated.environment || originalBT.environment,
        stepsToReproduce: regenerated.stepsToReproduce || originalBT.stepsToReproduce,
        expectedResult: regenerated.expectedResult || originalBT.expectedResult,
        actualResult: regenerated.actualResult || originalBT.actualResult,
        selected: originalBT.selected, // Preserve selection state
        confidence: Math.min(originalBT.confidence + 5, 95), // Slightly boost confidence for regenerated tickets
        disabled: false, // Ensure regenerated tickets are not disabled
        affectedComponents: regenerated.affectedComponents || originalBT.affectedComponents,
        userImpact: regenerated.userImpact || originalBT.userImpact,
        potentialCauses: regenerated.potentialCauses || originalBT.potentialCauses,
        additionalNotes: regenerated.additionalNotes || originalBT.additionalNotes
      }
    })

    return NextResponse.json({
      success: true,
      regeneratedBugTickets: finalRegeneratedBugTickets,
      originalCount: bugTickets.length
    })

  } catch (error) {
    console.error("Error regenerating bug tickets:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}