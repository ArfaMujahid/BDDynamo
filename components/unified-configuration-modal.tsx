"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  Settings, 
  Eye, 
  EyeOff, 
  Server, 
  User, 
  Key, 
  ExternalLink, 
  CheckCircle, 
  XCircle, 
  Loader2,
  AlertTriangle,
  Database,
  Zap
} from "lucide-react"

interface UnifiedConfigurationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfigurationComplete?: () => void
}

interface JiraConfig {
  host: string
  username: string
  apiToken: string
}

interface LangfuseConfig {
  apiUrl: string
  apiKey: string
}

interface ConnectionStatus {
  status: 'idle' | 'testing' | 'success' | 'error'
  message?: string
}

interface LLMModel {
  id: string
  name: string
  provider: string
}

export function UnifiedConfigurationModal({ 
  open, 
  onOpenChange, 
  onConfigurationComplete 
}: UnifiedConfigurationModalProps) {
  // Form state
  const [jiraConfig, setJiraConfig] = useState<JiraConfig>({
    host: "",
    username: "",
    apiToken: "",
  })
  
  const [langfuseConfig, setLangfuseConfig] = useState<LangfuseConfig>({
    apiUrl: "",
    apiKey: "",
  })

  // UI state
  const [showJiraPassword, setShowJiraPassword] = useState(false)
  const [showLangfuseSecret, setShowLangfuseSecret] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  // Connection status
  const [jiraStatus, setJiraStatus] = useState<ConnectionStatus>({ status: 'idle' })
  const [langfuseStatus, setLangfuseStatus] = useState<ConnectionStatus>({ status: 'idle' })
  
  // LLM models
  const [availableModels, setAvailableModels] = useState<LLMModel[]>([])
  const [selectedModel, setSelectedModel] = useState<string>("")
  
  // Load saved configuration on modal open
  useEffect(() => {
    if (open) {
      loadSavedConfiguration()
    }
  }, [open])

  const loadSavedConfiguration = async () => {
    try {
      // Load JIRA config from API
      const jiraResponse = await fetch('/api/jira/config')
      if (jiraResponse.ok) {
        const jiraData = await jiraResponse.json()
        setJiraConfig(prev => ({
          ...prev,
          host: jiraData.jiraHost || "",
          username: jiraData.jiraUsername || "",
          // Don't pre-populate API token for security, but indicate if it exists
          apiToken: jiraData.jiraApiToken ? "••••••••••••••••" : ""
        }))
        
        // If credentials exist, automatically set status to success
        if (jiraData.jiraHost && jiraData.jiraUsername && jiraData.jiraApiToken) {
          setJiraStatus({ status: 'success', message: 'JIRA credentials loaded from configuration file' })
        }
      }

      // Load Langfuse config from API
      const langfuseResponse = await fetch('/api/langfuse/config')
      if (langfuseResponse.ok) {
        const langfuseData = await langfuseResponse.json()
        setLangfuseConfig({
          apiUrl: langfuseData.apiUrl || "",
          // Don't pre-populate API key for security, but indicate if it exists
          apiKey: langfuseData.apiKey ? "••••••••••••••••" : ""
        })
        
        // If credentials exist, automatically set status to success and fetch models
        if (langfuseData.apiUrl && langfuseData.apiKey) {
          setLangfuseStatus({ status: 'success', message: 'Langfuse credentials loaded from configuration file' })
          
          // Fetch real models from Langfuse API
          try {
            const testResponse = await fetch('/api/langfuse/test-connection', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                apiUrl: langfuseData.apiUrl,
                apiKey: langfuseData.apiKey
              }),
            })
            
            const testResult = await testResponse.json()
            if (testResult.success && testResult.models) {
              setAvailableModels(testResult.models)
            } else {
              // Fallback to mock models if API doesn't return models
              const mockModels: LLMModel[] = [
                { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI" },
                { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "OpenAI" },
                { id: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet", provider: "Anthropic" },
                { id: "claude-3-haiku", name: "Claude 3 Haiku", provider: "Anthropic" },
                { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", provider: "Google" },
                { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", provider: "Google" }
              ]
              setAvailableModels(mockModels)
            }
          } catch (error) {
            console.error('Error fetching models on load:', error)
            // Fallback to mock models on error
            const mockModels: LLMModel[] = [
              { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI" },
              { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "OpenAI" },
              { id: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet", provider: "Anthropic" },
              { id: "claude-3-haiku", name: "Claude 3 Haiku", provider: "Anthropic" },
              { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", provider: "Google" },
              { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", provider: "Google" }
            ]
            setAvailableModels(mockModels)
          }
        }
      }

      // Load selected model from localStorage first, then from server config
      const savedModel = localStorage.getItem("selectedLLMModel")
      if (savedModel) {
        setSelectedModel(savedModel)
      } else {
        // Try to load from Langfuse config if not in localStorage
        try {
          const langfuseResponse = await fetch('/api/langfuse/config')
          if (langfuseResponse.ok) {
            const langfuseData = await langfuseResponse.json()
            if (langfuseData.selectedModel) {
              setSelectedModel(langfuseData.selectedModel)
              // Also save to localStorage for future use
              localStorage.setItem("selectedLLMModel", langfuseData.selectedModel)
            }
          }
        } catch (error) {
          console.error('Error loading selected model from server:', error)
        }
      }
    } catch (error) {
      console.error("Error loading saved configuration:", error)
    }
  }

  const validateJiraConfig = () => {
    const newErrors: Record<string, string> = {}

    if (!jiraConfig.host.trim()) {
      newErrors.jiraHost = "JIRA host is required"
    } else if (!jiraConfig.host.includes(".atlassian.net") && !jiraConfig.host.includes("jira")) {
      newErrors.jiraHost = "Please enter a valid JIRA host"
    }

    if (!jiraConfig.username.trim()) {
      newErrors.jiraUsername = "Username/email is required"
    } else if (!jiraConfig.username.includes("@")) {
      newErrors.jiraUsername = "Please enter a valid email address"
    }

    if (!jiraConfig.apiToken.trim()) {
      newErrors.jiraApiToken = "API token is required"
    }

    return newErrors
  }

  const validateLangfuseConfig = () => {
    const newErrors: Record<string, string> = {}

    if (!langfuseConfig.apiUrl.trim()) {
      newErrors.langfuseApiUrl = "API URL is required"
    } else if (!langfuseConfig.apiUrl.startsWith('http')) {
      newErrors.langfuseApiUrl = "Please enter a valid URL"
    }

    if (!langfuseConfig.apiKey.trim()) {
      newErrors.langfuseApiKey = "API key is required"
    }

    return newErrors
  }

  const testJiraConnection = async () => {
    const validationErrors = validateJiraConfig()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(prev => ({ ...prev, ...validationErrors }))
      return
    }

    setJiraStatus({ status: 'testing', message: 'Testing JIRA connection...' })
    
    try {
      const response = await fetch('/api/jira/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          host: jiraConfig.host,
          username: jiraConfig.username,
          apiToken: jiraConfig.apiToken,
        }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        setJiraStatus({ 
          status: 'success', 
          message: result.message || 'JIRA connection successful!' 
        })
        // Clear any previous errors
        setErrors(prev => {
          const newErrors = { ...prev }
          delete newErrors.jiraHost
          delete newErrors.jiraUsername
          delete newErrors.jiraApiToken
          return newErrors
        })
      } else {
        setJiraStatus({ 
          status: 'error', 
          message: result.error || 'Failed to connect to JIRA' 
        })
      }
    } catch (error) {
      setJiraStatus({ 
        status: 'error', 
        message: 'Network error. Please check your connection.' 
      })
    }
  }

  const testLangfuseConnection = async () => {
    const validationErrors = validateLangfuseConfig()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(prev => ({ ...prev, ...validationErrors }))
      return
    }

    setLangfuseStatus({ status: 'testing', message: 'Testing Langfuse connection...' })
    
    try {
      const response = await fetch('/api/langfuse/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(langfuseConfig),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        setLangfuseStatus({ 
          status: 'success', 
          message: result.message || 'Langfuse connection successful!' 
        })
        
        // Fetch available models
        if (result.models && result.models.length > 0) {
          setAvailableModels(result.models)
          if (!selectedModel && result.models.length > 0) {
            setSelectedModel(result.models[0].id)
          }
        }
        
        // Clear any previous errors
        setErrors(prev => {
          const newErrors = { ...prev }
          delete newErrors.langfuseApiUrl
          delete newErrors.langfuseApiKey
          return newErrors
        })
      } else {
        setLangfuseStatus({ 
          status: 'error', 
          message: result.error || 'Failed to connect to Langfuse' 
        })
      }
    } catch (error) {
      setLangfuseStatus({ 
        status: 'error', 
        message: 'Network error. Please check your connection.' 
      })
    }
  }

  const handleSave = async () => {
    // Skip validation if credentials are already loaded from file (masked)
    const isJiraPreloaded = jiraConfig.apiToken === "••••••••••••••••"
    const isLangfusePreloaded = langfuseConfig.apiKey === "••••••••••••••••"
    
    // Only validate if credentials are not pre-loaded
    const jiraErrors = isJiraPreloaded ? {} : validateJiraConfig()
    const langfuseErrors = isLangfusePreloaded ? {} : validateLangfuseConfig()
    const allErrors = { ...jiraErrors, ...langfuseErrors }

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors)
      return
    }

    // Check if connections have been tested successfully
    if (jiraStatus.status !== 'success') {
      setErrors(prev => ({ ...prev, jiraConnection: 'Please test JIRA connection first' }))
      return
    }

    if (langfuseStatus.status !== 'success') {
      setErrors(prev => ({ ...prev, langfuseConnection: 'Please test Langfuse connection first' }))
      return
    }

    if (!selectedModel) {
      setErrors(prev => ({ ...prev, selectedModel: 'Please select an LLM model' }))
      return
    }

    try {
      // Only save JIRA configuration if it's not pre-loaded
      if (!isJiraPreloaded) {
        const jiraResponse = await fetch('/api/jira/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            jiraHost: jiraConfig.host,
            jiraUsername: jiraConfig.username,
            jiraApiToken: jiraConfig.apiToken,
          }),
        })

        if (!jiraResponse.ok) {
          throw new Error('Failed to save JIRA configuration')
        }
      }

      // Only save Langfuse configuration if it's not pre-loaded
      if (!isLangfusePreloaded) {
        const langfuseResponse = await fetch('/api/langfuse/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            apiUrl: langfuseConfig.apiUrl,
            apiKey: langfuseConfig.apiKey,
            selectedModel,
          }),
        })

        if (!langfuseResponse.ok) {
          throw new Error('Failed to save Langfuse configuration')
        }
      }

      // Always save selected model to localStorage
      localStorage.setItem("selectedLLMModel", selectedModel)

      // Configuration saved successfully
      onOpenChange(false)
      if (onConfigurationComplete) {
        onConfigurationComplete()
      }
    } catch (error) {
      console.error('Error saving configuration:', error)
      setErrors(prev => ({
        ...prev,
        save: error instanceof Error ? error.message : 'Failed to save configuration'
      }))
    }
  }

  const handleInputChange = (section: 'jira' | 'langfuse', field: string, value: string) => {
    if (section === 'jira') {
      setJiraConfig(prev => ({ ...prev, [field]: value }))
      // Clear related errors
      if (errors[`jira${field.charAt(0).toUpperCase() + field.slice(1)}`]) {
        setErrors(prev => ({ 
          ...prev, 
          [`jira${field.charAt(0).toUpperCase() + field.slice(1)}`]: "" 
        }))
      }
      // Reset connection status when config changes
      if (jiraStatus.status !== 'idle') {
        setJiraStatus({ status: 'idle' })
      }
    } else {
      setLangfuseConfig(prev => ({ ...prev, [field]: value }))
      // Clear related errors
      if (errors[`langfuse${field.charAt(0).toUpperCase() + field.slice(1)}`]) {
        setErrors(prev => ({ 
          ...prev, 
          [`langfuse${field.charAt(0).toUpperCase() + field.slice(1)}`]: "" 
        }))
      }
      // Reset connection status when config changes
      if (langfuseStatus.status !== 'idle') {
        setLangfuseStatus({ status: 'idle' })
        setAvailableModels([])
        setSelectedModel("")
      }
    }
  }

  const isConfigurationComplete = () => {
    return jiraStatus.status === 'success' && 
           langfuseStatus.status === 'success' && 
           selectedModel !== ""
  }

  const getStatusIcon = (status: ConnectionStatus) => {
    switch (status.status) {
      case 'testing':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }

  const getStatusColor = (status: ConnectionStatus) => {
    switch (status.status) {
      case 'testing':
        return 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20'
      case 'success':
        return 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/20'
      case 'error':
        return 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20'
      default:
        return 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/20'
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Settings className="h-5 w-5 text-blue-600" />
            Configure Tool Integration
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Configuration Status Alert */}
          {!isConfigurationComplete() && (
            <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-amber-800 dark:text-amber-200">
                Complete both JIRA and Langfuse configuration and test connections to enable tool functionality.
              </AlertDescription>
            </Alert>
          )}

          {/* Save Error Alert */}
          {errors.save && (
            <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
              <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              <AlertDescription className="text-red-800 dark:text-red-200">
                {errors.save}
              </AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="jira" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-slate-100 dark:bg-slate-700">
              <TabsTrigger value="jira" className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-600">
                <Server className="h-4 w-4 mr-2" />
                JIRA Configuration
              </TabsTrigger>
              <TabsTrigger value="langfuse" className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-600">
                <Database className="h-4 w-4 mr-2" />
                Langfuse
              </TabsTrigger>
            </TabsList>

            {/* JIRA Configuration Tab */}
            <TabsContent value="jira" className="space-y-6 mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      JIRA Credentials
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Configure your JIRA connection for ticket analysis and creation
                    </p>
                  </div>
                  <Badge variant={jiraStatus.status === 'success' ? 'default' : 'secondary'}>
                    {jiraStatus.status === 'success' ? 'Connected' : 'Not Connected'}
                  </Badge>
                </div>

                <Separator />

                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="jira-host" className="text-slate-700 dark:text-slate-300">
                      JIRA Host
                    </Label>
                    <div className="relative">
                      <Server className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="jira-host"
                        placeholder="e.g., yourcompany.atlassian.net"
                        value={jiraConfig.host}
                        onChange={(e) => handleInputChange('jira', 'host', e.target.value)}
                        className={`pl-10 ${errors.jiraHost ? "border-red-500" : ""}`}
                      />
                    </div>
                    {errors.jiraHost && (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors.jiraHost}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="jira-username" className="text-slate-700 dark:text-slate-300">
                      Username/Email
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="jira-username"
                        type="email"
                        placeholder="your.email@company.com"
                        value={jiraConfig.username}
                        onChange={(e) => handleInputChange('jira', 'username', e.target.value)}
                        className={`pl-10 ${errors.jiraUsername ? "border-red-500" : ""}`}
                      />
                    </div>
                    {errors.jiraUsername && (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors.jiraUsername}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="jira-token" className="text-slate-700 dark:text-slate-300">
                      API Token
                    </Label>
                    <div className="relative">
                      <Key className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="jira-token"
                        type={showJiraPassword ? "text" : "password"}
                        placeholder="Enter your JIRA API token"
                        value={jiraConfig.apiToken}
                        onChange={(e) => handleInputChange('jira', 'apiToken', e.target.value)}
                        className={`pl-10 pr-10 ${errors.jiraApiToken ? "border-red-500" : ""}`}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1 h-8 w-8 p-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        onClick={() => setShowJiraPassword(!showJiraPassword)}
                      >
                        {showJiraPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    {errors.jiraApiToken && (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors.jiraApiToken}</p>
                    )}
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Generate an API token from your{" "}
                      <a
                        href="https://id.atlassian.com/manage-profile/security/api-tokens"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        Atlassian Account Settings
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </p>
                  </div>
                </div>

                {/* JIRA Connection Test */}
                <div className="space-y-3">
                  <Button
                    onClick={testJiraConnection}
                    disabled={jiraStatus.status === 'testing'}
                    className="w-full"
                    variant={jiraStatus.status === 'success' ? 'default' : 'outline'}
                  >
                    {jiraStatus.status === 'testing' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {jiraStatus.status === 'success' ? 'Connection Verified' : 'Test JIRA Connection'}
                  </Button>

                  {jiraStatus.message && (
                    <Alert className={getStatusColor(jiraStatus)}>
                      {getStatusIcon(jiraStatus)}
                      <AlertDescription className={
                        jiraStatus.status === 'success' ? 'text-green-800 dark:text-green-200' :
                        jiraStatus.status === 'error' ? 'text-red-800 dark:text-red-200' :
                        'text-blue-800 dark:text-blue-200'
                      }>
                        {jiraStatus.message}
                      </AlertDescription>
                    </Alert>
                  )}

                  {errors.jiraConnection && (
                    <p className="text-sm text-red-600 dark:text-red-400">{errors.jiraConnection}</p>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* Langfuse Configuration Tab */}
            <TabsContent value="langfuse" className="space-y-6 mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Langfuse Credentials
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Configure Langfuse for LLM model access and observability
                    </p>
                  </div>
                  <Badge variant={langfuseStatus.status === 'success' ? 'default' : 'secondary'}>
                    {langfuseStatus.status === 'success' ? 'Connected' : 'Not Connected'}
                  </Badge>
                </div>

                <Separator />

                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="langfuse-url" className="text-slate-700 dark:text-slate-300">
                      Langfuse Host URL
                    </Label>
                    <div className="relative">
                      <Server className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="langfuse-url"
                        placeholder="https://cloud.langfuse.com"
                        value={langfuseConfig.apiUrl}
                        onChange={(e) => handleInputChange('langfuse', 'apiUrl', e.target.value)}
                        className={`pl-10 ${errors.langfuseApiUrl ? "border-red-500" : ""}`}
                      />
                    </div>
                    {errors.langfuseApiUrl && (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors.langfuseApiUrl}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="langfuse-key" className="text-slate-700 dark:text-slate-300">
                      Langfuse API Key
                    </Label>
                    <div className="relative">
                      <Key className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="langfuse-key"
                        type={showLangfuseSecret ? "text" : "password"}
                        placeholder="sk-lf-..."
                        value={langfuseConfig.apiKey}
                        onChange={(e) => handleInputChange('langfuse', 'apiKey', e.target.value)}
                        className={`pl-10 pr-10 ${errors.langfuseApiKey ? "border-red-500" : ""}`}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1 h-8 w-8 p-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        onClick={() => setShowLangfuseSecret(!showLangfuseSecret)}
                      >
                        {showLangfuseSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    {errors.langfuseApiKey && (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors.langfuseApiKey}</p>
                    )}
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      This should be your combined Langfuse API key (secret:public format)
                    </p>
                  </div>
                </div>

                {/* Langfuse Connection Test */}
                <div className="space-y-3">
                  <Button
                    onClick={testLangfuseConnection}
                    disabled={langfuseStatus.status === 'testing'}
                    className="w-full"
                    variant={langfuseStatus.status === 'success' ? 'default' : 'outline'}
                  >
                    {langfuseStatus.status === 'testing' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {langfuseStatus.status === 'success' ? 'Connection Verified' : 'Test Langfuse Connection'}
                  </Button>

                  {langfuseStatus.message && (
                    <Alert className={getStatusColor(langfuseStatus)}>
                      {getStatusIcon(langfuseStatus)}
                      <AlertDescription className={
                        langfuseStatus.status === 'success' ? 'text-green-800 dark:text-green-200' :
                        langfuseStatus.status === 'error' ? 'text-red-800 dark:text-red-200' :
                        'text-blue-800 dark:text-blue-200'
                      }>
                        {langfuseStatus.message}
                      </AlertDescription>
                    </Alert>
                  )}

                  {errors.langfuseConnection && (
                    <p className="text-sm text-red-600 dark:text-red-400">{errors.langfuseConnection}</p>
                  )}
                </div>

                {/* LLM Model Selection */}
                {availableModels.length > 0 && (
                  <div className="space-y-3">
                    <Separator />
                    <div className="space-y-2">
                      <Label className="text-slate-700 dark:text-slate-300">
                        <Zap className="inline h-4 w-4 mr-1" />
                        Select LLM Model
                      </Label>
                      <Select value={selectedModel} onValueChange={setSelectedModel}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Choose an LLM model" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableModels.map((model) => (
                            <SelectItem key={model.id} value={model.id}>
                              <div className="flex items-center gap-2">
                                <span>{model.name}</span>
                                <Badge variant="outline" className="text-xs">
                                  {model.provider}
                                </Badge>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.selectedModel && (
                        <p className="text-sm text-red-600 dark:text-red-400">{errors.selectedModel}</p>
                      )}
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        This model will be used for test
case generation and analysis
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>

          {/* Configuration Summary */}
          {isConfigurationComplete() && (
            <Alert className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/20">
              <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                <p className="font-medium mb-2">Configuration Complete!</p>
                <ul className="text-sm space-y-1 list-disc list-inside">
                  <li>JIRA connection established</li>
                  <li>Langfuse integration configured</li>
                  <li>LLM model selected: {availableModels.find(m => m.id === selectedModel)?.name}</li>
                  <li>Ready for automated test case generation</li>
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isConfigurationComplete()}
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Save Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}