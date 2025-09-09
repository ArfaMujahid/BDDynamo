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

        console.log(`Creating ${testCases.length} test tickets for parent ${parentTicketKey}`);
        console.log('Selected test cases:', testCases.map(tc => ({ id: tc.id, title: tc.title, selected: tc.selected })));

        const result = await createJiraTestTickets(testCases, parentTicketKey, sprint, fixVersion);

        console.log(`Successfully created ${result.createdTickets?.length || 0} test tickets`);
        return NextResponse.json(result);
    } catch (error) {
        console.error('Error creating test tickets:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        
        return NextResponse.json(
            { error: `Failed to create test tickets: ${errorMessage}` },
            { status: 500 }
        );
    }
}