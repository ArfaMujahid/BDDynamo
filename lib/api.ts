import { z } from 'zod';

// Zod Schemas for validation
const JiraUrlSchema = z.string().url({ message: "Invalid JIRA URL" }).refine(
    (url) => url.includes('atlassian.net/browse/'),
    { message: "URL must be a valid Atlassian JIRA URL" }
);

const JiraTicketIdSchema = z.string().regex(/^[A-Z0-9]+-\d+$/, {
    message: "Invalid JIRA Ticket ID format (e.g., PROJ-123)",
});

const JiraInputSchema = z.union([JiraUrlSchema, JiraTicketIdSchema]);

export const validateJiraInput = (input: string) => {
    const trimmedInput = input.trim();
    try {
        JiraInputSchema.parse(trimmedInput);
        const isUrl = trimmedInput.startsWith('http');
        return {
            valid: true,
            type: isUrl ? 'url' : 'ticketId',
            value: trimmedInput,
        };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return { valid: false, error: error.errors[0].message };
        }
        return { valid: false, error: 'An unknown validation error occurred' };
    }
};


// API Configuration for Next.js API routes (no external server needed)
console.log('Using Next.js API routes - no external server required');

// Fetch ticket from JIRA
export const fetchTicket = async (jiraInput: string) => {
    const validation = validateJiraInput(jiraInput);
    if (!validation.valid || !validation.value) {
        throw new Error(validation.error || 'Invalid input');
    }

    const requestBody = validation.type === 'url'
        ? { url: validation.value }
        : { ticketId: validation.value };

    try {
        const response = await fetch(`/api/jira/fetch-ticket`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Server error: ${response.status}`);
        }

        const data = await response.json();
        
        // Transform JIRA API response to our TicketData interface
        return transformJiraResponse(data);
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

// Transform JIRA API response to match our TicketData interface
export const transformJiraResponse = (jiraData: any) => {
    // Transform JIRA response - handle both nested fields structure and flat structure
    console.log('=== DEBUGGING API RESPONSE ===');
    console.log('Full jiraData keys:', Object.keys(jiraData));
    if (jiraData.fields) {
        console.log('Fields keys:', Object.keys(jiraData.fields));
        console.log('issuelinks:', jiraData.fields.issuelinks);
        if (jiraData.fields.issuelinks) {
            jiraData.fields.issuelinks.forEach((link: any, index: number) => {
                const issue = link.outwardIssue || link.inwardIssue;
                console.log(`Link ${index}:`, {
                    key: issue?.key,
                    type: issue?.fields?.issuetype?.name,
                    summary: issue?.fields?.summary
                });
            });
        }
        console.log('linkedIssues:', jiraData.linkedIssues);
    }
    console.log('=== END DEBUG ===');
    
    const formatRichText = (field: any) => {
        if (!field || !field.content) return 'N/A';
        let text = '';
        field.content.forEach((block: any) => {
            if (block.content) {
                block.content.forEach((span: any) => {
                    if (span.text) {
                        text += span.text;
                    }
                });
                text += '\n';
            }
        });
        return text.trim() || 'N/A';
    };

    const getField = (obj: any, path: string, defaultValue: any = 'N/A') => {
        try {
            const value = path.split('.').reduce((o, p) => {
                if (o === null || o === undefined) return null;
                // Handle array indices in the path, e.g., "fixVersions.0.name"
                if (/^\d+$/.test(p)) {
                    // p is an array index
                    const result = Array.isArray(o) ? o[parseInt(p, 10)] : null;
                    return result;
                }
                return o[p];
            }, obj);
            
            return value === null || value === undefined ? defaultValue : value;
        } catch (error) {
            return defaultValue;
        }
    };

    // Check if data has nested 'fields' structure or is flat
    const hasFieldsStructure = jiraData.fields !== undefined;
    
    const transformedData = {
        id: jiraData.key || jiraData.id,
        key: jiraData.key,
        title: hasFieldsStructure ? getField(jiraData, 'fields.summary') : getField(jiraData, 'title'),
        description: hasFieldsStructure ? formatRichText(getField(jiraData, 'fields.description', null)) : getField(jiraData, 'description'),
        acceptanceCriteria: hasFieldsStructure ? formatRichText(getField(jiraData, 'fields.customfield_10429', null)) : getField(jiraData, 'acceptanceCriteria'),
        status: hasFieldsStructure ? getField(jiraData, 'fields.status.name') : getField(jiraData, 'status'),
        priority: hasFieldsStructure ? getField(jiraData, 'fields.priority.name') : getField(jiraData, 'priority'),
        assignee: hasFieldsStructure ? getField(jiraData, 'fields.assignee.displayName') : getField(jiraData, 'assignee'),
        qaEngineer: hasFieldsStructure ? getField(jiraData, 'fields.customfield_10633.displayName') : getField(jiraData, 'qaEngineer'),
        reporter: hasFieldsStructure ? getField(jiraData, 'fields.reporter.displayName') : getField(jiraData, 'reporter'),
        storyPoints: hasFieldsStructure ? getField(jiraData, 'fields.customfield_10040') : getField(jiraData, 'storyPoints'),
        sprint: hasFieldsStructure ? getField(jiraData, 'fields.customfield_10020.0.name') : getField(jiraData, 'sprint'),
        epic: hasFieldsStructure ? getField(jiraData, 'fields.customfield_10014', undefined) : getField(jiraData, 'epic', undefined),
        team: hasFieldsStructure ? getField(jiraData, 'fields.customfield_10001.name') : getField(jiraData, 'team'),
        fixVersion: hasFieldsStructure ? getField(jiraData, 'fields.fixVersions.0.name') : getField(jiraData, 'fixVersion'),
        issueType: hasFieldsStructure ? getField(jiraData, 'fields.issuetype.name') : getField(jiraData, 'issueType'),
        created: hasFieldsStructure ? getField(jiraData, 'fields.created') : getField(jiraData, 'created'),
        updated: hasFieldsStructure ? getField(jiraData, 'fields.updated') : getField(jiraData, 'updated'),
        components: hasFieldsStructure ? getField(jiraData, 'fields.components', []).map((c: any) => c.name || c) : getField(jiraData, 'components', []),
        labels: hasFieldsStructure ? getField(jiraData, 'fields.labels', []) : getField(jiraData, 'labels', []),
        linkedIssues: hasFieldsStructure ?
            getField(jiraData, 'fields.issuelinks', [])
                .map((link: any) => {
                    const issue = link.outwardIssue || link.inwardIssue;
                    const issueType = issue?.fields?.issuetype?.name?.toLowerCase();
                    
                    return {
                        id: issue?.key,
                        key: issue?.key,
                        summary: issue?.fields?.summary,
                        status: issue?.fields?.status?.name,
                        type: issue?.fields?.issuetype?.name,
                        relationship: link.type?.outward || link.type?.inward || 'related',
                        url: `https://yourcompany.atlassian.net/browse/${issue?.key}`
                    };
                })
                .filter((issue: any) => {
                    if (!issue.id || !issue.type) return false;
                    const issueType = issue.type.toLowerCase();
                    return issueType.includes('test') || issueType.includes('test case');
                }) :
            getField(jiraData, 'linkedIssues', [])
                .filter((issue: any) => {
                    if (!issue.type) return false;
                    const issueType = issue.type.toLowerCase();
                    return issueType.includes('test') || issueType.includes('test case');
                }),
        attachments: hasFieldsStructure ? getField(jiraData, 'fields.attachment', []).map((att: any) => ({
            id: att.id,
            filename: att.filename,
            size: att.size,
            created: att.created,
            author: att.author?.displayName || att.author,
            mimeType: att.mimeType,
            downloadUrl: att.content || att.downloadUrl
        })) : getField(jiraData, 'attachments', []).map((att: any) => ({
            ...att,
            downloadUrl: att.content || att.downloadUrl
        })),
        comments: hasFieldsStructure ? getField(jiraData, 'fields.comment.comments', []).map((comment: any) => ({
            id: comment.id,
            author: comment.author?.displayName || comment.author,
            body: formatRichText(comment.body),
            created: comment.created,
            updated: comment.updated
        })) : getField(jiraData, 'comments', []),
        worklog: hasFieldsStructure ? getField(jiraData, 'fields.worklog.worklogs', []).map((work: any) => ({
            id: work.id,
            author: work.author?.displayName || work.author,
            timeSpent: work.timeSpent,
            description: work.comment || work.description,
            started: work.started
        })) : getField(jiraData, 'worklog', []),
        customFields: hasFieldsStructure ? Object.keys(jiraData.fields || {})
            .filter(key => key.startsWith('customfield_'))
            .map(key => ({
                id: key,
                name: getCustomFieldName(key),
                value: String(jiraData.fields[key] || '')
            })) : getField(jiraData, 'customFields', []),
        resolution: hasFieldsStructure ? getField(jiraData, 'fields.resolution.name', undefined) : getField(jiraData, 'resolution', undefined),
        dueDate: hasFieldsStructure ? getField(jiraData, 'fields.duedate', undefined) : getField(jiraData, 'dueDate', undefined),
        environment: hasFieldsStructure ? getField(jiraData, 'fields.environment', undefined) : getField(jiraData, 'environment', undefined),
        affectedVersions: hasFieldsStructure ? getField(jiraData, 'fields.versions', []).map((v: any) => v.name || v) : getField(jiraData, 'affectedVersions', []),
        fixVersions: hasFieldsStructure ? getField(jiraData, 'fields.fixVersions', []).map((v: any) => v.name || v) : getField(jiraData, 'fixVersions', [])
    };
    
    
    return transformedData;
};

