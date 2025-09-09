import { z } from "zod";
import { jiraApi } from './jira-mcp-utils';

// MCP Tool Schema for JIRA ticket fetching
const JiraTicketInputSchema = z.union([
    z.object({
        url: z.string().url().describe("The URL of the JIRA ticket")
    }),
    z.object({
        ticketId: z.string().describe("The JIRA ticket ID (e.g., PROJ-123)")
    })
]).describe("Either a JIRA URL or ticket ID");

// MCP-style tool function for getting JIRA tickets
export async function getJiraTicketTool(input: { url?: string; ticketId?: string }) {
    try {
        let ticketId: string;
        
        if (input.url) {
            // Extract ticket ID from URL
            const extractedId = input.url.split('/').pop();
            if (!extractedId) {
                throw new Error("Could not extract ticket ID from URL");
            }
            ticketId = extractedId;
        } else if (input.ticketId) {
            // Use provided ticket ID directly
            ticketId = input.ticketId;
        } else {
            throw new Error("Either URL or ticket ID must be provided");
        }

        const response = await jiraApi.get(`/issue/${ticketId}`);

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(response.data, null, 2),
                },
            ],
        };
    } catch (error) {
        if (error instanceof Error) {
            return {
                content: [
                    {
                        type: "text",
                        text: `JIRA API error: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
        return {
            content: [
                {
                    type: "text",
                    text: `An unexpected error occurred: ${String(error)}`
                }
            ],
            isError: true
        }
    }
}

// Validate input for the MCP tool
export function validateJiraTicketInput(input: unknown) {
    return JiraTicketInputSchema.parse(input);
}

// MCP Tool registry for Next.js usage
export const mcpTools = {
    get_jira_ticket: {
        schema: JiraTicketInputSchema,
        handler: getJiraTicketTool,
        description: "Fetch a JIRA ticket by URL or ticket ID"
    }
};

// Helper function to call MCP tools
export async function callMcpTool(toolName: string, input: unknown) {
    const tool = mcpTools[toolName as keyof typeof mcpTools];
    if (!tool) {
        throw new Error(`Unknown MCP tool: ${toolName}`);
    }

    // Validate input
    const validatedInput = tool.schema.parse(input);
    
    // Call the tool handler
    return await tool.handler(validatedInput);
}