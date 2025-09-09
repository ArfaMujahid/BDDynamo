/**
 * LLM Configuration Utility
 * Provides centralized access to the selected LLM model throughout the application
 */

export interface LLMModel {
  id: string
  name: string
  provider: string
}

/**
 * Get the currently selected LLM model from localStorage
 */
export function getSelectedLLMModel(): string | null {
  if (typeof window === 'undefined') {
    return null // Server-side rendering
  }
  
  return localStorage.getItem('selectedLLMModel')
}

/**
 * Set the selected LLM model in localStorage
 */
export function setSelectedLLMModel(modelId: string): void {
  if (typeof window === 'undefined') {
    return // Server-side rendering
  }
  
  localStorage.setItem('selectedLLMModel', modelId)
}

/**
 * Get the selected LLM model for API requests
 * This function can be used in API routes and client-side code
 */
export async function getSelectedLLMForAPI(): Promise<string | null> {
  // Try to get from environment first (server-side)
  if (process.env.SELECTED_LLM_MODEL) {
    return process.env.SELECTED_LLM_MODEL.replace(/"/g, '')
  }
  
  // Fallback to localStorage (client-side)
  return getSelectedLLMModel()
}

/**
 * Get Langfuse configuration for API requests
 */
export async function getLangfuseConfig(): Promise<{ apiUrl: string; apiKey: string } | null> {
  try {
    const response = await fetch('/api/langfuse/config')
    if (response.ok) {
      const data = await response.json()
      if (data.apiUrl && data.apiKey) {
        return {
          apiUrl: data.apiUrl,
          apiKey: data.apiKey
        }
      }
    }
  } catch (error) {
    console.error('Error fetching Langfuse config:', error)
  }
  
  return null
}

/**
 * Make an API request to the selected LLM through Langfuse
 */
export async function makeLLMRequest(
  prompt: string,
  options: {
    temperature?: number
    maxTokens?: number
    systemPrompt?: string
  } = {}
): Promise<string> {
  const config = await getLangfuseConfig()
  const selectedModel = await getSelectedLLMForAPI()
  
  if (!config || !selectedModel) {
    throw new Error('LLM configuration not found. Please configure Langfuse and select a model.')
  }
  
  const { temperature = 0.7, maxTokens = 2000, systemPrompt } = options
  
  const messages = []
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt })
  }
  messages.push({ role: 'user', content: prompt })
  
  const response = await fetch(`${config.apiUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: selectedModel,
      messages,
      temperature,
      max_tokens: maxTokens
    })
  })
  
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`LLM API request failed: ${response.status} ${errorText}`)
  }
  
  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

/**
 * Check if LLM is properly configured
 */
export async function isLLMConfigured(): Promise<boolean> {
  const config = await getLangfuseConfig()
  const selectedModel = await getSelectedLLMForAPI()
  
  return !!(config && selectedModel)
}