// Map custom field IDs to readable names
const getCustomFieldName = (fieldId: string): string => {
    const fieldMap: { [key: string]: string } = {
        'customfield_10040': 'Story Points',
        'customfield_10020': 'Sprint',
        'customfield_10001': 'Team',
        'customfield_10633': 'QA Engineer',
        'customfield_10429': 'Acceptance Criteria'
    };
    return fieldMap[fieldId] || fieldId;
};

// Mock data for development/testing
const getMockTicketData = (ticketId: string) => {
    return {
        id: ticketId,
        title: "Implement user authentication system with multi-factor authentication",
        description: "Create a comprehensive user authentication system that includes login, registration, password reset, and multi-factor authentication. The system should support email verification, social login options, and secure session management with proper error handling and audit logging.",
        status: "In Progress",
        priority: "High",
        assignee: "John Doe",
        reporter: "Jane Smith",
        qaEngineer: "Sarah Wilson",
        created: "2024-01-15T10:30:00Z",
        updated: "2024-01-20T14:45:00Z",
        components: ["Authentication", "Security", "User Management", "API", "Database"],
        labels: ["backend", "security", "user-management", "mfa", "critical", "high-priority", "oauth2"],
        linkedIssues: [
            {
                id: "PROJ-124",
                key: "PROJ-124",
                summary: "Setup OAuth2 integration",
                status: "To Do",
                type: "Task",
                relationship: "blocks",
                url: "https://yourcompany.atlassian.net/browse/PROJ-124"
            },
            {
                id: "PROJ-125",
                key: "PROJ-125",
                summary: "Database schema for user authentication",
                status: "In Progress",
                type: "Story",
                relationship: "relates to",
                url: "https://yourcompany.atlassian.net/browse/PROJ-125"
            },
            {
                id: "PROJ-126",
                key: "PROJ-126",
                summary: "Security audit requirements",
                status: "Done",
                type: "Epic",
                relationship: "is blocked by",
                url: "https://yourcompany.atlassian.net/browse/PROJ-126"
            }
        ],
        attachments: [
            {
                id: "att1",
                filename: "auth-flow-diagram.png",
                size: 245760,
                created: "2024-01-16T09:15:00Z",
                author: "John Doe",
                mimeType: "image/png",
                downloadUrl: "https://example.com/attachments/auth-flow-diagram.png"
            }
        ],
        comments: [
            {
                id: "c1",
                author: "Jane Smith",
                body: "Please ensure we follow OWASP guidelines for password security.",
                created: "2024-01-16T11:20:00Z"
            }
        ],
        worklog: [
            {
                id: "w1",
                author: "John Doe",
                timeSpent: "4h",
                description: "Initial research and architecture design",
                started: "2024-01-16T09:00:00Z"
            }
        ],
        customFields: [
            {
                id: "cf1",
                name: "Story Points",
                value: "13"
            },
            {
                id: "cf2",
                name: "Sprint",
                value: "Sprint 24"
            }
        ],
        resolution: undefined,
        dueDate: "2024-02-15T23:59:59Z",
        environment: "Development, Staging, Production",
        affectedVersions: ["1.0.0", "1.1.0"],
        fixVersions: ["1.2.0"]
    };
};


