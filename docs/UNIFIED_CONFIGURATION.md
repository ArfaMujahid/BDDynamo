# Unified Configuration System

This document describes the comprehensive configuration modal that replaces the previous JIRA-only configuration with a unified "Configure Tool" interface supporting both JIRA and Langfuse integrations.

## Overview

The unified configuration system provides:

1. **JIRA Integration Configuration** - Ticket analysis and creation
2. **Langfuse Integration Configuration** - LLM model access and observability
3. **Strict Access Control** - Disables functionality when credentials are missing/invalid
4. **Real-time Validation** - Connection testing with immediate feedback
5. **Model Selection** - Dynamic LLM model dropdown populated from Langfuse

## Components

### UnifiedConfigurationModal

**Location**: `components/unified-configuration-modal.tsx`

A comprehensive modal with two main sections:

#### JIRA Configuration Section
- **Host**: JIRA instance hostname (e.g., `company.atlassian.net`)
- **Username/Email**: JIRA account email address
- **API Token**: JIRA API token for authentication
- **Test Connection**: Validates JIRA credentials and connectivity

#### Langfuse Configuration Section
- **Base URL**: Langfuse instance URL (default: `https://cloud.langfuse.com`)
- **Public Key**: Langfuse public key (`pk-lf-...`)
- **Secret Key**: Langfuse secret key (`sk-lf-...`)
- **Test Connection**: Validates Langfuse credentials and fetches available models
- **Model Selection**: Dropdown populated with available LLM models after successful connection

### ConfigurationGuard

**Location**: `components/configuration-guard.tsx`

Enforces strict access control by:

1. **Checking Configuration Status** on app load
2. **Blocking Access** to main functionality when configuration is incomplete
3. **Displaying Configuration Requirements** with clear status indicators
4. **Providing Setup Guidance** with actionable next steps

## API Endpoints

### JIRA Endpoints

#### Test Connection
- **Endpoint**: `POST /api/jira/test-connection`
- **Purpose**: Validates JIRA credentials by calling JIRA API
- **Request**: `{ host, username, apiToken }`
- **Response**: `{ success, message, user? }`

#### Configuration
- **Endpoint**: `GET/POST /api/jira/config`
- **Purpose**: Read/write JIRA configuration to `.env.local`
- **Storage**: Environment variables (`JIRA_HOST`, `JIRA_USERNAME`, `JIRA_API_TOKEN`)

### Langfuse Endpoints

#### Test Connection
- **Endpoint**: `POST /api/langfuse/test-connection`
- **Purpose**: Validates Langfuse credentials and fetches available models
- **Request**: `{ publicKey, secretKey, baseUrl }`
- **Response**: `{ success, message, models[] }`

#### Configuration
- **Endpoint**: `GET/POST /api/langfuse/config`
- **Purpose**: Read/write Langfuse configuration
- **Storage**: 
  - Environment variables (`LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_BASE_URL`)
  - LocalStorage (`langfuseConfig`, `selectedLLMModel`)

## Configuration Flow

### 1. Initial Access
When users first access the application:

1. **ConfigurationGuard** checks if both JIRA and Langfuse are configured
2. If incomplete, displays configuration requirement screen
3. Blocks access to main functionality until setup is complete

### 2. Configuration Process
Users must complete both configurations:

1. **JIRA Setup**:
   - Enter host, username, and API token
   - Test connection to validate credentials
   - Save configuration to environment variables

2. **Langfuse Setup**:
   - Enter public key, secret key, and base URL
   - Test connection to validate credentials
   - Fetch and display available LLM models
   - Select preferred model for test generation

3. **Validation**:
   - Both connections must be successfully tested
   - LLM model must be selected
   - All credentials are saved securely

### 3. Access Control
After configuration:

1. **Configuration Status** is checked on each app load
2. **Missing Credentials** trigger the configuration requirement screen
3. **Invalid Credentials** are detected during connection tests
4. **Model Selection** is validated before allowing tool access

## Security Features

### Credential Storage
- **JIRA Credentials**: Stored in `.env.local` (server-side only)
- **Langfuse Credentials**: Stored in `.env.local` and localStorage
- **API Tokens**: Never exposed to client-side code in production

### Validation
- **Real-time Input Validation**: Immediate feedback on form fields
- **Connection Testing**: Actual API calls to verify credentials
- **Error Handling**: Comprehensive error messages for troubleshooting

### Access Control
- **Strict Enforcement**: No functionality access without complete configuration
- **Status Monitoring**: Continuous validation of configuration completeness
- **Graceful Degradation**: Clear guidance when configuration is incomplete

## User Experience

### Configuration Status Indicators
- **Visual Badges**: Connected/Not Connected status for each service
- **Progress Indicators**: Loading states during connection tests
- **Success/Error Alerts**: Clear feedback on configuration attempts

### Guided Setup
- **Step-by-step Process**: Clear instructions for each configuration section
- **Help Links**: Direct links to credential generation pages
- **Validation Feedback**: Real-time error messages and success confirmations

### Error Recovery
- **Clear Error Messages**: Specific guidance for common issues
- **Retry Mechanisms**: Easy re-testing of connections
- **Configuration Reset**: Ability to reconfigure when needed

## Integration Points

### Main Application
- **Page Wrapper**: `ConfigurationGuard` wraps the main application
- **Header Integration**: "Configure Tools" button opens unified modal
- **Workflow Protection**: All features require complete configuration

### API Integration
- **Environment Variables**: Centralized credential storage
- **Connection Validation**: Real-time credential testing
- **Model Management**: Dynamic LLM model selection

## Troubleshooting

### Common Issues

1. **JIRA Connection Failures**:
   - Verify host URL format (without `https://`)
   - Check API token validity
   - Confirm user permissions

2. **Langfuse Connection Failures**:
   - Verify public/secret key format
   - Check base URL accessibility
   - Confirm account permissions

3. **Model Selection Issues**:
   - Ensure Langfuse connection is successful
   - Verify model availability in Langfuse instance
   - Check account access to models

### Configuration Reset
To reset configuration:
1. Clear browser localStorage
2. Delete relevant entries from `.env.local`
3. Restart the application
4. Complete configuration process again

## Future Enhancements

### Planned Features
- **Configuration Import/Export**: Backup and restore configurations
- **Team Configuration**: Shared configuration for team environments
- **Advanced Model Settings**: Temperature, max tokens, and other parameters
- **Connection Health Monitoring**: Periodic validation of stored credentials

### Extensibility
The unified configuration system is designed to easily accommodate:
- Additional service integrations
- Custom authentication methods
- Advanced configuration options
- Enterprise-specific requirements