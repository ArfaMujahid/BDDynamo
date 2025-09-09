import { NextRequest, NextResponse } from "next/server"
import { BugTicket } from "@/lib/types"

export async function POST(request: NextRequest) {
  try {
    const { bugTicketIds, deleteAll = false } = await request.json()

    if (!deleteAll && (!bugTicketIds || !Array.isArray(bugTicketIds) || bugTicketIds.length === 0)) {
      return NextResponse.json(
        { error: "Bug ticket IDs are required for deletion" },
        { status: 400 }
      )
    }

    // For now, this is a client-side operation since we're working with generated bug tickets
    // In a real implementation, this would delete from a database or external system
    
    const deletedCount = deleteAll ? "all" : bugTicketIds.length
    
    return NextResponse.json({
      success: true,
      deletedCount,
      message: deleteAll 
        ? "All bug tickets marked for deletion"
        : `${bugTicketIds.length} bug ticket(s) marked for deletion`
    })

  } catch (error) {
    console.error("Error deleting bug tickets:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}