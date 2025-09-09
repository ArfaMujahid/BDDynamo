import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
    try {
        const envPath = path.join(process.cwd(), '.env.local');
        
        if (!fs.existsSync(envPath)) {
            return NextResponse.json({
                jiraHost: '',
                jiraUsername: ''
            });
        }

        const envContent = fs.readFileSync(envPath, 'utf8');
        const envLines = envContent.split('\n');
        
        let jiraHost = '';
        let jiraUsername = '';
        let jiraApiToken = '';
        
        for (const line of envLines) {
            if (line.startsWith('JIRA_HOST=')) {
                jiraHost = line.split('=')[1]?.replace(/"/g, '') || '';
            } else if (line.startsWith('JIRA_USERNAME=')) {
                jiraUsername = line.split('=')[1]?.replace(/"/g, '') || '';
            } else if (line.startsWith('JIRA_API_TOKEN=')) {
                jiraApiToken = line.split('=')[1]?.replace(/"/g, '') || '';
            }
        }

        return NextResponse.json({
            jiraHost,
            jiraUsername,
            jiraApiToken: !!jiraApiToken // Return boolean to indicate if token exists
        });

    } catch (error) {
        console.error('Error reading configuration:', error);
        return NextResponse.json(
            { error: 'Failed to read configuration' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const { jiraHost, jiraUsername, jiraApiToken } = await request.json();

        if (!jiraHost || !jiraUsername || !jiraApiToken) {
            return NextResponse.json(
                { error: 'All fields are required' },
                { status: 400 }
            );
        }

        const envPath = path.join(process.cwd(), '.env.local');
        let envContent = '';
        
        // Read existing .env file if it exists
        if (fs.existsSync(envPath)) {
            envContent = fs.readFileSync(envPath, 'utf8');
        }

        // Parse existing environment variables
        const envLines = envContent.split('\n');
        const envVars: { [key: string]: string } = {};
        
        for (const line of envLines) {
            if (line.trim() && !line.startsWith('#')) {
                const [key, ...valueParts] = line.split('=');
                if (key && valueParts.length > 0) {
                    envVars[key] = valueParts.join('=');
                }
            }
        }

        // Update JIRA configuration
        envVars['JIRA_HOST'] = `"${jiraHost}"`;
        envVars['JIRA_USERNAME'] = `"${jiraUsername}"`;
        envVars['JIRA_API_TOKEN'] = `"${jiraApiToken}"`;

        // Preserve existing API keys if they exist
        if (!envVars['OPENAI_API_KEY'] && process.env.OPENAI_API_KEY) {
            envVars['OPENAI_API_KEY'] = `"${process.env.OPENAI_API_KEY}"`;
        }
        if (!envVars['GEMINI_API_KEY'] && process.env.GEMINI_API_KEY) {
            envVars['GEMINI_API_KEY'] = `"${process.env.GEMINI_API_KEY}"`;
        }
        if (!envVars['CUSTOM_AI_API_URL'] && process.env.CUSTOM_AI_API_URL) {
            envVars['CUSTOM_AI_API_URL'] = `"${process.env.CUSTOM_AI_API_URL}"`;
        }
        if (!envVars['CUSTOM_AI_API_KEY'] && process.env.CUSTOM_AI_API_KEY) {
            envVars['CUSTOM_AI_API_KEY'] = `"${process.env.CUSTOM_AI_API_KEY}"`;
        }

        // Build new .env content
        const newEnvContent = Object.entries(envVars)
            .map(([key, value]) => `${key}=${value}`)
            .join('\n');

        // Write to .env file
        fs.writeFileSync(envPath, newEnvContent, 'utf8');

        console.log('Configuration saved successfully');
        return NextResponse.json({
            success: true,
            message: 'Configuration saved successfully. Please restart the server for changes to take effect.'
        });

    } catch (error) {
        console.error('Error saving configuration:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return NextResponse.json(
            { error: `Failed to save configuration: ${errorMessage}` },
            { status: 500 }
        );
    }
}