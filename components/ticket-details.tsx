"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/components/ui/use-toast"
import {
  ExternalLink,
  Calendar,
  User,
  AlertCircle,
  Tag,
  ArrowLeft,
  Zap,
  Paperclip,
  MessageSquare,
  Link,
  Settings,
  CheckCircle,
  Download,
} from "lucide-react"

interface TicketData {
  id: string
  title: string
  description: string
  acceptanceCriteria: string
  status: string
  priority: string
  assignee: string
  reporter: string
  qaEngineer: string
  storyPoints: string
  sprint: string
  epic?: string
  created: string
  updated: string
  components: string[]
  labels: string[]
  linkedIssues: LinkedIssue[]
  attachments: Attachment[]
  comments: Comment[]
  worklog: WorklogEntry[]
  customFields: CustomField[]
  resolution?: string
  dueDate?: string
  environment?: string
  affectedVersions: string[]
  fixVersions: string[]
}

interface LinkedIssue {
  id: string
  key: string
  summary: string
  status: string
  type: string
  relationship: string
  url?: string
}

interface Attachment {
  id: string
  filename: string
  size: number
  created: string
  author: string
  mimeType: string
  downloadUrl?: string
}

interface Comment {
  id: string
  author: string
  body: string
  created: string
  updated?: string
}

interface WorklogEntry {
  id: string
  author: string
  timeSpent: string
  description: string
  started: string
}

interface CustomField {
  id: string
  name: string
  value: string
}

interface TicketDetailsProps {
  ticketData: TicketData
  onGenerateContent: () => void
  onBackToAnalyze: () => void
}