// Generate BDD test cases
export const generateBDDTests = async (ticketData: any) => {
    if (!ticketData) {
        throw new Error('No ticket data available');
    }

    // Get the selected model from localStorage
    const selectedModel = typeof window !== 'undefined'
        ? localStorage.getItem('selectedLLMModel')
        : null;

    console.log('Attempting to generate BDD tests for ticket:', ticketData.id);
    console.log('Using selected model:', selectedModel || 'default (gpt-4o)');
    console.log('Using Next.js API routes');
    
    const response = await fetch(`/api/jira/generate-bdd-tests`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            ticketData: ticketData,
            ticketKey: ticketData.id || ticketData.key,
            model: selectedModel || 'gpt-4o' // Pass the selected model or default
        })
    });

    if (!response.ok) {
        let errorData;
        try {
            errorData = await response.json();
        } catch (jsonError) {
            console.error('Failed to parse error response as JSON:', jsonError);
            throw new Error(`API call failed with status ${response.status}: ${response.statusText}`);
        }
        
        console.error('API Error Response:', errorData);
        const errorMessage = errorData.error || `API call failed with status ${response.status}`;
        const errorDetails = errorData.details ? ` Details: ${JSON.stringify(errorData.details)}` : '';
        throw new Error(errorMessage + errorDetails);
    }

    let data;
    try {
        // First get the raw response text to debug what we're receiving
        const responseText = await response.text();
        console.log('Raw response from server:', responseText);
        
        // Try to parse the JSON
        data = JSON.parse(responseText);
    } catch (jsonError) {
        console.error('Failed to parse success response as JSON:', jsonError);
        
        // Get the raw response text for debugging if we haven't already
        let rawResponse = '';
        try {
            const responseClone = response.clone();
            rawResponse = await responseClone.text();
        } catch (e) {
            rawResponse = 'Could not read response text';
        }
        
        console.error('Raw response that failed to parse:', rawResponse);
        throw new Error(`Invalid JSON response from server: ${jsonError instanceof Error ? jsonError.message : 'Unknown error'}`);
    }
    
    // Extract overall analysis if provided by AI
    const overallAnalysis = data.overallAnalysis || {
        averageConfidence: 85,
        highPriorityCount: 0,
        totalTestCases: data.testCases?.length || 0,
        coverageAssessment: 'Standard test coverage generated',
        recommendedFocus: 'Review and prioritize test cases based on business requirements'
    };
    
    const processedTestCases = data.testCases.map((tc: any, index: number) => {
        // 🔍 DIAGNOSTIC: Log original test case structure
        console.log(`🔍 FRONTEND PROCESSING: Test Case ${index + 1} (${tc.title})`);
        console.log('   Original steps from AI:', tc.steps);
        console.log('   Has legacy format?', !!(tc.given || tc.when || tc.then));
        
        // ✅ FIXED: Preserve mixed order format from AI
        let steps = [];
        
        // Prioritize the new mixed order format (steps array) over legacy format
        if (tc.steps && Array.isArray(tc.steps) && tc.steps.length > 0) {
            console.log('✅ Using new mixed order format from AI - preserving original sequence');
            const originalSequence = tc.steps.map((s: any, i: number) => `${i + 1}. ${s.type}`).join(' → ');
            console.log(`   Original sequence: ${originalSequence}`);
            
            // Preserve the exact order and structure from AI
            steps = tc.steps.map((step: any) => ({
                type: step.type.toUpperCase(), // Normalize to uppercase
                description: step.description || step.text || '',
                text: step.description || step.text || '' // Maintain compatibility
            }));
        }
        // Only fall back to legacy format if no steps array is provided
        else if (tc.given || tc.when || tc.then) {
            console.log('⚠️ FALLBACK: Using legacy format conversion (mixed order not available)');
            steps = [];
            
            // Split given/when/then strings by newlines and create step objects
            if (tc.given) {
                const givenSteps = tc.given.split('\n').filter((step: string) => step.trim());
                givenSteps.forEach((step: string) => {
                    const cleanStep = step.replace(/^(Given|And)\s*/i, '').trim();
                    if (cleanStep) {
                        steps.push({ type: 'GIVEN', description: cleanStep, text: cleanStep });
                    }
                });
            }
            
            if (tc.when) {
                const whenSteps = tc.when.split('\n').filter((step: string) => step.trim());
                whenSteps.forEach((step: string) => {
                    const cleanStep = step.replace(/^(When|And)\s*/i, '').trim();
                    if (cleanStep) {
                        steps.push({ type: 'WHEN', description: cleanStep, text: cleanStep });
                    }
                });
            }
            
            if (tc.then) {
                const thenSteps = tc.then.split('\n').filter((step: string) => step.trim());
                thenSteps.forEach((step: string) => {
                    const cleanStep = step.replace(/^(Then|And)\s*/i, '').trim();
                    if (cleanStep) {
                        steps.push({ type: 'THEN', description: cleanStep, text: cleanStep });
                    }
                });
            }
        }
        
        // 🔍 DIAGNOSTIC: Log final step sequence
        const finalSequence = steps.map((s: any, i: number) => `${i + 1}. ${s.type}`).join(' → ');
        console.log(`   Final sequence: ${finalSequence}`);
        
        const confidence = tc.confidence || 85;
        const priority = tc.testPriority || tc.priority || 'Normal';
        
        // Only pre-select test cases with confidence > 90% AND priority = "Critical" or "High"
        const shouldSelect = confidence > 90 && (priority === 'Critical' || priority === 'High');
        
        return {
            id: `tc-${index}`,
            title: tc.title || tc.name || `Test Case ${index + 1}`,
            type: tc.type || 'Functional',
            priority: priority,
            tags: tc.tags || [],
            scenario: tc.scenario || tc.description || '',
            steps: steps,
            selected: shouldSelect,
            confidence: confidence,
            confidenceReason: tc.confidenceReason || 'Standard confidence level',
            testPriority: priority,
            priorityReason: tc.priorityReason || 'Standard priority assessment',
            riskLevel: tc.riskLevel || 'Medium',
            automationFeasibility: tc.automationFeasibility || 'Medium'
        };
    });
    
    // Add overall analysis to the result
    return {
        testCases: processedTestCases,
        analysis: overallAnalysis
    };
};

