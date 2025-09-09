"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Settings, Eye, EyeOff, Server, User, Key, ExternalLink, Info } from "lucide-react"

interface ConfigurationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ConfigurationModal({ open, onOpenChange }: ConfigurationModalProps) {
  const [formData, setFormData] = useState({
    host: "",
    username: "",
    apiToken: "",
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) {
      const savedConfig = localStorage.getItem("jiraConfig")
      if (savedConfig) {
        try {
          setFormData(JSON.parse(savedConfig))
        } catch (error) {
          console.error("Error parsing saved config:", error)
        }
      }
    }
  }, [open])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.host.trim()) {
      newErrors.host = "JIRA host is required"
    } else if (!formData.host.includes(".atlassian.net") && !formData.host.includes("jira")) {
      newErrors.host = "Please enter a valid JIRA host"
    }

    if (!formData.username.trim()) {
      newErrors.username = "Username/email is required"
    } else if (!formData.username.includes("@")) {
      newErrors.username = "Please enter a valid email address"
    }

    if (!formData.apiToken.trim()) {
      newErrors.apiToken = "API token is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = () => {
    if (validateForm()) {
      localStorage.setItem("jiraConfig", JSON.stringify(formData))
      onOpenChange(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Settings className="h-5 w-5 text-blue-600" />
            JIRA Configuration
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <Alert className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
            <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertDescription className="text-blue-800 dark:text-blue-200">
              Configure your JIRA connection settings to enable ticket analysis and automated test case creation.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="host" className="text-slate-700 dark:text-slate-300">
                JIRA Host
              </Label>
              <div className="relative">
                <Server className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  id="host"
                  placeholder="e.g., yourcompany.atlassian.net"
                  value={formData.host}
                  onChange={(e) => handleInputChange("host", e.target.value)}
                  className={`pl-10 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 ${errors.host ? "border-red-500" : ""}`}
                />
              </div>
              {errors.host && <p className="text-sm text-red-600 dark:text-red-400">{errors.host}</p>}
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Enter your JIRA instance hostname (without https://)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="username" className="text-slate-700 dark:text-slate-300">
                JIRA Username/Email
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  id="username"
                  type="email"
                  placeholder="your.email@company.com"
                  value={formData.username}
                  onChange={(e) => handleInputChange("username", e.target.value)}
                  className={`pl-10 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 ${errors.username ? "border-red-500" : ""}`}
                />
              </div>
              {errors.username && <p className="text-sm text-red-600 dark:text-red-400">{errors.username}</p>}
              <p className="text-sm text-slate-500 dark:text-slate-400">Your JIRA account email address</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="apiToken" className="text-slate-700 dark:text-slate-300">
                JIRA API Token
              </Label>
              <div className="relative">
                <Key className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  id="apiToken"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your JIRA API token"
                  value={formData.apiToken}
                  onChange={(e) => handleInputChange("apiToken", e.target.value)}
                  className={`pl-10 pr-10 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 ${errors.apiToken ? "border-red-500" : ""}`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1 h-8 w-8 p-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {errors.apiToken && <p className="text-sm text-red-600 dark:text-red-400">{errors.apiToken}</p>}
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

          <Alert className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/20">
            <AlertDescription className="text-green-800 dark:text-green-200">
              <p className="font-medium mb-2">Your configuration will enable:</p>
              <ul className="text-sm space-y-1 list-disc list-inside">
                <li>Automatic ticket analysis and parsing</li>
                <li>BDD test case generation from requirements</li>
                <li>Direct test ticket creation in JIRA</li>
                <li>Linked issue tracking and dependencies</li>
              </ul>
            </AlertDescription>
          </Alert>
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
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
          >
            Save Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
