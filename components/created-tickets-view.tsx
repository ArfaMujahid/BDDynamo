"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Trophy, ExternalLink, Calendar, Plus, CheckCircle, Bug, Zap, Copy } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CreatedTicket {
  id?: string
  key: string
  title: string
  type?: "Test" | "Bug"
  url: string
  status?: string
  created?: string
  linkedToParent?: string
  parentUrl?: string
  labels?: string[]
  fixVersion?: string
}

interface TicketData {
  id: string
  title: string
}

interface CreatedTicketsViewProps {
  createdTickets: CreatedTicket[]
  onStartNew: () => void
  ticketData: TicketData | null
}

export function CreatedTicketsView({ createdTickets, onStartNew, ticketData }: CreatedTicketsViewProps) {
  const { toast } = useToast()

  const testTickets = createdTickets.filter((ticket) => (ticket.type || "Test") === "Test")
  const bugTickets = createdTickets.filter((ticket) => (ticket.type || "Test") === "Bug")

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: "Copied!",
      description: "URL copied to clipboard",
    })
  }

  const copyAllUrls = () => {
    const urls = createdTickets.map((ticket) => ticket.url).join("\n")
    navigator.clipboard.writeText(urls)
    toast({
      title: "All URLs Copied!",
      description: `${createdTickets.length} ticket URLs copied to clipboard`,
    })
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleString()
  }

  const getTypeColor = (type?: string) => {
    const ticketType = type || "Test"
    return ticketType === "Test"
      ? "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800"
      : "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
  }

  const getTypeIcon = (type?: string) => {
    const ticketType = type || "Test"
    return ticketType === "Test" ? <Zap className="h-4 w-4" /> : <Bug className="h-4 w-4" />
  }

  return (
    <div className="space-y-6">
      {/* Success Header */}
      <Card className="shadow-lg border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/20">
        <CardHeader>
          <CardTitle className="text-green-800 dark:text-green-200 flex items-center gap-2">
            <Trophy className="h-6 w-6 text-green-600 dark:text-green-400" />
            Tickets Created Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-700 dark:text-green-300 mb-2">
                Successfully created <strong>{createdTickets.length} tickets</strong> in JIRA
                {ticketData && (
                  <span>
                    {" "}
                    for ticket <strong>{ticketData.id}</strong>
                  </span>
                )}
              </p>
              <div className="flex items-center gap-4 text-sm text-green-600 dark:text-green-400">
                {testTickets.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Zap className="h-4 w-4" />
                    {testTickets.length} Test Cases
                  </span>
                )}
                {bugTickets.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Bug className="h-4 w-4" />
                    {bugTickets.length} Bug Reports
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={copyAllUrls}
                className="border-green-300 dark:border-green-600 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/20 bg-transparent dark:bg-transparent"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy All URLs
              </Button>
              <Button
                onClick={onStartNew}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Analyze New Ticket
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Created</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{createdTickets.length}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Test Cases</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{testTickets.length}</p>
              </div>
              <Zap className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Bug Reports</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{bugTickets.length}</p>
              </div>
              <Bug className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Created Tickets List */}
      <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <CardHeader>
          <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ExternalLink className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Created Tickets
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {createdTickets.map((ticket) => (
              <Card
                key={ticket.id}
                className="border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 hover:shadow-md transition-shadow"
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="flex items-center gap-2">
                        {getTypeIcon(ticket.type)}
                        <Badge className={getTypeColor(ticket.type)}>{ticket.type || "Test"}</Badge>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-slate-900 dark:text-slate-100">{ticket.key}</h4>
                          <Badge
                            variant="outline"
                            className="text-xs border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                          >
                            {ticket.status || "To Do"}
                          </Badge>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 text-sm mb-2">{ticket.title}</p>
                        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(ticket.created)}
                          </span>
                          <a
                            href={ticket.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            View in JIRA
                          </a>
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(ticket.url)}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Next Steps */}
      <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
        <CheckCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertDescription className="text-blue-800 dark:text-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium mb-1">What's next?</p>
              <p className="text-sm">
                Your tickets have been created in JIRA with full traceability. You can now assign them to team members,
                set up test execution schedules, or start working on the implementation.
              </p>
            </div>
            <Button
              onClick={onStartNew}
              className="ml-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Analyze Another Ticket
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  )
}
