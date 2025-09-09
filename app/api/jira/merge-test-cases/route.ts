import { NextRequest, NextResponse } from "next/server"
import { TestCase } from "@/lib/types"
import { customAIClient } from "@/lib/jira-mcp-utils"

export async function POST(request: NextRequest) {
  try {
    const { testCases } = await request.json()

    if (!testCases || !Array.isArray(testCases) || testCases.length < 2) {
      return NextResponse.json(
        { error: "At least 2 test cases are required for merging" },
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
      
      // Estimate tokens for merged test case (generous allocation)
      const tokensForMergedTestCase = isRetry ? 1500 : 2500
      
      const estimatedResponseTokens = baseResponseTokens + tokensForMergedTestCase
      
      // Add 75% buffer for safety (same as bug ticket generation)
      const bufferMultiplier = isRetry ? 1.5 : 1.75
      const totalEstimatedTokens = Math.ceil((inputTokens + estimatedResponseTokens) * bufferMultiplier)
      
      // Set generous bounds (same as bug ticket generation)
      const minTokens = isRetry ? 4000 : 8000
      const maxTokens = isRetry ? 16000 : 32000
      
      const calculatedTokens = Math.max(minTokens, Math.min(maxTokens, totalEstimatedTokens))
      
      console.log('Token calculation for merge (generous):', {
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
    const createSimplifiedPrompt = (testCases: TestCase[]): string => {
      const testCasesContent = testCases.map((tc: TestCase, index: number) => `
Test Case ${index + 1}: ${tc.title}
Type: ${tc.type} | Priority: ${tc.priority}
Key Steps: ${tc.steps.slice(0, 2).map(step => step.text || step.description).join('; ')}
`).join("\n")

      return `Merge these test cases into one concise test case. Return ONLY JSON:

${testCasesContent}

JSON format:
{
  "title": "Brief merged title",
  "scenario": "Concise combined scenario", 
  "type": "Best type",
  "priority": "Highest priority",
  "tags": ["key", "tags"],
  "steps": [{"type": "given", "text": "step"}]
}

Keep response brief and complete.`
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

      return `You are tasked with merging multiple test cases into a single, comprehensive test case. 

Here are the test cases to merge:
${testCasesContent}

Please create a unified test case that:
1. Combines the scenarios logically
2. Merges all relevant BDD steps in a coherent order
3. Uses the highest priority among all test cases
4. Combines all unique tags
5. Creates a comprehensive title that represents all merged scenarios
6. Maintains the BDD format (Given, When, Then, And)

Return ONLY a valid JSON object in the following format (no markdown, no additional text):
{
  "title": "Merged test case title",
  "scenario": "Combined scenario description",
  "type": "Most appropriate type from the merged cases",
  "priority": "Highest priority from all cases",
  "tags": ["array", "of", "unique", "tags"],
  "steps": [
    {
      "type": "given",
      "text": "Step description"
    }
  ]
}

IMPORTANT:
- Return ONLY the JSON object, no markdown formatting
- Ensure the merged test case is comprehensive, logical, and maintains the quality of the original test cases
- Keep the response concise but complete`
    }

    const systemMessage = "You are an expert test case analyst. Return only valid JSON without markdown formatting."
    
    // Retry mechanism with simplified prompt
    const attemptMerge = async (attempt: number = 1): Promise<any> => {
      const isRetry = attempt > 1
      const currentPrompt = isRetry ? createSimplifiedPrompt(testCases) : createFullPrompt(testCases)
      const dynamicTokenLimit = calculateTokenLimit(currentPrompt, systemMessage, isRetry)

      console.log(`Merge attempt ${attempt}: Using ${isRetry ? 'simplified' : 'full'} prompt with ${dynamicTokenLimit} tokens`)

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
          console.warn(`Merge attempt ${attempt} failed, retrying with simplified prompt`)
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
    let mergedTestCase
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
      
      mergedTestCase = JSON.parse(cleanedContent)
    } catch (parseError) {
      console.error("Failed to parse LLM response:", parseError)
      console.error("Content that failed to parse:", content)
      
      // Create fallback merged test case
      console.log("Creating fallback merged test case...")
      const allTags = [...new Set(testCases.flatMap(tc => tc.tags))]
      const highestPriority = testCases.reduce((highest, tc) => {
        const priorities = ['Critical', 'High', 'Medium', 'Normal', 'Low']
        const currentIndex = priorities.indexOf(tc.priority)
        const highestIndex = priorities.indexOf(highest)
        return currentIndex < highestIndex ? tc.priority : highest
      }, 'Low')

      mergedTestCase = {
        title: `Merged Test Case: ${testCases.map(tc => tc.title.substring(0, 30)).join(' + ')}`,
        scenario: `Combined test scenario covering: ${testCases.map(tc => tc.scenario.substring(0, 50)).join('; ')}`,
        type: testCases[0]?.type || "Functional",
        priority: highestPriority,
        tags: allTags.slice(0, 10), // Limit tags
        steps: testCases.flatMap(tc => tc.steps).slice(0, 8) // Limit steps
      }
      console.log("Created fallback merged test case")
    }

    // Calculate average confidence from merged test cases
    const averageConfidence = testCases.reduce((sum: number, tc: TestCase) => sum + tc.confidence, 0) / testCases.length

    // Create the final merged test case
    const finalMergedTestCase: TestCase = {
      id: `merged-${Date.now()}`,
      title: mergedTestCase.title,
      scenario: mergedTestCase.scenario,
      type: mergedTestCase.type,
      priority: mergedTestCase.priority,
      tags: mergedTestCase.tags || [],
      steps: mergedTestCase.steps || [],
      selected: true, // Auto-select the merged test case
      confidence: averageConfidence,
    }

    return NextResponse.json({
      success: true,
      mergedTestCase: finalMergedTestCase,
      originalCount: testCases.length
    })

  } catch (error) {
    console.error("Error merging test cases:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}