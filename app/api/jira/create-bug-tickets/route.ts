import { NextRequest, NextResponse } from 'next/server';
import { createJiraBugTickets } from '@/lib/create-jira-bug-tickets';

export async function POST(request: NextRequest) {
    try {
        const { bugTickets, parentTicketKey, sprint, fixVersion, attachedImages } = await request.json();

        if (!bugTickets || !Array.isArray(bugTickets) || bugTickets.length === 0) {
            return NextResponse.json(
                { error: 'Bug tickets array is required and must not be empty' },
                { status: 400 }
            );
        }

        // Log request for debugging
        console.log('Creating bug tickets:', {
            bugTicketCount: bugTickets.length,
            parentTicketKey: parentTicketKey || 'STANDALONE',
            sprint: sprint || 'N/A',
            fixVersion: fixVersion || 'N/A'
        });

        const result = await createJiraBugTickets(
            bugTickets,
            parentTicketKey,
            sprint,
            fixVersion,
            attachedImages
        );

        // Log successful result
        console.log('Successfully created bug tickets:', JSON.stringify(result, null, 2));

        return NextResponse.json(result);
    } catch (error) {
        console.error('Error creating bug tickets:', error);
        
        // More detailed error logging
        if (error instanceof Error) {
            console.error('Error name:', error.name);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
        }
        
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        
        return NextResponse.json(
            {
                error: `Failed to create bug tickets: ${errorMessage}`,
                details: error instanceof Error ? {
                    name: error.name,
                    message: error.message,
                    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
                } : undefined
            },
            { status: 500 }
        );
    }
}