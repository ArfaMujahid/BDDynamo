import { z } from "zod";
import axios, { AxiosError } from 'axios';

// Environment variables
const {
    JIRA_HOST,
    JIRA_USERNAME,
    JIRA_API_TOKEN,
    OPENAI_API_KEY,
    GEMINI_API_KEY,
    CUSTOM_AI_API_URL,
    CUSTOM_AI_API_KEY
} = process.env;

// Create HTTP client for custom AI API
export const customAIClient = axios.create({
    baseURL: CUSTOM_AI_API_URL,
    headers: {
        'Authorization': `Bearer ${CUSTOM_AI_API_KEY}`,
        'Content-Type': 'application/json'
    }
});

// JIRA API client
export const jiraApi = axios.create({
    baseURL: `https://${JIRA_HOST}/rest/api/3`,
    headers: {
        'Authorization': `Basic ${Buffer.from(`${JIRA_USERNAME}:${JIRA_API_TOKEN}`).toString('base64')}`,
        'Accept': 'application/json'
    }
});

// Helper function to get sprint ID by name
export async function getSprintIdByName(sprintName: string, projectKey: string): Promise<number | null> {
    try {
        // Search for sprints in the project
        const response = await jiraApi.get(`/search?jql=project=${projectKey}&fields=customfield_10020&maxResults=1`);
        
        if (response.data.issues.length === 0) {
            console.warn(`No issues found in project ${projectKey} to determine sprint field format`);
            return null;
        }

        // Try different approaches to get board ID
        let boardId = null;
        
        try {
            // First try the agile API
            const boardResponse = await jiraApi.get(`/agile/1.0/board?projectKeyOrId=${projectKey}`);
            if (boardResponse.data.values && boardResponse.data.values.length > 0) {
                boardId = boardResponse.data.values[0].id;
            }
        } catch (agileError) {
            console.warn('Agile API failed, trying alternative approach:', agileError);
            
            // Fallback: try to get board from project
            try {
                const projectResponse = await jiraApi.get(`/project/${projectKey}`);
                // If we can't get boards, skip sprint assignment
                console.warn(`Could not retrieve boards for project ${projectKey}, skipping sprint assignment`);
                return null;
            } catch (projectError) {
                console.warn(`Project ${projectKey} not accessible:`, projectError);
                return null;
            }
        }

        if (!boardId) {
            console.warn(`No boards found for project ${projectKey}`);
            return null;
        }

        // Get all sprints for the board
        const sprintsResponse = await jiraApi.get(`/agile/1.0/board/${boardId}/sprint?maxResults=100`);
        
        // Find sprint by name (case-insensitive)
        const sprint = sprintsResponse.data.values.find((s: any) =>
            s.name.toLowerCase() === sprintName.toLowerCase()
        );

        if (sprint) {
            console.log(`Found sprint "${sprintName}" with ID: ${sprint.id}`);
            return sprint.id;
        } else {
            console.warn(`Sprint "${sprintName}" not found in project ${projectKey}`);
            return null;
        }
    } catch (error) {
        console.error(`Error looking up sprint "${sprintName}":`, error);
        return null;
    }
}

// Helper function to extract text from JIRA rich text format
export function extractTextFromRichText(richTextField: any): string {
    if (!richTextField || !richTextField.content) return 'N/A';
    
    let text = '';
    const extractFromContent = (content: any[]) => {
        content.forEach((block: any) => {
            if (block.content) {
                extractFromContent(block.content);
            } else if (block.text) {
                text += block.text + ' ';
            }
        });
    };
    
    extractFromContent(richTextField.content);
    return text.trim() || 'N/A';
}

// Fetch JIRA ticket with enhanced data
export async function fetchJiraTicket(ticketInput: string) {
    let finalTicketId: string;
    
    if (ticketInput.startsWith('http')) {
        // Extract ticket ID from URL
        const extractedId = ticketInput.split('/').pop();
        if (!extractedId) {
            throw new Error("Could not extract ticket ID from URL");
        }
        finalTicketId = extractedId;
    } else {
        // Use provided ticket ID directly
        finalTicketId = ticketInput;
    }

    // Fetch the main ticket data
    const response = await jiraApi.get(`/issue/${finalTicketId}`);
    const ticketData = response.data;

    // Fetch linked test cases
    let linkedTestCases: any[] = [];
    try {
        // Get issue links for the ticket
        const issueLinksResponse = await jiraApi.get(`/issue/${finalTicketId}?expand=issuelinks`);
        const issueLinks = issueLinksResponse.data.fields.issuelinks || [];
        
        // Filter for test case links and fetch their details
        for (const link of issueLinks) {
            let linkedIssue = null;
            let linkType = '';
            
            // Check if this is an inward or outward link
            if (link.inwardIssue && link.inwardIssue.fields.issuetype.name === 'Test') {
                linkedIssue = link.inwardIssue;
                linkType = link.type.inward || 'is tested by';
            } else if (link.outwardIssue && link.outwardIssue.fields.issuetype.name === 'Test') {
                linkedIssue = link.outwardIssue;
                linkType = link.type.outward || 'tests';
            }
            
            if (linkedIssue) {
                linkedTestCases.push({
                    key: linkedIssue.key,
                    summary: linkedIssue.fields.summary,
                    status: linkedIssue.fields.status.name,
                    priority: linkedIssue.fields.priority?.name || 'N/A',
                    assignee: linkedIssue.fields.assignee?.displayName || 'Unassigned',
                    url: `https://${JIRA_HOST}/browse/${linkedIssue.key}`,
                    linkType: linkType,
                    labels: linkedIssue.fields.labels || [],
                    created: linkedIssue.fields.created,
                    updated: linkedIssue.fields.updated
                });
            }
        }
    } catch (linkError) {
        console.warn('Failed to fetch linked test cases:', linkError);
        // Continue without linked test cases if there's an error
    }

    // Add linked test cases to the response
    return {
        ...ticketData,
        linkedTestCases: linkedTestCases
    };
}

