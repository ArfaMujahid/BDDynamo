import { NextRequest, NextResponse } from 'next/server';
import { generateBugTickets } from '@/lib/jira-mcp-utils';

export async function POST(request: NextRequest) {
    try {
        const { bugDescription, model, images } = await request.json();

        if (!bugDescription || bugDescription.trim() === '') {
            return NextResponse.json(
                { error: 'Bug description is required' },
                { status: 400 }
            );
        }

        // Prioritize request parameter over environment variable for real-time updates
        const selectedModel = model || process.env.SELECTED_LLM_MODEL?.replace(/"/g, '') || "gpt-4o";

        // Log request for debugging
        console.log('Generating bug tickets for description:', {
            descriptionLength: bugDescription.length,
            imageCount: images ? images.length : 0,
            model: selectedModel,
            modelSource: model ? 'request' : (process.env.SELECTED_LLM_MODEL ? 'environment' : 'default')
        });

        const bugTicketsData = await generateBugTickets(bugDescription, selectedModel, images);

        // Log successful result
        console.log('Successfully generated bug tickets:', JSON.stringify(bugTicketsData, null, 2));

        // Validate that we have a proper object before returning
        if (!bugTicketsData || typeof bugTicketsData !== 'object') {
            console.error('Invalid bug tickets data structure:', bugTicketsData);
            return NextResponse.json(
                { error: 'Invalid bug tickets data structure returned from AI' },
                { status: 500 }
            );
        }

        // Validate that we have bug tickets array
        if (!bugTicketsData.bugTickets || !Array.isArray(bugTicketsData.bugTickets)) {
            console.error('Missing or invalid bugTickets array:', bugTicketsData);
            return NextResponse.json(
                { error: 'Invalid bug tickets array returned from AI' },
                { status: 500 }
            );
        }

        return NextResponse.json(bugTicketsData);
    } catch (error) {
        console.error('Error generating bug tickets:', error);
        
        // More detailed error logging
        if (error instanceof Error) {
            console.error('Error name:', error.name);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
        }
        
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        
        return NextResponse.json(
            {
                error: `Failed to generate bug tickets: ${errorMessage}`,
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