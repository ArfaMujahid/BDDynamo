"use client"

import { useState, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { LoadingState } from "@/components/loading-state"
import { ErrorMessage } from "@/components/error-message"
import { Bug, Sparkles, Upload, X } from "lucide-react"

interface BugTicket {
  id: string
  title: string
  description: string
  severity: "Critical" | "High" | "Medium" | "Low"
  priority: "Highest" | "High" | "Medium" | "Low" | "Lowest"
  type: string
  environment: string
  stepsToReproduce: string[]
  expectedResult: string
  actualResult: string
  selected: boolean
  confidence: number
}

interface AttachedImage {
  id: string
  file: File
  preview: string
  name: string
  size: number
}

interface BugDescriptionInputProps {
  onBugTicketsGenerated: (bugTickets: BugTicket[], images?: AttachedImage[]) => void
  onGenerateBugTickets?: (bugDescription: string, images?: any[]) => Promise<void>
  selectedModel?: string
}

export function BugDescriptionInput({ onBugTicketsGenerated, onGenerateBugTickets, selectedModel }: BugDescriptionInputProps) {
  const [bugDescription, setBugDescription] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Image handling functions
  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    const imageFiles = fileArray.filter(file => file.type.startsWith('image/'))
    
    if (imageFiles.length === 0) {
      setError("Please select only image files (PNG, JPG, GIF, etc.)")
      return
    }

    // Limit to 5 images max
    if (attachedImages.length + imageFiles.length > 5) {
      setError("Maximum 5 images allowed")
      return
    }

    const newImages: AttachedImage[] = []
    
    for (const file of imageFiles) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError(`File ${file.name} is too large. Maximum size is 10MB.`)
        continue
      }

      const preview = URL.createObjectURL(file)
      const newImage: AttachedImage = {
        id: Math.random().toString(36).substr(2, 9),
        file,
        preview,
        name: file.name,
        size: file.size
      }
      newImages.push(newImage)
    }

    setAttachedImages(prev => [...prev, ...newImages])
    setError(null)
  }, [attachedImages.length])

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files) {
      processFiles(files)
    }
    // Reset input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [processFiles])

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(false)
    const files = event.dataTransfer.files
    if (files) {
      processFiles(files)
    }
  }, [processFiles])

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(false)
  }, [])

  const handlePaste = useCallback((event: React.ClipboardEvent) => {
    const items = event.clipboardData.items
    const files: File[] = []
    
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          files.push(file)
        }
      }
    }
    
    if (files.length > 0) {
      processFiles(files)
    }
  }, [processFiles])

  const removeImage = useCallback((imageId: string) => {
    setAttachedImages(prev => {
      const updated = prev.filter(img => img.id !== imageId)
      // Clean up object URL to prevent memory leaks
      const removedImage = prev.find(img => img.id === imageId)
      if (removedImage) {
        URL.revokeObjectURL(removedImage.preview)
      }
      return updated
    })
  }, [])

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const convertImageToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  const handleGenerateBugTickets = async () => {
    if (!bugDescription.trim()) {
      setError("Please provide a bug description")
      return
    }

    setError(null)

    try {
      if (onGenerateBugTickets) {
        // Use external generation function (main page handles loading)
        const imageData = await Promise.all(
          attachedImages.map(async (img) => ({
            id: img.id,
            name: img.name,
            size: img.size,
            data: await convertImageToBase64(img.file)
          }))
        )
        await onGenerateBugTickets(bugDescription.trim(), imageData)
      } else {
        // Fallback to internal generation (for backward compatibility)
        setIsGenerating(true)
        
        const imageData = await Promise.all(
          attachedImages.map(async (img) => ({
            id: img.id,
            name: img.name,
            size: img.size,
            data: await convertImageToBase64(img.file)
          }))
        )

        const response = await fetch('/api/jira/generate-bug-tickets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            bugDescription: bugDescription.trim(),
            model: selectedModel,
            images: imageData
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
        }

        const data = await response.json()
        
        if (!data.bugTickets || !Array.isArray(data.bugTickets)) {
          throw new Error('Invalid response format: missing bug tickets array')
        }

        console.log('Generated bug tickets:', data)
        onBugTicketsGenerated(data.bugTickets, attachedImages)
        setIsGenerating(false)
      }
    } catch (err) {
      console.error('Error generating bug tickets:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate bug tickets')
      setIsGenerating(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleGenerateBugTickets()
    }
  }

  if (isGenerating) {
    return (
      <LoadingState
        text="Analyzing bug description and generating comprehensive bug tickets... This may take a few moments as our AI creates detailed reproduction steps and analysis."
      />
    )
  }

  return (
    <Card className="shadow-lg border-2 border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-950/20 flex flex-col h-full">
      <CardHeader className="bg-gradient-to-r from-red-50 via-orange-50 to-yellow-50 dark:from-red-900/20 dark:via-orange-900/20 dark:to-yellow-900/20">
        <CardTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Bug className="h-5 w-5 text-red-600 dark:text-red-400" />
          Generate Bug Tickets
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4 flex-1 flex flex-col">
        <div className="space-y-2">
          <label htmlFor="bug-description" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Describe the bug or issue you've encountered:
          </label>
          <Textarea
            id="bug-description"
            placeholder="Describe the bug, issue, or problem you've encountered. Include details about what went wrong, when it happens, and any relevant context..."
            value={bugDescription}
            onChange={(e) => setBugDescription(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            className="min-h-[120px] resize-none bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
            disabled={isGenerating}
          />
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Press Ctrl+Enter to generate • Ctrl+V to paste images</span>
            <span>{bugDescription.length} characters</span>
          </div>
        </div>

        {/* Image Upload Section */}
        <div className="space-y-3 flex-1">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
            Screenshots (Optional):
          </label>
          
          {/* Attached Images Preview - Show above upload area */}
          {attachedImages.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Attached Images ({attachedImages.length}/5)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    attachedImages.forEach(img => URL.revokeObjectURL(img.preview))
                    setAttachedImages([])
                  }}
                  className="h-6 px-2 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  disabled={isGenerating}
                >
                  Clear All
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {attachedImages.map((image) => (
                  <div
                    key={image.id}
                    className="relative group bg-slate-50 dark:bg-slate-800 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700"
                  >
                    <img
                      src={image.preview}
                      alt={image.name}
                      className="w-full h-16 object-cover"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeImage(image.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white"
                        disabled={isGenerating}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="p-1">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                        {image.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatFileSize(image.size)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Compact Drag & Drop Zone */}
          <div
            className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors ${
              isDragOver
                ? 'border-red-400 bg-red-50 dark:bg-red-950/20'
                : 'border-slate-300 dark:border-slate-600 hover:border-red-300 dark:hover:border-red-600'
            } ${isGenerating ? 'opacity-50 pointer-events-none' : ''}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-6 w-6 text-slate-400" />
              <div className="text-sm text-slate-600 dark:text-slate-400">
                <span className="font-medium">Drop images here</span> or{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium"
                  disabled={isGenerating}
                >
                  browse files
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                PNG, JPG, GIF up to 10MB • Max 5 images
              </p>
            </div>
          </div>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            disabled={isGenerating}
          />

        </div>

        {error && (
          <ErrorMessage message={error} />
        )}

        <Button
          onClick={handleGenerateBugTickets}
          disabled={!bugDescription.trim() || isGenerating}
          className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white"
        >
          <Sparkles className="h-4 w-4 mr-2" />
          Generate Bug Tickets
        </Button>
      </CardContent>
    </Card>
  )
}