// Generate BDD test cases using AI
export async function generateBDDTestCases(ticketData: any, ticketKey: string, model: string = "gpt-4o") {
    // Extract relevant information from transformed ticket data
    const summary = ticketData.title || ticketData.summary || 'Unknown';
    const description = ticketData.description || 'N/A';
    const acceptanceCriteria = ticketData.acceptanceCriteria || 'N/A';
    const issueType = ticketData.issueType || 'Story';
    const priority = ticketData.priority || 'Medium';

    // Extract attachments information with safe handling
    const attachments = Array.isArray(ticketData.attachments) ? ticketData.attachments : [];
    let attachmentsSection = '';
    
    if (attachments.length > 0) {
        const validAttachments = attachments.filter((att: any) => att && (att.filename || att.id));
        
        if (validAttachments.length > 0) {
            attachmentsSection = `

## Attachments:

The following attachments are available for this ticket and may contain important context:

${validAttachments.map((attachment: any, index: number) => {
    const filename = attachment.filename || attachment.name || `Attachment ${index + 1}`;
    const mimeType = attachment.mimeType || attachment.contentType || 'Unknown type';
    const size = attachment.size ? Math.round(attachment.size / 1024) + ' KB' : 'Unknown size';
    const created = attachment.created ?
        (new Date(attachment.created).toLocaleDateString() || 'Unknown date') : 'Unknown date';
    const author = attachment.author || attachment.uploader || 'Unknown author';
    
    return `
${index + 1}. **${filename}** (${mimeType})
   - Size: ${size}
   - Created: ${created}
   - Author: ${author}`;
}).join('')}

**Note**: Consider these attachments when generating test cases as they may contain wireframes, mockups, technical specifications, or other relevant documentation that could inform test scenarios.

`;
        }
    }

    // Extract comments information with safe handling
    const comments = Array.isArray(ticketData.comments) ? ticketData.comments : [];
    let commentsSection = '';
    
    if (comments.length > 0) {
        const validComments = comments.filter((comment: any) => comment && (comment.body || comment.content));
        
        if (validComments.length > 0) {
            commentsSection = `

## Comments & Discussions:

The following comments provide additional context and clarifications:

${validComments.slice(0, 5).map((comment: any, index: number) => {
    const author = comment.author || comment.user || comment.creator || 'Unknown author';
    const created = comment.created || comment.createdDate || comment.timestamp;
    const createdDate = created ?
        (new Date(created).toLocaleDateString() || 'Unknown date') : 'Unknown date';
    const body = comment.body || comment.content || comment.text || 'No content available';
    
    return `
**Comment ${index + 1}** by ${author} (${createdDate}):
${body}`;
}).join('\n')}

${validComments.length > 5 ? `\n**Note**: Showing first 5 of ${validComments.length} comments. Additional comments may contain further clarifications.` : ''}

**Important**: Use these comments to understand edge cases, clarifications, and additional requirements that may not be explicitly stated in the description or acceptance criteria.

`;
        }
    }

    // Extract existing linked test cases information with safe handling
    const linkedTestCases = Array.isArray(ticketData.linkedTestCases) ? ticketData.linkedTestCases : [];
    let existingTestCasesSection = '';
    
    if (linkedTestCases.length > 0) {
        const validTestCases = linkedTestCases.filter((testCase: any) => testCase && (testCase.key || testCase.id));
        
        if (validTestCases.length > 0) {
            existingTestCasesSection = `

## IMPORTANT: Existing Linked Test Cases

The following test cases are ALREADY CREATED and linked to this ticket. DO NOT generate similar or duplicate test cases:

${validTestCases.map((testCase: any, index: number) => {
    const key = testCase.key || testCase.id || `Test Case ${index + 1}`;
    const summary = testCase.summary || testCase.title || 'No summary available';
    const status = testCase.status || 'Unknown status';
    const priority = testCase.priority || 'Unknown priority';
    const assignee = testCase.assignee || 'Unassigned';
    const labels = Array.isArray(testCase.labels) ? testCase.labels.join(', ') : 'No labels';
    const linkType = testCase.linkType || testCase.relationship || 'Related';
    
    return `
${index + 1}. **${key}**: ${summary}
   - Status: ${status}
   - Priority: ${priority}
   - Assignee: ${assignee}
   - Labels: ${labels}
   - Link Type: ${linkType}`;
}).join('')}

**CRITICAL INSTRUCTION**: You MUST avoid generating test cases that are similar to or duplicate the existing ones listed above. Focus on creating NEW, DIFFERENT test scenarios that complement the existing test coverage but do not overlap with what's already been created.

`;
        }
    }

    // Extract additional context information with safe handling
    const components = Array.isArray(ticketData.components) ? ticketData.components : [];
    const labels = Array.isArray(ticketData.labels) ? ticketData.labels : [];
    const fixVersions = Array.isArray(ticketData.fixVersions) ? ticketData.fixVersions : [];
    
    let additionalContextSection = '';
    
    if (components.length > 0 || labels.length > 0 || fixVersions.length > 0 || ticketData.environment) {
        additionalContextSection = `

## Additional Context:

`;
        
        if (components.length > 0) {
            additionalContextSection += `**Components**: ${components.join(', ')}\n`;
        }
        
        if (labels.length > 0) {
            additionalContextSection += `**Labels**: ${labels.join(', ')}\n`;
        }
        
        if (fixVersions.length > 0) {
            additionalContextSection += `**Fix Versions**: ${fixVersions.join(', ')}\n`;
        }
        
        if (ticketData.environment && ticketData.environment !== 'N/A') {
            additionalContextSection += `**Environment**: ${ticketData.environment}\n`;
        }
        
        additionalContextSection += `\n**Note**: Consider these technical details when generating test cases as they may affect testing scope and environment requirements.\n\n`;
    }

    // Create enhanced prompt for AI with proper BDD structure
    const createPrompt = (maxTestCases: number = 5) => `
You are a senior QA expert specializing in BDD (Behavior Driven Development) test case generation with extensive experience in creating comprehensive test scenarios.

Generate ${maxTestCases} detailed BDD test cases for the following JIRA ticket:

**Ticket**: ${ticketKey}
**Summary**: ${summary}
**Issue Type**: ${issueType}
**Priority**: ${priority}

**Description**:
${description}

**Acceptance Criteria**:
${acceptanceCriteria}
${attachmentsSection}${commentsSection}${additionalContextSection}${existingTestCasesSection}
## BDD Test Case Generation Guidelines:

### Context Analysis:
- Analyze the description, acceptance criteria, attachments, and comments to understand the full scope
- Consider edge cases and scenarios mentioned in comments
- Look for technical details in attachments that might affect testing
- Identify user workflows and business processes

### BDD Structure Requirements:
- **CRITICAL: USE MIXED ORDER APPROACH**: Steps MUST follow the natural user workflow, NOT traditional grouped format
  - ✅ CORRECT: GIVEN → WHEN → THEN → AND → GIVEN → WHEN → THEN (natural flow with AND)
  - ✅ CORRECT: GIVEN → AND → WHEN → THEN → WHEN → AND → THEN (using AND for continuity)
  - ❌ WRONG: GIVEN → GIVEN → GIVEN → WHEN → WHEN → THEN → THEN (grouped format)
- **GIVEN**: Set up the initial context/preconditions (user state, system state, data setup)
- **WHEN**: Describe the specific action/trigger being tested
- **THEN**: Define the expected outcome/verification points
- **AND**: Continue the logical flow of the previous step type - USE LIBERALLY for readability
  - After GIVEN: AND sets up additional context
  - After WHEN: AND describes additional actions
  - After THEN: AND verifies additional outcomes
- **BEST PRACTICE**: Use AND to create natural, readable flows like:
  - GIVEN initial setup → AND additional context → WHEN action → AND follow-up action → THEN result → AND additional verification
- **MANDATORY**: Arrange steps to mirror actual user experience - context, action, verification should be grouped together logically
- **FORBIDDEN**: Do NOT group all GIVENs together, then all WHENs, then all THENs - this destroys the natural workflow

### Test Case Quality:
- Generate exactly ${maxTestCases} comprehensive test cases covering different scenarios
- Include positive, negative, and edge case scenarios
- Consider different user roles and permissions if applicable
- Focus on business value and user experience
- Ensure test cases are specific, measurable, and executable

### Confidence and Priority Scoring:
For each test case, calculate and provide:

**Confidence Score (0-100%)**: How confident you are that this test case is:
- **90-100%**: Crystal clear requirements, well-defined acceptance criteria, complete context
- **80-89%**: Clear requirements with minor ambiguities, good context available
- **70-79%**: Moderately clear requirements, some context missing or unclear
- **60-69%**: Requirements have significant ambiguities, limited context
- **50-59%**: Vague requirements, substantial assumptions needed
- **Below 50%**: Highly uncertain, major gaps in understanding

**Test Priority (Critical/High/Normal/Medium/Low)**: Business impact and testing importance:
- **Critical**: Core functionality, user-blocking issues, security/data integrity, system failures
- **High**: Important features, significant user impact, business-critical workflows
- **Normal**: Standard functionality, typical user scenarios, regular business operations
- **Medium**: Moderate impact features, nice-to-have functionality, minor improvements
- **Low**: Edge cases, minor features, cosmetic issues, rarely used functionality

**Calculation Factors**:
- Requirement clarity and completeness
- Acceptance criteria specificity
- Available context (comments, attachments, discussions)
- Business impact and user experience effect
- Technical complexity and risk level
- Coverage of critical user workflows

### Response Format:
Return a JSON object with this exact structure:
{
  "testCases": [
    {
      "title": "Clear, descriptive test case title that explains the scenario",
      "tags": ["test-type", "scenario-type", "priority", "automation-type"],
      "steps": [
        {
          "type": "GIVEN",
          "description": "Initial context setup"
        },
        {
          "type": "AND",
          "description": "Additional context or precondition"
        },
        {
          "type": "WHEN",
          "description": "Primary action being performed"
        },
        {
          "type": "AND",
          "description": "Follow-up action or additional step"
        },
        {
          "type": "THEN",
          "description": "Expected outcome"
        },
        {
          "type": "AND",
          "description": "Additional verification or side effect"
        }
      ],
      "confidence": 85,
      "confidenceReason": "Clear acceptance criteria and good context from comments, minor ambiguity in edge case handling",
      "testPriority": "High",
      "priorityReason": "Core user workflow that directly impacts user experience and business value",
      "riskLevel": "Medium",
      "automationFeasibility": "High"
    }
  ],
  "overallAnalysis": {
    "averageConfidence": 82,
    "highPriorityCount": 3,
    "totalTestCases": ${maxTestCases},
    "coverageAssessment": "Comprehensive coverage of main scenarios with good edge case handling",
    "recommendedFocus": "Prioritize high-confidence, high-priority test cases for immediate implementation"
  }
}

Generate test cases that follow proper BDD syntax with Given/When/Then/And keywords and can be immediately understood and executed by a QA engineer.
`;

    const prompt = createPrompt(5);

// Calculate dynamic token limit based on prompt content
const calculateTokenLimit = (promptText: string, systemMessage: string): number => {
    // Rough estimation: 1 token ≈ 4 characters for English text
    const inputTokens = Math.ceil((promptText.length + systemMessage.length) / 4);
    
    // Base response tokens needed for JSON structure
    const baseResponseTokens = 500; // For JSON structure, metadata, etc.
    
    // Estimate tokens per test case (title, steps, confidence, etc.)
    const tokensPerTestCase = 300;
    
    // Target 3-7 test cases, use 5 as average
    const expectedTestCases = 5;
    const estimatedResponseTokens = baseResponseTokens + (tokensPerTestCase * expectedTestCases);
    
    // Add 20% buffer for safety
    const totalEstimatedTokens = Math.ceil((inputTokens + estimatedResponseTokens) * 1.2);
    
    // Set reasonable bounds
    const minTokens = 2000;
    const maxTokens = 8000;
    
    const calculatedTokens = Math.max(minTokens, Math.min(maxTokens, totalEstimatedTokens));
    
    console.log('Token calculation:', {
        inputTokens,
        estimatedResponseTokens,
        totalEstimatedTokens,
        finalTokenLimit: calculatedTokens
    });
    
    return calculatedTokens;
};

// Helper function to detect if BDD steps are in traditional grouped order
function isStepsGrouped(stepTypes: string[]): boolean {
    if (stepTypes.length < 3) return false;
    
    // Find the last occurrence of each step type
    const lastGiven = stepTypes.lastIndexOf('GIVEN');
    const lastWhen = stepTypes.lastIndexOf('WHEN');
    const lastThen = stepTypes.lastIndexOf('THEN');
    
    // In grouped order: all GIVENs come before all WHENs, which come before all THENs
    // If we have all three types, check if they follow this pattern
    if (lastGiven >= 0 && lastWhen >= 0 && lastThen >= 0) {
        return lastGiven < lastWhen && lastWhen < lastThen;
    }
    
    // If we only have two types, check their order
    if (lastGiven >= 0 && lastWhen >= 0) {
        return lastGiven < lastWhen;
    }
    if (lastWhen >= 0 && lastThen >= 0) {
        return lastWhen < lastThen;
    }
    
    return false; // Single type or no clear pattern
}

const systemMessage = "You are a senior QA expert who generates high-quality, comprehensive BDD test cases. Always respond with valid JSON. Focus on creating thorough test coverage that considers all aspects of the requirement including edge cases and user workflows.";

// Retry mechanism with reduced test cases if needed
const attemptGeneration = async (testCaseCount: number, attempt: number = 1): Promise<any> => {
    const currentPrompt = createPrompt(testCaseCount);
    const dynamicTokenLimit = calculateTokenLimit(currentPrompt, systemMessage);
    
    console.log(`Attempt ${attempt}: Generating ${testCaseCount} test cases with ${dynamicTokenLimit} tokens`);
    
    try {
        const response = await customAIClient.post('/chat/completions', {
            model: model,
            messages: [
                {
                    role: "system",
                    content: systemMessage
                },
                { role: "user", content: currentPrompt }
            ],
            max_tokens: dynamicTokenLimit,
            temperature: 0.3,
        });
        
        return response;
    } catch (error) {
        // If we get a token limit error and this isn't our last attempt, try with fewer test cases
        if (attempt < 3 && testCaseCount > 2 &&
            (error instanceof AxiosError &&
             (error.response?.status === 400 || error.message.includes('token')))) {
            console.warn(`Token limit hit, retrying with ${testCaseCount - 2} test cases`);
            return attemptGeneration(testCaseCount - 2, attempt + 1);
        }
        throw error;
    }
};

try {
    const response = await attemptGeneration(5); // Start with 5 test cases

        let responseText = response.data.choices[0]?.message?.content;
        if (!responseText) throw new Error('No response from AI API');
        
        console.log('Raw AI response:', responseText);
        
        // Clean up response text - more comprehensive cleanup
        responseText = responseText.trim();
        
        // Remove markdown code blocks
        responseText = responseText.replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1').trim();
        responseText = responseText.replace(/```(?:json)?\s*([\s\S]*?)\s*```/gi, '$1').trim();
        
        // Remove backticks
        responseText = responseText.replace(/^`+|`+$/g, '').trim();
        
        // Remove leading "json" text if present
        responseText = responseText.replace(/^json\s*/i, '').trim();
        
        // Find the first { and last } to extract just the JSON object
        const firstBrace = responseText.indexOf('{');
        const lastBrace = responseText.lastIndexOf('}');
        
        if (firstBrace !== -1 && lastBrace !== -1 && firstBrace < lastBrace) {
            responseText = responseText.substring(firstBrace, lastBrace + 1);
        }
        
        console.log('Cleaned response text:', responseText);
        
        // Check if the response appears to be truncated
        const isTruncated = !responseText.trim().endsWith('}') ||
                           (responseText.includes('"testCases"') && !responseText.includes('"overallAnalysis"'));
        
        if (isTruncated) {
            console.warn('Response appears to be truncated. Length:', responseText.length);
            throw new Error('AI response was truncated. Try reducing the prompt complexity or increasing max_tokens.');
        }
        
        try {
            const parsedResponse = JSON.parse(responseText);
            
            // Log BDD step order analysis for debugging
            console.log('Analyzing BDD step order in AI response...');
            if (parsedResponse.testCases && Array.isArray(parsedResponse.testCases)) {
                parsedResponse.testCases.forEach((testCase: any, tcIndex: number) => {
                    if (testCase.steps && Array.isArray(testCase.steps)) {
                        const stepSequence = testCase.steps.map((step: any, stepIndex: number) =>
                            `${stepIndex + 1}. ${step.type}`
                        ).join(' → ');
                        console.log(`Test Case ${tcIndex + 1}: ${stepSequence}`);
                        
                        // Check if it's mixed order (not grouped)
                        const stepTypes = testCase.steps.map((step: any) => step.type);
                        const isGrouped = isStepsGrouped(stepTypes);
                        const isMixed = !isGrouped && stepTypes.length > 3;
                        
                        console.log(`   Analysis: ${isMixed ? 'Mixed Order ✅' : isGrouped ? 'Grouped Order' : 'Simple Sequence'}`);
                    }
                });
            }
            
            return parsedResponse;
        } catch (parseError) {
            console.error('JSON Parse Error:', parseError);
            console.error('Failed to parse response:', responseText);
            console.error('Response length:', responseText.length);
            
            // Check if it's a truncation issue
            if (parseError instanceof SyntaxError && parseError.message.includes('Unexpected end of JSON input')) {
                throw new Error('AI response was truncated mid-JSON. Increase max_tokens or simplify the prompt.');
            }
            
            throw new Error(`Invalid JSON response from AI: ${parseError instanceof Error ? parseError.message : 'Unknown parse error'}`);
        }
    } catch (aiError) {
        console.error('AI API Error Details:', aiError);
        if (aiError instanceof Error) {
            console.error('Error message:', aiError.message);
        }
        if (aiError instanceof AxiosError && aiError.response) {
            console.error('AI API Error Response:', JSON.stringify(aiError.response.data, null, 2));
        }
        const errorMessage = aiError instanceof Error ? aiError.message : 'Unknown error';
        throw new Error(`AI API call failed: ${errorMessage}`);
    }
}

