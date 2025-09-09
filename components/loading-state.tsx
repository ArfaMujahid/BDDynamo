import { Card, CardContent } from "@/components/ui/card"

interface LoadingStateProps {
  text?: string
}

export function LoadingState({ text = "Loading..." }: LoadingStateProps) {
  return (
    <Card className="shadow-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
      <CardContent className="flex flex-col items-center justify-center py-16 space-y-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin"></div>
          <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-t-orange-400 dark:border-t-orange-300 rounded-full animate-spin animation-delay-150"></div>
        </div>
        <div className="text-center">
          <p className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">Processing...</p>
          <p className="text-slate-600 dark:text-slate-400 max-w-md text-center">{text}</p>
        </div>
      </CardContent>
    </Card>
  )
}
