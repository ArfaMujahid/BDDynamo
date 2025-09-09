import { NextRequest, NextResponse } from 'next/server';
import { customAIClient } from '@/lib/jira-mcp-utils';

export async function GET(request: NextRequest) {
    try {
        // Get available models from the custom AI API
        const response = await customAIClient.get('/models');
        return NextResponse.json(response.data);
    } catch (error) {
        console.error('Error fetching available models:', error);
        // Fallback to common models if API doesn't support /models endpoint
        return NextResponse.json({
            data: [
                { id: "gpt-4o", object: "model", created: Date.now(), owned_by: "openai" },
                { id: "gpt-4o-mini", object: "model", created: Date.now(), owned_by: "openai" },
                { id: "gpt-4-turbo", object: "model", created: Date.now(), owned_by: "openai" },
                { id: "gpt-3.5-turbo", object: "model", created: Date.now(), owned_by: "openai" },
                { id: "claude-3-5-sonnet-20241022", object: "model", created: Date.now(), owned_by: "anthropic" },
                { id: "claude-3-haiku-20240307", object: "model", created: Date.now(), owned_by: "anthropic" }
            ]
        });
    }
}