// Create JIRA test tickets
export async function createJiraTestTickets(
    testCases: any[], 
    parentTicketKey: string, 
    sprint?: string, 
    fixVersion?: string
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
    const projectKey = parentTicketKey.split('-')[0];
    const parentTicketUrl = `https://${JIRA_HOST}/browse/${parentTicketKey}`;

    for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        
        // Enhanced BDD labels
        const bddLabels = [
            'BDD_Feature',
            'BDD_Scenario',
            ...(testCase.tags || [])
        ];

        // Create enhanced description
        const descriptionContent = [
            {
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "BDD Test Case",
                        marks: [{ type: "strong" }]
                    }
                ]
            },
            {
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "Linked User Story: ",
                        marks: [{ type: "strong" }]
                    },
                    {
                        type: "text",
                        text: parentTicketUrl,
                        marks: [{ type: "link", attrs: { href: parentTicketUrl } }]
                    }
                ]
            },
            {
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "Test Scenario:",
                        marks: [{ type: "strong" }]
                    }
                ]
            },
            {
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: testCase.scenario || testCase.description || "Verify the functionality described in the test case title.",
                        marks: []
                    }
                ]
            },
            {
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "BDD Test Steps:",
                        marks: [{ type: "strong" }]
                    }
                ]
            }
        ];

        // Add mixed BDD steps in their original order
        if (testCase.steps && Array.isArray(testCase.steps)) {
            testCase.steps.forEach((step: any, index: number) => {
                descriptionContent.push({
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: `${step.type.toUpperCase()}: ${step.description || step.text}`,
                            marks: []
                        }
                    ]
                });
            });
        } else {
            // Fallback for legacy format
            if (testCase.given) {
                descriptionContent.push({
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: `GIVEN: ${testCase.given}`,
                            marks: []
                        }
                    ]
                });
            }
            if (testCase.when) {
                descriptionContent.push({
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: `WHEN: ${testCase.when}`,
                            marks: []
                        }
                    ]
                });
            }
            if (testCase.then) {
                descriptionContent.push({
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: `THEN: ${testCase.then}`,
                            marks: []
                        }
                    ]
                });
            }
        }

        // Add spacing before tags
        descriptionContent.push({
            type: "paragraph",
            content: [
                {
                    type: "text",
                    text: " ",
                    marks: []
                }
            ]
        });

        // Add tags
        if (testCase.tags && testCase.tags.length > 0) {
            descriptionContent.push({
                type: "paragraph",
                content: [
                    {
                        type: "text",
                        text: "Tags: ",
                        marks: [{ type: "strong" }]
                    },
                    {
                        type: "text",
                        text: testCase.tags.join(', '),
                        marks: []
                    }
                ]
            });
        }

        // Create JIRA ticket payload with enhanced fields
        const ticketPayload: any = {
            fields: {
                project: {
                    key: projectKey
                },
                summary: testCase.title,
                description: {
                    type: "doc",
                    version: 1,
                    content: descriptionContent
                },
                issuetype: {
                    name: "Test"
                },
                labels: bddLabels
            }
        };

        // Add current user as reporter and assignee
        if (currentUser && currentUser.name) {
            ticketPayload.fields.reporter = { name: currentUser.name };
            ticketPayload.fields.assignee = { name: currentUser.name };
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
                    console.log(`Assigned ticket to sprint "${sprint}" (ID: ${sprintId})`);
                } else {
                    console.warn(`Sprint "${sprint}" not found, ticket will be created without sprint assignment`);
                }
            } catch (sprintError) {
                console.error(`Error assigning sprint "${sprint}":`, sprintError);
            }
        }

        try {
            console.log(`Creating JIRA ticket ${i + 1}/${testCases.length}`);
            console.log('Ticket payload:', JSON.stringify(ticketPayload, null, 2));
            const response = await jiraApi.post('/issue', ticketPayload);
            const createdTicketKey = response.data.key;
            console.log(`Successfully created ticket: ${createdTicketKey}`);
            
            // Create issue link to parent ticket
            try {
                await jiraApi.post('/issueLink', {
                    type: {
                        name: "Test Case Linking"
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
                                            text: `BDD test case created for user story ${parentTicketKey}`
                                        }
                                    ]
                                }
                            ]
                        }
                    }
                });
            } catch (linkError) {
                console.warn(`Failed to link ticket ${createdTicketKey} to parent ${parentTicketKey}:`, linkError);
            }

            const createdTicket = {
                key: createdTicketKey,
                title: testCase.title,
                url: `https://${JIRA_HOST}/browse/${createdTicketKey}`,
                linkedToParent: parentTicketKey,
                parentUrl: parentTicketUrl,
                labels: bddLabels,
                fixVersion: fixVersion || 'N/A'
            };
            createdTickets.push(createdTicket);
        } catch (jiraError: any) {
            console.error(`Failed to create ticket for test case ${i + 1}:`, jiraError.message);
            if (jiraError.response?.data) {
                console.error('JIRA API Error Details:', JSON.stringify(jiraError.response.data, null, 2));
            }
            // Continue with other tickets even if one fails
        }
    }

    if (createdTickets.length === 0) {
        throw new Error('Failed to create any test tickets');
    }

    return {
        success: true,
        createdTickets,
        message: `Successfully created ${createdTickets.length} out of ${testCases.length} BDD test tickets with enhanced metadata`
    };
}

