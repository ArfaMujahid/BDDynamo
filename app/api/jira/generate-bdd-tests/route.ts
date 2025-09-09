import { NextRequest, NextResponse } from 'next/server';
import { generateBDDTestCases } from '@/lib/jira-mcp-utils';

export async function POST(request: NextRequest) {
    try {
        const { ticketData, ticketKey, model } = await request.json();

        if (!ticketData) {
            return NextResponse.json(
                { error: 'Ticket data is required' },
                { status: 400 }
            );
        }

        // Prioritize request parameter over environment variable for real-time updates
        const selectedModel = model || process.env.SELECTED_LLM_MODEL?.replace(/"/g, '') || "gpt-4o";

        // Log request for debugging
        console.log('Generating BDD tests for ticket:', {
            ticketKey: ticketKey,
            model: selectedModel,
            modelSource: model ? 'request' : (process.env.SELECTED_LLM_MODEL ? 'environment' : 'default')
        });

        const testCasesData = await generateBDDTestCases(ticketData, ticketKey, selectedModel);

        // Log successful result
        console.log('Successfully generated test cases:', JSON.stringify(testCasesData, null, 2));

        // Validate that we have a proper object before returning
        if (!testCasesData || typeof testCasesData !== 'object') {
            console.error('Invalid test cases data structure:', testCasesData);
            return NextResponse.json(
                { error: 'Invalid test cases data structure returned from AI' },
                { status: 500 }
            );
        }

        return NextResponse.json(testCasesData);
    } catch (error) {
        console.error('Error generating BDD tests:', error);
        
        // More detailed error logging
        if (error instanceof Error) {
            console.error('Error name:', error.name);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
        }
        
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        
        return NextResponse.json(
            {
                error: `Failed to generate BDD tests: ${errorMessage}`,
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