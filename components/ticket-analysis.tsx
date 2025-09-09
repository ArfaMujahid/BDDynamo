"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Search, ChevronDown, Ticket } from "lucide-react"

interface TicketAnalysisProps {
  onAnalyze: (ticketUrl: string) => void
}

export function TicketAnalysis({ onAnalyze }: TicketAnalysisProps) {
  const [ticketUrl, setTicketUrl] = useState("")
  const [isOpen, setIsOpen] = useState(true)
  const [error, setError] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!ticketUrl.trim()) {
      setError("Please enter a JIRA ticket URL or ID")
      return
    }

    // Basic validation
    const urlPattern = /^(https?:\/\/.*\.atlassian\.net\/browse\/[A-Z]+-\d+|[A-Z]+-\d+)$/i
    if (!urlPattern.test(ticketUrl.trim())) {
      setError("Please enter a valid JIRA ticket URL or ID (e.g., PROJ-123)")
      return
    }

    onAnalyze(ticketUrl.trim())
  }

  return (
    <Card className="shadow-lg border-slate-200 dark:border-slate-700">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Ticket className="h-5 w-5 text-orange-500" />
                Ticket Analysis
              </div>
              <ChevronDown className={`h-5 w-5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="pt-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-1">
                  <Input
                    type="text"
                    placeholder="Enter JIRA ticket URL or ticket ID (e.g., https://yourcompany.atlassian.net/browse/PROJ-123 or PROJ-123)"
                    value={ticketUrl}
                    onChange={(e) => setTicketUrl(e.target.value)}
                    className={`h-12 ${error ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  />
                  {error && <p className="text-sm text-red-600 dark:text-red-400 mt-2">{error}</p>}
                </div>
                <Button type="submit" size="lg" className="h-12 px-6 bg-blue-600 hover:bg-blue-700">
                  <Search className="h-4 w-4 mr-2" />
                  Analyze Ticket
                </Button>
              </div>
            </form>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
