"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Search, AlertCircle, Ticket, Info, Loader2 } from "lucide-react"
interface TicketAnalyzerProps {
  onAnalyze: (ticketUrl: string) => void
  loading?: boolean
  error?: string | null
}

export function TicketAnalyzer({ onAnalyze, loading = false, error }: TicketAnalyzerProps) {
  const [ticketUrl, setTicketUrl] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (ticketUrl.trim()) {
      onAnalyze(ticketUrl.trim())
    }
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-orange-50 dark:from-blue-900/20 dark:to-orange-900/20">
          <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Ticket className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            JIRA Ticket Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <Alert className="mb-6 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
            <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertDescription className="text-blue-800 dark:text-blue-200">
              Enter your JIRA ticket URL or ID to start the intelligent test case generation process. The system will
              analyze the ticket requirements and generate comprehensive BDD test scenarios.
            </AlertDescription>
          </Alert>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-3">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="Enter JIRA ticket URL or ID (e.g., https://yourcompany.atlassian.net/browse/PROJ-123 or PROJ-123)"
                  value={ticketUrl}
                  onChange={(e) => setTicketUrl(e.target.value)}
                  className={`h-12 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 ${
                    error ? "border-red-500 focus-visible:ring-red-500" : "focus-visible:ring-blue-500"
                  }`}
                />
                {error && (
                  <Alert className="mt-3 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
                    <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                    <AlertDescription className="text-red-800 dark:text-red-200">{error}</AlertDescription>
                  </Alert>
                )}
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-12 px-8 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Search className="h-4 w-4 mr-2" />
                )}
                {loading ? "Analyzing..." : "Analyze Ticket"}
              </Button>
            </div>
          </form>

          <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
            <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-2">What happens next?</h4>
            <ol className="text-sm text-slate-600 dark:text-slate-400 space-y-1 list-decimal list-inside">
              <li>System fetches and analyzes your JIRA ticket</li>
              <li>You review the ticket details and requirements</li>
              <li>AI generates intelligent BDD test cases</li>
              <li>You review, edit, and select test cases to create</li>
              <li>Selected test cases are created as JIRA tickets</li>
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
