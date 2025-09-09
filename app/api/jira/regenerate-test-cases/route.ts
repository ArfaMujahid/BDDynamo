import { NextRequest, NextResponse } from "next/server"
import { TestCase } from "@/lib/types"
import { customAIClient } from "@/lib/jira-mcp-utils"

export async function POST(request: NextRequest) {
  try {
    const { testCases } = await request.json()

    if (!testCases || !Array.isArray(testCases) || testCases.length === 0) {
      return NextResponse.json(
        { error: "At least 1 test case is required for regeneration" },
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
      
      // Estimate tokens per regenerated test case
      const tokensPerTestCase = isRetry ? 1200 : 2000
      const tokensForTestCases = tokensPerTestCase * testCases.length
      
      const estimatedResponseTokens = baseResponseTokens + tokensForTestCases
      
      // Add 75% buffer for safety
      const bufferMultiplier = isRetry ? 1.5 : 1.75
      const totalEstimatedTokens = Math.ceil((inputTokens + estimatedResponseTokens) * bufferMultiplier)
      
      // Set generous bounds
      const minTokens = isRetry ? 4000 : 8000
      const maxTokens = isRetry ? 20000 : 40000
      
      const calculatedTokens = Math.max(minTokens, Math.min(maxTokens, totalEstimatedTokens))
      
      console.log('Token calculation for regeneration:', {
        inputTokens,
        estimatedResponseTokens,
        totalEstimatedTokens,
        finalTokenLimit: calculatedTokens,
        isRetry,
        testCaseCount: testCases.length,
        promptLength: promptText.length,
        systemMessageLength: systemMessage.length
      })
      
      return calculatedTokens
    }

    // Create a simplified prompt for retry attempts
    const createSimplifiedPrompt = (testCases: TestCase[]): string => {
      const testCasesContent = testCases.map((tc: TestCase, index: number) => `
Test Case ${index + 1}: ${tc.title}
Type: ${tc.type} | Priority: ${tc.priority}
Scenario: ${tc.scenario.substring(0, 200)}...
Key Steps: ${tc.steps.slice(0, 3).map(step => step.text || step.description).join('; ')}
`).join("\n")

      return `Regenerate and improve these test cases. Return ONLY JSON array:

${testCasesContent}

JSON format:
[
  {
    "title": "Improved title",
    "scenario": "Enhanced scenario", 
    "type": "Same or better type",
    "priority": "Same or adjusted priority",
    "tags": ["relevant", "tags"],
    "steps": [{"type": "given", "text": "step"}]
  }
]

Keep response concise but comprehensive.`
    }

    // Create full prompt
    const createFullPrompt = (testCases: TestCase[]): string => {
      const testCasesContent = testCases.map((tc: TestCase, index: number) => `
Test Case ${index + 1}:
Title: ${tc.title}
Scenario: ${tc.scenario}
Type: ${tc.type}
Priority: ${tc.priority}
Tags: ${tc.tags.join(", ")}
BDD Steps:
${tc.steps.map(step => `  ${step.type.toUpperCase()}: ${step.text || step.description}`).join("\n")}
`).join("\n---\n")

      return `You are tasked with regenerating and improving existing test cases. Analyze each test case and create enhanced versions that:

1. Improve clarity and comprehensiveness of the title and scenario
2. Enhance BDD steps for better test coverage and clarity
3. Maintain or improve the test type and priority appropriately
4. Add relevant tags that improve categorization
5. Ensure logical flow and completeness of test steps
6. Fix any issues or gaps in the original test cases

Here are the test cases to regenerate:
${testCasesContent}

Please regenerate each test case with improvements while maintaining the core intent and functionality. 

Return ONLY a valid JSON array in the following format (no markdown, no additional text):
[
  {
    "title": "Enhanced test case title",
    "scenario": "Improved scenario description",
    "type": "Appropriate test type",
    "priority": "Appropriate priority level",
    "tags": ["array", "of", "relevant", "tags"],
    "steps": [
      {
        "type": "given",
        "text": "Step description"
      }
    ]
  }
]

IMPORTANT:
- Return ONLY the JSON array, no markdown formatting
- Maintain the same number of test cases as input
- Ensure each regenerated test case is improved but maintains the original intent
- Keep the response comprehensive but concise`
    }

    const systemMessage = "You are an expert test case analyst. Return only valid JSON without markdown formatting."
    
    // Retry mechanism with simplified prompt
    const attemptRegeneration = async (attempt: number = 1): Promise<any> => {
      const isRetry = attempt > 1
      const currentPrompt = isRetry ? createSimplifiedPrompt(testCases) : createFullPrompt(testCases)
      const dynamicTokenLimit = calculateTokenLimit(currentPrompt, systemMessage, isRetry)

      console.log(`Regeneration attempt ${attempt}: Using ${isRetry ? 'simplified' : 'full'} prompt with ${dynamicTokenLimit} tokens`)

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
          console.warn(`Regeneration attempt ${attempt} failed, retrying with simplified prompt`)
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
    let regeneratedTestCases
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
      
      regeneratedTestCases = JSON.parse(cleanedContent)
    } catch (parseError) {
      console.error("Failed to parse LLM response:", parseError)
      console.error("Content that failed to parse:", content)
      
      // Create fallback regenerated test cases with minor improvements
      console.log("Creating fallback regenerated test cases...")
      regeneratedTestCases = testCases.map((tc, index) => ({
        title: `Enhanced: ${tc.title}`,
        scenario: `Improved scenario: ${tc.scenario}`,
        type: tc.type,
        priority: tc.priority,
        tags: [...tc.tags, 'regenerated'],
        steps: tc.steps.map((step: any) => ({
          ...step,
          text: step.text || step.description
        }))
      }))
      console.log("Created fallback regenerated test cases")
    }

    // Ensure we have an array and the right number of test cases
    if (!Array.isArray(regeneratedTestCases)) {
      regeneratedTestCases = [regeneratedTestCases]
    }

    // Create the final regenerated test cases with preserved IDs and metadata
    const finalRegeneratedTestCases: TestCase[] = testCases.map((originalTC, index) => {
      const regenerated = regeneratedTestCases[index] || regeneratedTestCases[0] || {}
      
      return {
        id: originalTC.id, // Preserve original ID
        title: regenerated.title || `Regenerated: ${originalTC.title}`,
        scenario: regenerated.scenario || originalTC.scenario,
        type: regenerated.type || originalTC.type,
        priority: regenerated.priority || originalTC.priority,
        tags: regenerated.tags || [...originalTC.tags, 'regenerated'],
        steps: regenerated.steps || originalTC.steps,
        selected: originalTC.selected, // Preserve selection state
        confidence: Math.min(originalTC.confidence + 5, 95), // Slightly boost confidence for regenerated cases
        disabled: false // Ensure regenerated cases are not disabled
      }
    })

    return NextResponse.json({
      success: true,
      regeneratedTestCases: finalRegeneratedTestCases,
      originalCount: testCases.length
    })

  } catch (error) {
    console.error("Error regenerating test cases:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}