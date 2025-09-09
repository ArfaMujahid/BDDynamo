# JIRA MCP Integration for Next.js

This document describes the integrated JIRA MCP (Model Context Protocol) and API functionality that has been added to the Next.js application.

## Overview

The integration provides both MCP server capabilities and Next.js API routes for JIRA ticket management, BDD test case generation, and AI-powered automation.

## File Structure

```
lib/
├── jira-mcp-utils.ts      # Core JIRA utilities and AI functions
├── mcp-client.ts          # MCP client tools for Next.js
└── api.ts                 # Updated API functions (now uses Next.js routes)

app/api/
├── jira/
│   ├── fetch-ticket/route.ts       # Fetch JIRA tickets with test cases
│   ├── generate-bdd-tests/route.ts # AI-powered BDD test generation
│   ├── create-test-tickets/route.ts # Create JIRA test tickets
│   ├── available-models/route.ts   # Get available AI models
│   └── config/route.ts             # JIRA configuration management
└── mcp/
    └── tools/route.ts              # MCP tool endpoints
```

## Environment Variables

Add these to your `.env.local` file:

```env
# JIRA Configuration
JIRA_HOST="your-company.atlassian.net"
JIRA_USERNAME="your-email@company.com"
JIRA_API_TOKEN="your-jira-api-token"

# AI API Configuration
CUSTOM_AI_API_URL="https://your-ai-api-url"
CUSTOM_AI_API_KEY="your-ai-api-key"
OPENAI_API_KEY="your-openai-key"
GEMINI_API_KEY="your-gemini-key"
```

## API Endpoints

### JIRA Operations

#### POST `/api/jira/fetch-ticket`
Fetch a JIRA ticket with linked test cases.

**Request:**
```json
{
  "url": "https://company.atlassian.net/browse/PROJ-123",
  // OR
  "ticketId": "PROJ-123"
}
```

**Response:**
```json
{
  "key": "PROJ-123",
  "fields": { /* JIRA ticket data */ },
  "linkedTestCases": [
    {
      "key": "TEST-456",
      "summary": "Test case summary",
      "status": "To Do",
      "priority": "High",
      "assignee": "John Doe",
      "url": "https://company.atlassian.net/browse/TEST-456",
      "linkType": "tests",
      "labels": ["automation", "regression"],
      "created": "2024-01-01T00:00:00.000Z",
      "updated": "2024-01-02T00:00:00.000Z"
    }
  ]
}
```

#### POST `/api/jira/generate-bdd-tests`
Generate BDD test cases using AI.

**Request:**
```json
{
  "ticketData": { /* JIRA ticket data */ },
  "ticketKey": "PROJ-123",
  "model": "gpt-4o"
}
```

**Response:**
```json
{
  "testCases": [
    {
      "title": "User login with valid credentials",
      "tags": ["functional", "positive", "high", "automated"],
      "given": "the user is on the login page\nAnd the user has valid credentials",
      "when": "the user enters username and password\nAnd clicks the login button",
      "then": "the user should be redirected to dashboard\nAnd the user session should be created"
    }
  ]
}
```

#### POST `/api/jira/create-test-tickets`
Create JIRA test tickets from generated test cases.

**Request:**
```json
{
  "testCases": [/* array of test cases */],
  "parentTicketKey": "PROJ-123",
  "sprint": "Sprint 24",
  "fixVersion": "1.2.0"
}
```

**Response:**
```json
{
  "success": true,
  "createdTickets": [
    {
      "key": "TEST-789",
      "title": "User login with valid credentials",
      "url": "https://company.atlassian.net/browse/TEST-789",
      "linkedToParent": "PROJ-123",
      "parentUrl": "https://company.atlassian.net/browse/PROJ-123",
      "labels": ["BDD_Feature", "BDD_Scenario", "functional"],
      "fixVersion": "1.2.0"
    }
  ],
  "message": "Successfully created 1 out of 1 BDD test tickets with enhanced metadata"
}
```

#### GET `/api/jira/available-models`
Get available AI models for test generation.

**Response:**
```json
{
  "data": [
    {
      "id": "gpt-4o",
      "object": "model",
      "created": 1704067200000,
      "owned_by": "openai"
    }
  ]
}
```

#### GET/POST `/api/jira/config`
Manage JIRA configuration.

**GET Response:**
```json
{
  "jiraHost": "company.atlassian.net",
  "jiraUsername": "user@company.com"
}
```

**POST Request:**
```json
{
  "jiraHost": "company.atlassian.net",
  "jiraUsername": "user@company.com",
  "jiraApiToken": "your-api-token"
}
```

### MCP Operations

#### GET `/api/mcp/tools`
Get available MCP tools.

**Response:**
```json
{
  "tools": [
    {
      "name": "get_jira_ticket",
      "description": "Fetch a JIRA ticket by URL or ticket ID",
      "inputSchema": { /* JSON schema */ }
    }
  ]
}
```

#### POST `/api/mcp/tools`
Call an MCP tool.

**Request:**
```json
{
  "toolName": "get_jira_ticket",
  "input": {
    "ticketId": "PROJ-123"
  }
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "{ /* JIRA ticket JSON data */ }"
    }
  ]
}
```

## Usage Examples

### Fetch and Analyze a JIRA Ticket

```typescript
import { fetchTicket, generateBDDTests, createJiraTickets } from '@/lib/api';

// Fetch ticket
const ticketData = await fetchTicket('PROJ-123');

// Generate test cases
const testCases = await generateBDDTests(ticketData);

// Create JIRA tickets
const result = await createJiraTickets(
  testCases.testCases,
  'PROJ-123',
  false // createAsSubtasks
);
```

### Use MCP Tools

```typescript
import { callMcpTool } from '@/lib/api';

// Call MCP tool
const result = await callMcpTool('get_jira_ticket', {
  ticketId: 'PROJ-123'
});

console.log(result.content[0].text); // JIRA ticket JSON
```

### Configuration Management

```typescript
import { loadCurrentConfiguration, saveConfiguration } from '@/lib/api';

// Load current config
const config = await loadCurrentConfiguration();

// Save new config
await saveConfiguration({
  jiraHost: 'company.atlassian.net',
  jiraUsername: 'user@company.com',
  jiraApiToken: 'your-token'
});
```

## Features

### JIRA Integration
- ✅ Fetch tickets with enhanced metadata
- ✅ Detect and include linked test cases
- ✅ Sprint and version management
- ✅ Rich text field extraction
- ✅ Automatic ticket linking

### AI-Powered Test Generation
- ✅ BDD (Given-When-Then) format
- ✅ Duplicate test case avoidance
- ✅ Multiple AI model support
- ✅ Context-aware generation
- ✅ Tag-based categorization

### MCP Protocol Support
- ✅ Tool registration and validation
- ✅ Schema-based input validation
- ✅ Error handling and reporting
- ✅ Next.js API route integration

### Configuration Management
- ✅ Environment variable management
- ✅ Runtime configuration updates
- ✅ Secure credential storage

## Error Handling

All API endpoints include comprehensive error handling:

- Input validation with detailed error messages
- JIRA API error translation
- AI API failure fallbacks
- Graceful degradation for missing dependencies

## Security Considerations

- API tokens are stored in environment variables
- No sensitive data is logged
- Input validation prevents injection attacks
- CORS is properly configured for API routes

## Dependencies

The integration requires these packages (add to package.json):

```json
{
  "dependencies": {
    "axios": "^1.6.0",
    "zod": "^3.22.0"
  }
}
```

Note: MCP SDK dependencies are optional and only needed for standalone MCP server usage.