// Create JIRA tickets
export const createJiraTickets = async (selectedTestCases: any[], parentTicketId: string, createAsSubtasks: boolean, ticketData?: any) => {
    const endpoint = createAsSubtasks ? '/api/jira/create-bdd-subtasks' : '/api/jira/create-test-tickets';
    
    // Extract sprint and fix version from ticket data if available
    const sprint = ticketData?.sprint || undefined;
    const fixVersion = ticketData?.fixVersion || (ticketData?.fixVersions && ticketData.fixVersions.length > 0 ? ticketData.fixVersions[0] : undefined);
    
    const requestBody = {
        testCases: selectedTestCases,
        parentTicketKey: parentTicketId,
        sprint: sprint,
        fixVersion: fixVersion
    };

    console.log('Creating JIRA tickets with payload:', {
        endpoint,
        testCaseCount: selectedTestCases.length,
        parentTicketKey: parentTicketId,
        sprint,
        fixVersion,
        createAsSubtasks
    });

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create JIRA tickets');
    }

    return response.json();
};

export const loadCurrentConfiguration = async () => {
    const response = await fetch(`/api/jira/config`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        }
    });
    if (!response.ok) {
        throw new Error('Failed to load configuration');
    }
    return response.json();
};

export const saveConfiguration = async (newConfig: { jiraHost: string; jiraUsername: string; jiraApiToken: string; }) => {
    const response = await fetch(`/api/jira/config`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(newConfig)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save configuration');
    }
    return response.json();
};

// MCP Tool functions
export const callMcpTool = async (toolName: string, input: any) => {
    const response = await fetch(`/api/mcp/tools`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ toolName, input })
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to call MCP tool');
    }
    return response.json();
};

export const getAvailableMcpTools = async () => {
    const response = await fetch(`/api/mcp/tools`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        }
    });

    if (!response.ok) {
        throw new Error('Failed to get available MCP tools');
    }
    return response.json();
};

export const getAvailableModels = async () => {
    const response = await fetch(`/api/jira/available-models`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        }
    });

    if (!response.ok) {
        throw new Error('Failed to get available models');
    }
    return response.json();
};