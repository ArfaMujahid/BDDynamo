import { NextRequest, NextResponse } from 'next/server';
import { fetchJiraTicket } from '@/lib/jira-mcp-utils';

export async function POST(request: NextRequest) {
    try {
        const { url, ticketId } = await request.json();

        if (!url && !ticketId) {
            return NextResponse.json(
                { error: 'Either URL or ticket ID is required' },
                { status: 400 }
            );
        }

        const ticketInput = url || ticketId;
        const enhancedResponse = await fetchJiraTicket(ticketInput);

        return NextResponse.json(enhancedResponse);
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        );
    }
}