export function TicketDetails({ ticketData, onGenerateContent, onBackToAnalyze }: TicketDetailsProps) {
  const [bugDescription, setBugDescription] = useState("")
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["overview"]))
  const { toast } = useToast()
  

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(section)) {
      newExpanded.delete(section)
    } else {
      newExpanded.add(section)
    }
    setExpandedSections(newExpanded)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
      case "Medium":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800"
      case "Low":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "In Progress":
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800"
      case "Done":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
      case "To Do":
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const handleGenerateTests = () => {
    onGenerateContent()
  }

  const handleGenerateBugTickets = () => {
    if (bugDescription.trim()) {
      onGenerateContent()
    }
  }

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={onBackToAnalyze}
          className="flex items-center gap-2 bg-transparent dark:bg-transparent border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Analysis
        </Button>
        <div className="flex items-center gap-3">
          <Button
            onClick={onGenerateContent}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white flex items-center gap-2"
          >
            <Zap className="h-4 w-4" />
            Generate Content
          </Button>
        </div>
      </div>

      {/* Main Ticket Details */}
      <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <CardHeader className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20">
          <div className="flex items-center justify-between">
            <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ExternalLink className="h-5 w-5 text-green-600 dark:text-green-400" />
              Ticket Details
            </CardTitle>
            <Badge className="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800 font-mono">
              {ticketData.id}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-slate-50 dark:bg-slate-700">
              <TabsTrigger
                value="overview"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-600 text-slate-700 dark:text-slate-300"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="attachments"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-600 text-slate-700 dark:text-slate-300"
              >
                Attachments ({ticketData.attachments.length})
              </TabsTrigger>
              <TabsTrigger
                value="links"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-600 text-slate-700 dark:text-slate-300"
              >
                Links ({ticketData.linkedIssues.length})
              </TabsTrigger>
              <TabsTrigger
                value="comments"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-600 text-slate-700 dark:text-slate-300"
              >
                Comments ({ticketData.comments.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="p-6 space-y-6">
              {/* Title and Description */}
              <div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-3">{ticketData.title}</h3>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 border border-slate-200 dark:border-slate-600">
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {ticketData.description}
                  </p>
                </div>
              </div>

              {/* Acceptance Criteria */}
              {ticketData.acceptanceCriteria && ticketData.acceptanceCriteria !== 'N/A' && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <h4 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Acceptance Criteria</h4>
                  </div>
                  <div className="bg-green-50 dark:bg-green-950/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {ticketData.acceptanceCriteria}
                    </p>
                  </div>
                </div>
              )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="h-4 w-4 text-orange-500" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Status</span>
                  </div>
                  <Badge className={getStatusColor(ticketData.status)}>{ticketData.status}</Badge>
                </div>

                <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="h-4 w-4 text-red-500" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Priority</span>
                  </div>
                  <Badge className={getPriorityColor(ticketData.priority)}>{ticketData.priority}</Badge>
                </div>

                <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-blue-500" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Assignee</span>
                  </div>
                  <p className="text-slate-900 dark:text-slate-100 font-medium">{ticketData.assignee}</p>
                </div>

                <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-purple-500" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Reporter</span>
                  </div>
                  <p className="text-slate-900 dark:text-slate-100 font-medium">{ticketData.reporter}</p>
                </div>

                <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">QA Engineer</span>
                  </div>
                  <p className="text-slate-900 dark:text-slate-100 font-medium">{ticketData.qaEngineer}</p>
                </div>

                <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Created</span>
                  </div>
                  <p className="text-slate-900 dark:text-slate-100 font-medium">{formatDate(ticketData.created)}</p>
                </div>

                <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-blue-500" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Updated</span>
                  </div>
                  <p className="text-slate-900 dark:text-slate-100 font-medium">{formatDate(ticketData.updated)}</p>
                </div>

                {ticketData.dueDate && (
                  <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-red-500" />
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Due Date</span>
                    </div>
                    <p className="text-slate-900 dark:text-slate-100 font-medium">{formatDate(ticketData.dueDate)}</p>
                  </div>
                )}

                {ticketData.environment && (
                  <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Settings className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Environment</span>
                    </div>
                    <p className="text-slate-900 dark:text-slate-100 font-medium">{ticketData.environment}</p>
                  </div>
                )}

                {/* Story Points */}
                {ticketData.storyPoints && ticketData.storyPoints !== 'N/A' && (
                  <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Settings className="h-4 w-4 text-blue-500" />
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Story Points</span>
                    </div>
                    <p className="text-slate-900 dark:text-slate-100 font-medium">{ticketData.storyPoints}</p>
                  </div>
                )}

                {/* Sprint */}
                {ticketData.sprint && ticketData.sprint !== 'N/A' && (
                  <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Settings className="h-4 w-4 text-green-500" />
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Sprint</span>
                    </div>
                    <p className="text-slate-900 dark:text-slate-100 font-medium">{ticketData.sprint}</p>
                  </div>
                )}

                {/* Epic */}
                {ticketData.epic && ticketData.epic !== 'N/A' && (
                  <div className="bg-white dark:bg-slate-700 rounded-lg p-4 border border-slate-200 dark:border-slate-600 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Settings className="h-4 w-4 text-purple-500" />
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Epic</span>
                    </div>
                    <p className="text-slate-900 dark:text-slate-100 font-medium">{ticketData.epic}</p>
                  </div>
                )}
              </div>

              {/* Components and Labels */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Components</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ticketData.components.map((component) => (
                      <Badge
                        key={component}
                        className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
                      >
                        {component}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 text-purple-500" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Labels</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ticketData.labels.map((label) => (
                      <Badge
                        key={label}
                        className="bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800"
                      >
                        {label}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Versions */}
              {(ticketData.affectedVersions.length > 0 || ticketData.fixVersions.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ticketData.affectedVersions.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <AlertCircle className="h-4 w-4 text-red-500" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          Affected Versions
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {ticketData.affectedVersions.map((version) => (
                          <Badge
                            key={version}
                            className="bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
                          >
                            {version}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {ticketData.fixVersions.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <AlertCircle className="h-4 w-4 text-blue-500" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Fix Versions</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {ticketData.fixVersions.map((version) => (
                          <Badge
                            key={version}
                            className="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800"
                          >
                            {version}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="attachments" className="p-6">
              <div className="space-y-3">
                {ticketData.attachments.map((attachment) => (
                  <Card
                    key={attachment.id}
                    className="border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                    onClick={() => {
                      if (attachment.downloadUrl) {
                        window.open(attachment.downloadUrl, '_blank');
                        toast({
                          title: "Opening attachment",
                          description: `Opening ${attachment.filename} in a new tab`,
                        });
                      } else {
                        toast({
                          title: "Download not available",
                          description: `Download URL not available for ${attachment.filename}`,
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Paperclip className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                          <div>
                            <p className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400">
                              {attachment.filename}
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              {formatFileSize(attachment.size)} • {attachment.author} • {formatDate(attachment.created)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                          >
                            {attachment.mimeType}
                          </Badge>
                          {attachment.downloadUrl ? (
                            <Download className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                          ) : (
                            <Download className="h-4 w-4 text-slate-300 dark:text-slate-600" />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="links" className="p-6">
              <div className="space-y-3">
                {ticketData.linkedIssues.map((issue) => (
                  <Card
                    key={issue.id}
                    className="border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                    onClick={() => {
                      if (issue.url) {
                        window.open(issue.url, '_blank');
                        toast({
                          title: "Opening linked issue",
                          description: `Opening ${issue.key} in a new tab`,
                        });
                      } else {
                        toast({
                          title: "Link not available",
                          description: `Direct link not available for ${issue.key}`,
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Link className="h-4 w-4 text-blue-500" />
                          <div>
                            <p className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400">
                              {issue.key} - {issue.summary}
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{issue.relationship}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                          >
                            {issue.type}
                          </Badge>
                          <Badge className={getStatusColor(issue.status)}>{issue.status}</Badge>
                          {issue.url ? (
                            <ExternalLink className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                          ) : (
                            <ExternalLink className="h-4 w-4 text-slate-300 dark:text-slate-600" />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="comments" className="p-6">
              <div className="space-y-4">
                {ticketData.comments.map((comment) => (
                  <Card
                    key={comment.id}
                    className="border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-4 w-4 text-blue-500" />
                          <span className="font-medium text-slate-900 dark:text-slate-100">{comment.author}</span>
                        </div>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                          {formatDate(comment.created)}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {comment.body}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Bug Ticket Generation */}
    </div>
  )
}
