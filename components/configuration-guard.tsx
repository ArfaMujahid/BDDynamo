"use client"

import { useState, useEffect } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { UnifiedConfigurationModal } from "@/components/unified-configuration-modal"
import { 
  Settings, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Loader2,
  Shield,
  Lock
} from "lucide-react"

interface ConfigurationGuardProps {
  children: React.ReactNode
}

interface ConfigurationStatus {
  jiraConfigured: boolean
  langfuseConfigured: boolean
  isLoading: boolean
  error?: string
}

export function ConfigurationGuard({ children }: ConfigurationGuardProps) {
  const [configStatus, setConfigStatus] = useState<ConfigurationStatus>({
    jiraConfigured: false,
    langfuseConfigured: false,
    isLoading: true
  })
  const [showConfigModal, setShowConfigModal] = useState(false)

  useEffect(() => {
    checkConfiguration()
  }, [])

  const checkConfiguration = async () => {
    setConfigStatus(prev => ({ ...prev, isLoading: true, error: undefined }))
    
    try {
      // Check JIRA configuration from .env.local file
      const jiraResponse = await fetch('/api/jira/config')
      const jiraData = await jiraResponse.json()
      const jiraConfigured = !!(jiraData.jiraHost && jiraData.jiraUsername && jiraData.jiraApiToken)

      // Check Langfuse configuration from .env.local file
      const langfuseResponse = await fetch('/api/langfuse/config')
      const langfuseData = await langfuseResponse.json()
      const langfuseConfigured = !!(langfuseData.apiUrl && langfuseData.apiKey)

      // Check if model is selected (can be stored in localStorage or env)
      const savedModel = localStorage.getItem("selectedLLMModel") || langfuseData.selectedModel
      const modelSelected = !!savedModel

      setConfigStatus({
        jiraConfigured,
        langfuseConfigured: langfuseConfigured && modelSelected,
        isLoading: false
      })
    } catch (error) {
      console.error('Error checking configuration:', error)
      setConfigStatus({
        jiraConfigured: false,
        langfuseConfigured: false,
        isLoading: false,
        error: 'Failed to check configuration status'
      })
    }
  }

  const handleConfigurationComplete = () => {
    // Refresh configuration status after modal closes
    setTimeout(() => {
      checkConfiguration()
    }, 500)
  }

  const isFullyConfigured = configStatus.jiraConfigured && configStatus.langfuseConfigured

  if (configStatus.isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-orange-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Checking configuration...</span>
        </div>
      </div>
    )
  }

  if (!isFullyConfigured) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-orange-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 bg-amber-100 dark:bg-amber-900/20 rounded-full w-fit">
              <Shield className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Configuration Required
            </CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-400">
              Complete the tool integration setup to access all features
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {configStatus.error && (
              <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
                <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                <AlertDescription className="text-red-800 dark:text-red-200">
                  {configStatus.error}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Configuration Status
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {configStatus.jiraConfigured ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        JIRA Integration
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        Ticket analysis and creation
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    configStatus.jiraConfigured 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                  }`}>
                    {configStatus.jiraConfigured ? 'Configured' : 'Required'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {configStatus.langfuseConfigured ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        Langfuse Integration
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        LLM model access and observability
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    configStatus.langfuseConfigured
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                  }`}>
                    {configStatus.langfuseConfigured ? 'Configured' : 'Required'}
                  </span>
                </div>
              </div>
            </div>

            <Alert className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
              <AlertTriangle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <AlertDescription className="text-blue-800 dark:text-blue-200">
                <p className="font-medium mb-2">Setup Required</p>
                <p className="text-sm">
                  Both JIRA and Langfuse integrations must be configured and tested before you can access the tool functionality.
                  This ensures secure connections and proper authentication.
                </p>
              </AlertDescription>
            </Alert>

            <div className="flex gap-3">
              <Button
                onClick={() => setShowConfigModal(true)}
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
              >
                <Settings className="mr-2 h-4 w-4" />
                Configure Integration
              </Button>
              <Button
                variant="outline"
                onClick={checkConfiguration}
                className="border-slate-300 dark:border-slate-600"
              >
                <Loader2 className="mr-2 h-4 w-4" />
                Refresh Status
              </Button>
            </div>

            <div className="text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Need help? Check the{" "}
                <a 
                  href="/docs/configuration" 
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  configuration guide
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        <UnifiedConfigurationModal
          open={showConfigModal}
          onOpenChange={setShowConfigModal}
          onConfigurationComplete={handleConfigurationComplete}
        />
      </div>
    )
  }

  // Configuration is complete, render the protected content
  return <>{children}</>
}