// Generate Bug Tickets using AI
export async function generateBugTickets(bugDescription: string, model: string = "gpt-4o", images?: any[]) {
    // Analyze description complexity to determine number of tickets
    const analyzeComplexity = (description: string): number => {
        const wordCount = description.trim().split(/\s+/).length;
        const sentenceCount = description.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
        const hasMultipleIssues = /\b(and|also|additionally|furthermore|moreover|plus)\b/gi.test(description);
        const hasComplexScenarios = /\b(when|if|while|during|after|before)\b/gi.test(description);
        
        // Simple bug: 1 ticket
        if (wordCount < 30 && sentenceCount <= 2 && !hasMultipleIssues) {
            return 1;
        }
        
        // Complex bug: 3 tickets
        if (wordCount > 100 || sentenceCount > 5 || (hasMultipleIssues && hasComplexScenarios)) {
            return 3;
        }
        
        // Medium complexity: 2 tickets
        return 2;
    };

    const ticketCount = analyzeComplexity(bugDescription);

    // Create enhanced prompt for AI with proper bug ticket structure
    const createPrompt = (maxBugTickets: number) => {
        let imageAnalysisSection = '';
        
        if (images && images.length > 0) {
            imageAnalysisSection = `

**Screenshots Provided**:
${images.length} screenshot(s) have been provided to help with analysis. Please analyze these images carefully to:
- Identify visual bugs, UI issues, or layout problems
- Extract error messages, console outputs, or system information
- Understand the context and environment where the bug occurs
- Note any visual inconsistencies or unexpected behavior shown
- Use the visual information to enhance reproduction steps and bug descriptions

The screenshots provide crucial visual context that should be incorporated into your bug analysis and ticket generation.

`;
        }

        return `
You are a senior QA engineer with extensive experience in bug reporting, issue analysis, and software testing. You have a keen eye for identifying potential issues and creating comprehensive bug reports that help development teams quickly understand and resolve problems.

Based on the following bug description${images && images.length > 0 ? ' and provided screenshots' : ''}, generate EXACTLY ${maxBugTickets} detailed bug tickets with comprehensive information:

**Bug Description**:
${bugDescription}${imageAnalysisSection}

## Bug Ticket Generation Guidelines:

### Analysis Requirements:
- Analyze the provided bug description thoroughly
- Identify the core issue and potential related problems (if multiple exist)
- Consider different scenarios where this bug might manifest
- Think about edge cases and boundary conditions
- Consider different user roles, environments, and configurations
- Identify potential root causes and system components involved

### Ticket Count Logic:
- **${maxBugTickets} ticket(s)** should be generated based on the complexity analysis:
  ${maxBugTickets === 1 ? '- Single, focused bug ticket for simple, straightforward issues' :
    maxBugTickets === 2 ? '- Two tickets: main issue + one related scenario or edge case' :
    '- Three tickets: main issue + two related scenarios, edge cases, or component-specific issues'}

### Bug Ticket Quality Standards:
- Generate exactly ${maxBugTickets} comprehensive bug tickets covering different aspects or scenarios
- Each ticket should be distinct and focused on a specific aspect of the problem
- Include clear, actionable reproduction steps
- Provide specific expected vs actual behavior descriptions
- Assign appropriate severity and priority levels
- Consider different environments and configurations
- Focus on providing enough detail for developers to reproduce and fix the issue

### Severity Classification:
- **Critical**: System crashes, data loss, security vulnerabilities, complete feature failure
- **High**: Major functionality broken, significant user impact, workarounds difficult
- **Medium**: Moderate functionality issues, some user impact, reasonable workarounds available
- **Low**: Minor issues, cosmetic problems, minimal user impact

### Priority Classification:
- **Highest**: Immediate fix required, blocks critical functionality
- **High**: Should be fixed soon, impacts important workflows
- **Medium**: Normal priority, fix in regular development cycle
- **Low**: Can be deferred, nice-to-have fixes
- **Lowest**: Minimal impact, fix when convenient

### Confidence and Quality Scoring:
For each bug ticket, calculate and provide:

**Confidence Score (0-100%)**: How confident you are that this is a valid bug:
- **90-100%**: Clear bug description, obvious issue, well-defined problem
- **80-89%**: Likely bug with good description, minor ambiguities
- **70-79%**: Probable bug, some unclear aspects, reasonable assumptions
- **60-69%**: Possible bug, significant ambiguities, more investigation needed
- **50-59%**: Uncertain, could be bug or user error, needs clarification
- **Below 50%**: Highly uncertain, insufficient information

### Response Format:
Return a JSON object with this exact structure:
{
  "bugTickets": [
    {
      "id": "BUG-001",
      "title": "Clear, descriptive bug title that explains the issue",
      "description": "Detailed description of the bug including context and impact",
      "severity": "Critical|High|Medium|Low",
      "priority": "Highest|High|Medium|Low|Lowest",
      "type": "Bug",
      "environment": "Production|Staging|Development|All Environments",
      "stepsToReproduce": [
        "Step 1: Clear action to perform",
        "Step 2: Next action with specific details",
        "Step 3: Continue with precise steps",
        "Step 4: Final action that triggers the bug"
      ],
      "expectedResult": "Clear description of what should happen",
      "actualResult": "Clear description of what actually happens (the bug)",
      "selected": true,
      "confidence": 85,
      "confidenceReason": "Clear bug description with specific symptoms, easy to understand and reproduce",
      "additionalNotes": "Any additional context, workarounds, or technical details",
      "affectedComponents": ["Component1", "Component2"],
      "userImpact": "Description of how this affects end users",
      "potentialCauses": ["Possible cause 1", "Possible cause 2"]
    }
  ],
  "overallAnalysis": {
    "totalBugTickets": ${maxBugTickets},
    "averageConfidence": 82,
    "criticalCount": 1,
    "highSeverityCount": 2,
    "coverageAssessment": "Comprehensive coverage of main bug scenarios and edge cases",
    "recommendedFocus": "Prioritize critical and high severity bugs for immediate attention",
    "additionalRecommendations": "Consider automated testing for these scenarios to prevent regression"
  }
}

Generate bug tickets that are immediately actionable and provide clear guidance for developers to reproduce, understand, and fix the issues.
`;
    }

    const prompt = createPrompt(ticketCount);

    // Calculate dynamic token limit based on prompt content
    const calculateTokenLimit = (promptText: string, systemMessage: string): number => {
        // Rough estimation: 1 token ≈ 4 characters for English text
        const inputTokens = Math.ceil((promptText.length + systemMessage.length) / 4);
        
        // Base response tokens needed for JSON structure and overallAnalysis
        const baseResponseTokens = 1500; // Further increased for comprehensive JSON structure, metadata, overallAnalysis, etc.
        
        // Estimate tokens per bug ticket (title, description, steps, etc.)
        // Significantly increased based on actual response sizes observed
        const tokensPerBugTicket = 2500; // Increased from 1200 to account for very detailed descriptions, steps, analysis
        
        // Use the actual ticket count for calculation
        const expectedBugTickets = ticketCount;
        const estimatedResponseTokens = baseResponseTokens + (tokensPerBugTicket * expectedBugTickets);
        
        // Add 75% buffer for safety (increased from 50%)
        const totalEstimatedTokens = Math.ceil((inputTokens + estimatedResponseTokens) * 1.75);
        
        // Set reasonable bounds - significantly increased for modern models
        const minTokens = 8000; // Increased from 4000
        const maxTokens = 32000; // Increased from 16000 to accommodate modern model limits like Gemini
        
        const calculatedTokens = Math.max(minTokens, Math.min(maxTokens, totalEstimatedTokens));
        
        console.log('Bug ticket token calculation:', {
            inputTokens,
            estimatedResponseTokens,
            totalEstimatedTokens,
            finalTokenLimit: calculatedTokens,
            promptLength: promptText.length,
            systemMessageLength: systemMessage.length,
            ticketCount: ticketCount
        });
        
        return calculatedTokens;
    };

    const systemMessage = "You are a senior QA engineer who generates high-quality, comprehensive bug reports. Always respond with valid JSON. Focus on creating thorough bug tickets that provide clear reproduction steps and detailed analysis for development teams.";

    // Retry mechanism with reduced bug tickets if needed
    const attemptGeneration = async (bugTicketCount: number, attempt: number = 1): Promise<any> => {
        const currentPrompt = createPrompt(bugTicketCount);
        const dynamicTokenLimit = calculateTokenLimit(currentPrompt, systemMessage);
        
        console.log(`Attempt ${attempt}: Generating ${bugTicketCount} bug tickets with ${dynamicTokenLimit} tokens`);
        
        try {
            // Prepare messages with image support
            const messages: any[] = [
                {
                    role: "system",
                    content: systemMessage
                }
            ];

            // Add user message with images if provided
            if (images && images.length > 0) {
                const userMessage: any = {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: currentPrompt
                        }
                    ]
                };

                // Add images to the message
                images.forEach((image: any) => {
                    userMessage.content.push({
                        type: "image_url",
                        image_url: {
                            url: image.data
                        }
                    });
                });

                messages.push(userMessage);
            } else {
                // Text-only message
                messages.push({
                    role: "user",
                    content: currentPrompt
                });
            }

            const response = await customAIClient.post('/chat/completions', {
                model: model,
                messages: messages,
                max_tokens: dynamicTokenLimit,
                temperature: 0.3,
            });
            
            return response;
        } catch (error) {
            // If we get a token limit error, truncation error, or other API error and this isn't our last attempt, try with fewer bug tickets
            if (attempt < 3 && bugTicketCount > 1 &&
                (error instanceof AxiosError &&
                 (error.response?.status === 400 ||
                  error.message.includes('token') ||
                  error.message.includes('truncated') ||
                  error.message.includes('max_tokens')))) {
                const newCount = Math.max(1, bugTicketCount - 1);
                console.warn(`API error (${error.message}), retrying with ${newCount} bug tickets`);
                return attemptGeneration(newCount, attempt + 1);
            }
            throw error;
        }
    };

    try {
        const response = await attemptGeneration(ticketCount); // Start with calculated ticket count

        let responseText = response.data.choices[0]?.message?.content;
        if (!responseText) throw new Error('No response from AI API');
        
        console.log('Raw AI response for bug tickets:', responseText);
        
        // Clean up response text - more comprehensive cleanup
        responseText = responseText.trim();
        
        // Remove markdown code blocks
        responseText = responseText.replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1').trim();
        responseText = responseText.replace(/```(?:json)?\s*([\s\S]*?)\s*```/gi, '$1').trim();
        
        // Remove backticks
        responseText = responseText.replace(/^`+|`+$/g, '').trim();
        
        // Remove leading "json" text if present
        responseText = responseText.replace(/^json\s*/i, '').trim();
        
        // Find the first { and last } to extract just the JSON object
        const firstBrace = responseText.indexOf('{');
        const lastBrace = responseText.lastIndexOf('}');
        
        if (firstBrace !== -1 && lastBrace !== -1 && firstBrace < lastBrace) {
            responseText = responseText.substring(firstBrace, lastBrace + 1);
        }
        
        console.log('Cleaned bug ticket response text:', responseText);
        
        // Simple truncation detection - only check for obvious incomplete JSON
        const responseTextTrimmed = responseText.trim();
        const hasValidJsonStructure = responseTextTrimmed.startsWith('{') && responseTextTrimmed.endsWith('}');
        
        // Only consider it truncated if we have clear indicators of incomplete JSON
        const isTruncated = !hasValidJsonStructure ||
                           responseText.endsWith(',') ||
                           responseText.endsWith('"') ||
                           responseText.endsWith(':') ||
                           responseText.endsWith('[') ||
                           responseText.endsWith('{');
        
        if (isTruncated) {
            console.warn('Bug ticket response appears to be truncated. Length:', responseText.length);
            console.warn('Response ends with:', responseText.slice(-50));
            throw new Error('AI response was truncated. Try reducing the prompt complexity or increasing max_tokens.');
        }
        
        try {
            const parsedResponse = JSON.parse(responseText);
            
            // Validate the response structure
            if (!parsedResponse.bugTickets || !Array.isArray(parsedResponse.bugTickets)) {
                throw new Error('Invalid response structure: missing or invalid bugTickets array');
            }
            
            // Ensure each bug ticket has required fields
            parsedResponse.bugTickets.forEach((bugTicket: any, index: number) => {
                if (!bugTicket.title) {
                    bugTicket.title = `Bug Ticket ${index + 1}`;
                }
                if (!bugTicket.id) {
                    bugTicket.id = `BUG-${String(index + 1).padStart(3, '0')}`;
                }
                if (!bugTicket.severity) {
                    bugTicket.severity = 'Medium';
                }
                if (!bugTicket.priority) {
                    bugTicket.priority = 'Medium';
                }
                if (!bugTicket.type) {
                    bugTicket.type = 'Bug';
                }
                if (!bugTicket.environment) {
                    bugTicket.environment = 'All Environments';
                }
                if (!Array.isArray(bugTicket.stepsToReproduce)) {
                    bugTicket.stepsToReproduce = ['Steps to reproduce not provided'];
                }
                if (!bugTicket.expectedResult) {
                    bugTicket.expectedResult = 'Expected result not specified';
                }
                if (!bugTicket.actualResult) {
                    bugTicket.actualResult = 'Actual result not specified';
                }
                if (typeof bugTicket.selected !== 'boolean') {
                    bugTicket.selected = true;
                }
                if (typeof bugTicket.confidence !== 'number') {
                    bugTicket.confidence = 75;
                }
            });
            
            // Add default overallAnalysis if missing (fallback for partial responses)
            if (!parsedResponse.overallAnalysis) {
                const avgConfidence = parsedResponse.bugTickets.reduce((sum: number, ticket: any) =>
                    sum + (ticket.confidence || 75), 0) / parsedResponse.bugTickets.length;
                
                const severityCounts = parsedResponse.bugTickets.reduce((counts: any, ticket: any) => {
                    const severity = ticket.severity || 'Medium';
                    counts[severity] = (counts[severity] || 0) + 1;
                    return counts;
                }, {});
                
                parsedResponse.overallAnalysis = {
                    totalBugTickets: parsedResponse.bugTickets.length,
                    averageConfidence: Math.round(avgConfidence),
                    criticalCount: severityCounts.Critical || 0,
                    highSeverityCount: severityCounts.High || 0,
                    coverageAssessment: "Generated bug tickets covering the main issue and related scenarios",
                    recommendedFocus: "Prioritize high and critical severity bugs for immediate attention",
                    additionalRecommendations: "Review and validate reproduction steps before implementation"
                };
                
                console.log('Added default overallAnalysis section to response');
            }
            
            console.log('Successfully parsed and validated bug tickets:', parsedResponse.bugTickets.length);
            return parsedResponse;
        } catch (parseError) {
            console.error('JSON Parse Error for bug tickets:', parseError);
            console.error('Failed to parse response:', responseText.substring(0, 500) + '...');
            console.error('Response length:', responseText.length);
            console.error('Response ends with:', responseText.slice(-100));
            
            // Check if it's a truncation issue
            if (parseError instanceof SyntaxError && parseError.message.includes('Unexpected end of JSON input')) {
                throw new Error('AI response was truncated mid-JSON. Increase max_tokens or simplify the prompt.');
            }
            
            // Try to provide more specific error information
            if (parseError instanceof SyntaxError) {
                const errorMessage = parseError.message;
                if (errorMessage.includes('position')) {
                    const position = errorMessage.match(/position (\d+)/)?.[1];
                    if (position) {
                        const pos = parseInt(position);
                        const context = responseText.substring(Math.max(0, pos - 50), pos + 50);
                        console.error(`JSON error at position ${position}, context: "${context}"`);
                    }
                }
            }
            
            throw new Error(`Invalid JSON response from AI: ${parseError instanceof Error ? parseError.message : 'Unknown parse error'}`);
        }
    } catch (aiError) {
        console.error('AI API Error Details for bug tickets:', aiError);
        if (aiError instanceof Error) {
            console.error('Error message:', aiError.message);
        }
        if (aiError instanceof AxiosError && aiError.response) {
            console.error('AI API Error Response:', JSON.stringify(aiError.response.data, null, 2));
        }
        const errorMessage = aiError instanceof Error ? aiError.message : 'Unknown error';
        throw new Error(`AI API call failed: ${errorMessage}`);
    }
}