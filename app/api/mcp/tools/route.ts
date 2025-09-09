import { NextRequest, NextResponse } from 'next/server';
import { callMcpTool } from '@/lib/mcp-client';

export async function POST(request: NextRequest) {
    try {
        const { toolName, input } = await request.json();

        if (!toolName) {
            return NextResponse.json(
                { error: 'Tool name is required' },
                { status: 400 }
            );
        }

        const result = await callMcpTool(toolName, input);

        return NextResponse.json(result);
    } catch (error) {
        console.error('Error calling MCP tool:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        
        return NextResponse.json(
            { 
                content: [
                    {
                        type: "text",
                        text: `MCP Tool Error: ${errorMessage}`
                    }
                ],
                isError: true 
            },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    // Return available MCP tools
    return NextResponse.json({
        tools: [
            {
                name: "get_jira_ticket",
                description: "Fetch a JIRA ticket by URL or ticket ID",
                inputSchema: {
                    type: "object",
                    oneOf: [
                        {
                            type: "object",
                            properties: {
                                url: {
                                    type: "string",
                                    format: "uri",
                                    description: "The URL of the JIRA ticket"
                                }
                            },
                            required: ["url"]
                        },
                        {
                            type: "object",
                            properties: {
                                ticketId: {
                                    type: "string",
                                    description: "The JIRA ticket ID (e.g., PROJ-123)"
                                }
                            },
                            required: ["ticketId"]
                        }
                    ]
                }
            }
        ]
    });
}