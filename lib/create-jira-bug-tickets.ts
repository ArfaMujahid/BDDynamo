import { jiraApi, getSprintIdByName } from './jira-mcp-utils';

// Environment variables
const { JIRA_HOST } = process.env;

// Create JIRA bug tickets
export async function createJiraBugTickets(
    bugTickets: any[],
    parentTicketKey?: string,
    sprint?: string,
    fixVersion?: string,
    attachedImages?: any[]
) {
    // Get current user information from JIRA API
    let currentUser = null;
    try {
        const userResponse = await jiraApi.get('/myself');
        currentUser = userResponse.data;
    } catch (userError) {
        console.warn('Failed to get current user information:', userError);
    }

    const createdTickets = [];
    const projectKey = parentTicketKey ? parentTicketKey.split('-')[0] : 'BUG';
    const parentTicketUrl = parentTicketKey ? `https://${JIRA_HOST}/browse/${parentTicketKey}` : null;

    for (let i = 0; i < bugTickets.length; i++) {
        const bugTicket = bugTickets[i];
        
        // Enhanced bug labels - replace spaces with underscores and filter out invalid characters
        const sanitizeLabel = (label: string) => {
            return label.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '');
        };
        
        const bugLabels = [
            'Bug_Report',
            'AI_Generated',
            ...(bugTicket.affectedComponents || []).map(sanitizeLabel),
            `Severity_${bugTicket.severity}`,
            `Priority_${bugTicket.priority}`
        ];

        // Create enhanced description for bug ticket
        const descriptionContent = [
            {
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "Bug Report",
                        marks: [{ type: "strong" }]
                    }
                ]
            }
        ];

        // Add parent ticket link if available
        if (parentTicketUrl) {
            descriptionContent.push({
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "Related to: ",
                        marks: [{ type: "strong" }]
                    },
                    {
                        type: "text",
                        text: parentTicketUrl,
                        marks: []
                    }
                ]
            });
        }

        // Add bug description
        descriptionContent.push({
            type: "paragraph",
            content: [
                {
                    type: "text",
                    text: "Description:",
                    marks: [{ type: "strong" }]
                }
            ]
        });

        descriptionContent.push({
            type: "paragraph",
            content: [
                {
                    type: "text",
                    text: bugTicket.description || "Bug description not provided.",
                    marks: []
                }
            ]
        });

        // Add steps to reproduce
        descriptionContent.push({
            type: "paragraph",
            content: [
                {
                    type: "text",
                    text: "Steps to Reproduce:",
                    marks: [{ type: "strong" }]
                }
            ]
        });

        if (bugTicket.stepsToReproduce && Array.isArray(bugTicket.stepsToReproduce)) {
            bugTicket.stepsToReproduce.forEach((step: string, index: number) => {
                descriptionContent.push({
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: `${index + 1}. ${step}`,
                            marks: []
                        }
                    ]
                });
            });
        }

        // Expected and Actual results are now handled by dedicated custom fields
        // customfield_10641 (Actual Results) and customfield_10642 (Expected Results)

        // Environment information removed as it's redundant

        // Add additional notes if available
        if (bugTicket.additionalNotes) {
            descriptionContent.push({
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "Additional Notes:",
                        marks: [{ type: "strong" }]
                    }
                ]
            });

            descriptionContent.push({
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: bugTicket.additionalNotes,
                        marks: []
                    }
                ]
            });
        }

        // Create JIRA ticket payload
        const ticketPayload: any = {
            fields: {
                project: {
                    key: projectKey
                },
                summary: bugTicket.title,
                description: {
                    type: "doc",
                    version: 1,
                    content: descriptionContent
                },
                issuetype: {
                    name: "Bug"
                },
                labels: bugLabels,
                // Required custom fields - these are mandatory for bug tickets
                customfield_10757: [{ // Product Name - array of objects with id and value
                    "value": "Supply Chain & Sustainability-3E Exchange",
                    "id": "18862"
                }],
                customfield_10637: { // Bug Identified Phase - object with id and value
                    "value": "DEV",
                    "id": "18386"
                },
                // Try different formats for custom fields
                customfield_10641: { // Actual Results - Atlassian Document Format
                    type: "doc",
                    version: 1,
                    content: [
                        {
                            type: "paragraph",
                            content: [
                                {
                                    type: "text",
                                    text: bugTicket.actualResult || "Actual result not specified"
                                }
                            ]
                        }
                    ]
                },
                customfield_10642: { // Expected Results - Atlassian Document Format
                    type: "doc",
                    version: 1,
                    content: [
                        {
                            type: "paragraph",
                            content: [
                                {
                                    type: "text",
                                    text: bugTicket.expectedResult || "Expected result not specified"
                                }
                            ]
                        }
                    ]
                }
            }
        };

        // Add priority if available
        if (bugTicket.priority) {
            ticketPayload.fields.priority = { name: bugTicket.priority };
        }

        // Add current user as reporter and assignee
        if (currentUser && currentUser.name) {
            ticketPayload.fields.reporter = { name: currentUser.name };
            // For bugs, we might want to assign to a different person or leave unassigned
            // ticketPayload.fields.assignee = { name: currentUser.name };
        }

        // Add fix version if provided
        if (fixVersion) {
            ticketPayload.fields.fixVersions = [{ name: fixVersion }];
        }

        // Add sprint if provided (lookup sprint ID by name)
        if (sprint) {
            try {
                const sprintId = await getSprintIdByName(sprint, projectKey);
                if (sprintId) {
                    ticketPayload.fields.customfield_10020 = sprintId;
                    console.log(`Assigned bug ticket to sprint "${sprint}" (ID: ${sprintId})`);
                } else {
                    console.warn(`Sprint "${sprint}" not found, bug ticket will be created without sprint assignment`);
                }
            } catch (sprintError) {
                console.error(`Error assigning sprint "${sprint}":`, sprintError);
            }
        }

        try {
            console.log(`Creating JIRA bug ticket ${i + 1}/${bugTickets.length}`);
            console.log('Bug ticket payload:', JSON.stringify(ticketPayload, null, 2));
            const response = await jiraApi.post('/issue', ticketPayload);
            const createdTicketKey = response.data.key;
            console.log(`Successfully created bug ticket: ${createdTicketKey}`);
            
            // Attach images if provided
            if (attachedImages && attachedImages.length > 0) {
                try {
                    for (const image of attachedImages) {
                        // Convert base64 to buffer
                        const base64Data = image.data.split(',')[1]; // Remove data:image/...;base64, prefix
                        const buffer = Buffer.from(base64Data, 'base64');
                        
                        // Create form data for attachment
                        const FormData = require('form-data');
                        const form = new FormData();
                        form.append('file', buffer, {
                            filename: image.name,
                            contentType: image.data.split(';')[0].split(':')[1] // Extract MIME type
                        });
                        
                        // Upload attachment to JIRA
                        await jiraApi.post(`/issue/${createdTicketKey}/attachments`, form, {
                            headers: {
                                ...form.getHeaders(),
                                'X-Atlassian-Token': 'no-check'
                            }
                        });
                        
                        console.log(`Successfully attached ${image.name} to ${createdTicketKey}`);
                    }
                } catch (attachmentError) {
                    console.warn(`Failed to attach images to ${createdTicketKey}:`, attachmentError);
                    // Continue even if attachments fail
                }
            }
            
            // Create issue link to parent ticket if available
            if (parentTicketKey) {
                try {
                    await jiraApi.post('/issueLink', {
                        type: {
                            name: "Relates"
                        },
                        inwardIssue: {
                            key: createdTicketKey
                        },
                        outwardIssue: {
                            key: parentTicketKey
                        },
                        comment: {
                            body: {
                                type: "doc",
                                version: 1,
                                content: [
                                    {
                                        type: "paragraph",
                                        content: [
                                            {
                                                type: "text",
                                                text: `Bug ticket created related to ${parentTicketKey}`
                                            }
                                        ]
                                    }
                                ]
                            }
                        }
                    });
                } catch (linkError) {
                    console.warn(`Failed to link bug ticket ${createdTicketKey} to parent ${parentTicketKey}:`, linkError);
                }
            }

            const createdTicket = {
                key: createdTicketKey,
                title: bugTicket.title,
                url: `https://${JIRA_HOST}/browse/${createdTicketKey}`,
                linkedToParent: parentTicketKey || null,
                parentUrl: parentTicketUrl,
                labels: bugLabels,
                fixVersion: fixVersion || 'N/A',
                severity: bugTicket.severity,
                priority: bugTicket.priority,
                type: 'Bug' as const,
                status: 'Open',
                created: new Date().toISOString(),
                id: createdTicketKey
            };
            createdTickets.push(createdTicket);
        } catch (jiraError: any) {
            console.error(`Failed to create bug ticket for ${i + 1}:`, jiraError.message);
            if (jiraError.response?.data) {
                console.error('JIRA API Error Details:', JSON.stringify(jiraError.response.data, null, 2));
            }
            // Continue with other tickets even if one fails
        }
    }

    if (createdTickets.length === 0) {
        throw new Error('Failed to create any bug tickets');
    }

    return {
        success: true,
        createdTickets,
        message: `Successfully created ${createdTickets.length} out of ${bugTickets.length} bug tickets`
    };
}