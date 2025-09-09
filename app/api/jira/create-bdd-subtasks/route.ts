import { NextRequest, NextResponse } from 'next/server';
import { createJiraTestTickets } from '@/lib/jira-mcp-utils';

export async function POST(request: NextRequest) {
    try {
        const {
            testCases,
            parentTicketKey,
            sprint,
            fixVersion
        } = await request.json();

        if (!testCases || !Array.isArray(testCases) || testCases.length === 0) {
            return NextResponse.json(
                { error: 'Test cases array is required' },
                { status: 400 }
            );
        }

        if (!parentTicketKey) {
            return NextResponse.json(
                { error: 'Parent ticket key is required' },
                { status: 400 }
            );
        }

        // For subtasks, we use the same function but could modify it to create subtasks instead
        // This would require extending the createJiraTestTickets function to support subtask creation
        const result = await createJiraTestTickets(testCases, parentTicketKey, sprint, fixVersion);

        return NextResponse.json(result);
    } catch (error) {
        console.error('Error creating BDD subtasks:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        
        return NextResponse.json(
            { error: `Failed to create BDD subtasks: ${errorMessage}` },
            { status: 500 }
        );
    }
}