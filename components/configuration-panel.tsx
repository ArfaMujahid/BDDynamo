"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Settings, Eye, EyeOff, Server, User, Key, ExternalLink, Zap, Shield, Bell } from "lucide-react"

interface ConfigurationPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ConfigurationPanel({ open, onOpenChange }: ConfigurationPanelProps) {
  const [jiraConfig, setJiraConfig] = useState({
    host: "",
    username: "",
    apiToken: "",
  })
  const [aiConfig, setAiConfig] = useState({
    model: "gpt-4",
    temperature: 0.7,
    maxTokens: 2000,
    enableConfidenceScoring: true,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) {
      const savedJiraConfig = localStorage.getItem("jiraConfig")
      const savedAiConfig = localStorage.getItem("aiConfig")

      if (savedJiraConfig) {
        setJiraConfig(JSON.parse(savedJiraConfig))
      }
      if (savedAiConfig) {
        setAiConfig(JSON.parse(savedAiConfig))
      }
    }
  }, [open])

  const validateJiraConfig = () => {
    const newErrors: Record<string, string> = {}

    if (!jiraConfig.host.trim()) {
      newErrors.host = "JIRA host is required"
    }
    if (!jiraConfig.username.trim()) {
      newErrors.username = "Username/email is required"
    }
    if (!jiraConfig.apiToken.trim()) {
      newErrors.apiToken = "API token is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = () => {
    if (validateJiraConfig()) {
      localStorage.setItem("jiraConfig", JSON.stringify(jiraConfig))
      localStorage.setItem("aiConfig", JSON.stringify(aiConfig))
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] bg-slate-900/95 backdrop-blur-xl border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Settings className="h-5 w-5 text-blue-400" />
            Configuration
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="jira" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-white/10">
            <TabsTrigger value="jira" className="data-[state=active]:bg-blue-500/20">
              <Server className="h-4 w-4 mr-2" />
              JIRA
            </TabsTrigger>
            <TabsTrigger value="ai" className="data-[state=active]:bg-purple-500/20">
              <Zap className="h-4 w-4 mr-2" />
              AI Settings
            </TabsTrigger>
            <TabsTrigger value="notifications" className="data-[state=active]:bg-green-500/20">
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </TabsTrigger>
          </TabsList>

          <TabsContent value="jira" className="space-y-6 mt-6">
            <Alert className="bg-blue-500/10 border-blue-500/20">
              <Shield className="h-4 w-4 text-blue-400" />
              <AlertDescription className="text-slate-300">
                Configure your JIRA connection to enable ticket analysis and automated test case creation.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="host" className="text-slate-300">
                  JIRA Host
                </Label>
                <div className="relative">
                  <Server className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="host"
                    placeholder="yourcompany.atlassian.net"
                    value={jiraConfig.host}
                    onChange={(e) => setJiraConfig((prev) => ({ ...prev, host: e.target.value }))}
                    className={`pl-10 bg-white/10 border-white/20 text-white ${errors.host ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.host && <p className="text-sm text-red-400">{errors.host}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="username" className="text-slate-300">
                  Username/Email
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="username"
                    type="email"
                    placeholder="your.email@company.com"
                    value={jiraConfig.username}
                    onChange={(e) => setJiraConfig((prev) => ({ ...prev, username: e.target.value }))}
                    className={`pl-10 bg-white/10 border-white/20 text-white ${errors.username ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.username && <p className="text-sm text-red-400">{errors.username}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="apiToken" className="text-slate-300">
                  API Token
                </Label>
                <div className="relative">
                  <Key className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="apiToken"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your JIRA API token"
                    value={jiraConfig.apiToken}
                    onChange={(e) => setJiraConfig((prev) => ({ ...prev, apiToken: e.target.value }))}
                    className={`pl-10 pr-10 bg-white/10 border-white/20 text-white ${errors.apiToken ? "border-red-500" : ""}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1 h-8 w-8 p-0 text-slate-400 hover:text-white"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {errors.apiToken && <p className="text-sm text-red-400">{errors.apiToken}</p>}
                <p className="text-sm text-slate-400">
                  Generate an API token from your{" "}
                  <a
                    href="https://id.atlassian.com/manage-profile/security/api-tokens"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    Atlassian Account Settings
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="space-y-6 mt-6">
            <Alert className="bg-purple-500/10 border-purple-500/20">
              <Zap className="h-4 w-4 text-purple-400" />
              <AlertDescription className="text-slate-300">
                Fine-tune AI behavior for optimal test case generation and confidence scoring.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-300">AI Model</Label>
                <select
                  value={aiConfig.model}
                  onChange={(e) => setAiConfig((prev) => ({ ...prev, model: e.target.value }))}
                  className="w-full p-3 bg-white/10 border border-white/20 rounded-md text-white"
                >
                  <option value="gpt-4">GPT-4 (Recommended)</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                  <option value="claude-3">Claude 3</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Creativity Level</Label>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-slate-400">Conservative</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={aiConfig.temperature}
                    onChange={(e) =>
                      setAiConfig((prev) => ({ ...prev, temperature: Number.parseFloat(e.target.value) }))
                    }
                    className="flex-1"
                  />
                  <span className="text-sm text-slate-400">Creative</span>
                  <span className="text-sm text-white font-medium w-8">{aiConfig.temperature}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Max Response Length</Label>
                <Input
                  type="number"
                  value={aiConfig.maxTokens}
                  onChange={(e) => setAiConfig((prev) => ({ ...prev, maxTokens: Number.parseInt(e.target.value) }))}
                  className="bg-white/10 border-white/20 text-white"
                  min="500"
                  max="4000"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <Label className="text-slate-300">Enable Confidence Scoring</Label>
                  <p className="text-sm text-slate-400">AI will provide confidence scores for generated test cases</p>
                </div>
                <Switch
                  checked={aiConfig.enableConfidenceScoring}
                  onCheckedChange={(checked) => setAiConfig((prev) => ({ ...prev, enableConfidenceScoring: checked }))}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6 mt-6">
            <Alert className="bg-green-500/10 border-green-500/20">
              <Bell className="h-4 w-4 text-green-400" />
              <AlertDescription className="text-slate-300">
                Configure notifications for test case generation and ticket creation events.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <Label className="text-slate-300">Email Notifications</Label>
                  <p className="text-sm text-slate-400">Receive email updates when test cases are generated</p>
                </div>
                <Switch />
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <Label className="text-slate-300">Slack Integration</Label>
                  <p className="text-sm text-slate-400">Send notifications to Slack channels</p>
                </div>
                <Switch />
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <Label className="text-slate-300">Browser Notifications</Label>
                  <p className="text-sm text-slate-400">Show desktop notifications for important events</p>
                </div>
                <Switch />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-white/20 text-white hover:bg-white/10"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
          >
            Save Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
