"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { BarChart3, TrendingUp, Shield, CheckCircle, AlertTriangle, Target, Layers } from "lucide-react"

interface TestCase {
  id: string
  title: string
  type: string
  priority: "High" | "Medium" | "Low"
  tags: string[]
  confidence: number
  selected: boolean
}

interface TicketData {
  id: string
  title: string
  components: string[]
  labels: string[]
}

interface ResultsDashboardProps {
  testCases: TestCase[]
  ticketData: TicketData | null
}

export function ResultsDashboard({ testCases, ticketData }: ResultsDashboardProps) {
  const totalCases = testCases.length
  const selectedCases = testCases.filter((tc) => tc.selected).length
  const averageConfidence = testCases.reduce((acc, tc) => acc + tc.confidence, 0) / testCases.length

  const typeDistribution = testCases.reduce(
    (acc, tc) => {
      acc[tc.type] = (acc[tc.type] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const priorityDistribution = testCases.reduce(
    (acc, tc) => {
      acc[tc.priority] = (acc[tc.priority] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const coverageScore = Math.min(100, (totalCases / 3) * 100) // Assuming 3+ cases is good coverage

  return (
    <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-green-400" />
          Test Coverage Analytics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Cases */}
          <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 rounded-lg p-4 border border-blue-500/20">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle className="h-8 w-8 text-blue-400" />
              <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">Generated</Badge>
            </div>
            <div className="text-2xl font-bold text-white mb-1">{totalCases}</div>
            <div className="text-sm text-slate-300">Test Cases</div>
          </div>

          {/* Selected Cases */}
          <div className="bg-gradient-to-br from-green-500/10 to-green-600/10 rounded-lg p-4 border border-green-500/20">
            <div className="flex items-center justify-between mb-2">
              <Target className="h-8 w-8 text-green-400" />
              <Badge className="bg-green-500/20 text-green-300 border-green-500/30">Selected</Badge>
            </div>
            <div className="text-2xl font-bold text-white mb-1">{selectedCases}</div>
            <div className="text-sm text-slate-300">For Creation</div>
          </div>

          {/* Average Confidence */}
          <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 rounded-lg p-4 border border-purple-500/20">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-8 w-8 text-purple-400" />
              <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">AI Score</Badge>
            </div>
            <div className="text-2xl font-bold text-white mb-1">{averageConfidence.toFixed(2)}%</div>
            <div className="text-sm text-slate-300">Confidence</div>
          </div>

          {/* Coverage Score */}
          <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/10 rounded-lg p-4 border border-orange-500/20">
            <div className="flex items-center justify-between mb-2">
              <Shield className="h-8 w-8 text-orange-400" />
              <Badge
                className={`${
                  coverageScore >= 80
                    ? "bg-green-500/20 text-green-300 border-green-500/30"
                    : coverageScore >= 60
                      ? "bg-orange-500/20 text-orange-300 border-orange-500/30"
                      : "bg-red-500/20 text-red-300 border-red-500/30"
                }`}
              >
                {coverageScore >= 80 ? "Excellent" : coverageScore >= 60 ? "Good" : "Needs Work"}
              </Badge>
            </div>
            <div className="text-2xl font-bold text-white mb-1">{Math.round(coverageScore)}%</div>
            <div className="text-sm text-slate-300">Coverage</div>
          </div>
        </div>

        {/* Distribution Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Test Type Distribution */}
          <div className="bg-black/20 rounded-lg p-4 border border-white/10">
            <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-400" />
              Test Type Distribution
            </h4>
            <div className="space-y-3">
              {Object.entries(typeDistribution).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between">
                  <span className="text-slate-300 text-sm">{type}</span>
                  <div className="flex items-center gap-2">
                    <Progress value={(count / totalCases) * 100} className="w-20 h-2" />
                    <span className="text-white text-sm font-medium w-8">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Priority Distribution */}
          <div className="bg-black/20 rounded-lg p-4 border border-white/10">
            <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-400" />
              Priority Distribution
            </h4>
            <div className="space-y-3">
              {Object.entries(priorityDistribution).map(([priority, count]) => (
                <div key={priority} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        priority === "High" ? "bg-red-400" : priority === "Medium" ? "bg-orange-400" : "bg-green-400"
                      }`}
                    />
                    <span className="text-slate-300 text-sm">{priority}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={(count / totalCases) * 100} className="w-20 h-2" />
                    <span className="text-white text-sm font-medium w-8">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Coverage Insights */}
        <div className="mt-6 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-lg p-4 border border-blue-500/20">
          <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-green-400" />
            Coverage Insights
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-300 mb-2">
                <span className="text-green-400 font-medium">✓ Strong Coverage:</span> Generated comprehensive test
                scenarios covering authentication flows
              </p>
              <p className="text-slate-300">
                <span className="text-blue-400 font-medium">→ Recommendation:</span> Consider adding edge cases for
                error handling
              </p>
            </div>
            <div>
              <p className="text-slate-300 mb-2">
                <span className="text-purple-400 font-medium">🎯 Focus Areas:</span> Security and integration testing
                well represented
              </p>
              <p className="text-slate-300">
                <span className="text-orange-400 font-medium">⚡ Next Steps:</span> Review and customize test cases
                before creation
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
