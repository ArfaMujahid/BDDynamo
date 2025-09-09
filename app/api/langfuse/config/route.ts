import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
    try {
        const envPath = path.join(process.cwd(), '.env.local');
        
        if (!fs.existsSync(envPath)) {
            return NextResponse.json({
                apiUrl: '',
                apiKey: '',
                selectedModel: ''
            });
        }

        const envContent = fs.readFileSync(envPath, 'utf8');
        const envLines = envContent.split('\n');
        
        let apiUrl = '';
        let apiKey = '';
        let selectedModel = '';
        
        for (const line of envLines) {
            if (line.startsWith('CUSTOM_AI_API_URL=')) {
                apiUrl = line.split('=')[1]?.replace(/"/g, '') || '';
            } else if (line.startsWith('CUSTOM_AI_API_KEY=')) {
                apiKey = line.split('=')[1]?.replace(/"/g, '') || '';
            } else if (line.startsWith('SELECTED_LLM_MODEL=')) {
                selectedModel = line.split('=')[1]?.replace(/"/g, '') || '';
            }
        }

        return NextResponse.json({
            apiUrl,
            apiKey, // Return actual key for API usage
            selectedModel
        });

    } catch (error) {
        console.error('Error reading Langfuse configuration:', error);
        return NextResponse.json(
            { error: 'Failed to read Langfuse configuration' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const { apiUrl, apiKey, selectedModel } = await request.json();

        if (!apiUrl || !apiKey) {
            return NextResponse.json(
                { error: 'API URL and API Key are required' },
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

        // Update Custom AI API configuration
        envVars['CUSTOM_AI_API_URL'] = `"${apiUrl}"`;
        envVars['CUSTOM_AI_API_KEY'] = `"${apiKey}"`;
        if (selectedModel) {
            envVars['SELECTED_LLM_MODEL'] = `"${selectedModel}"`;
        }

        // Preserve existing variables
        const preserveKeys = [
            'JIRA_HOST', 'JIRA_USERNAME', 'JIRA_API_TOKEN',
            'OPENAI_API_KEY', 'GEMINI_API_KEY', 
            'CUSTOM_AI_API_URL', 'CUSTOM_AI_API_KEY',
            'NEXT_PUBLIC_API_BASE_URL', 'NEXT_PUBLIC_API_KEY',
            'NEXT_PUBLIC_JIRA_BASE_URL'
        ];

        for (const key of preserveKeys) {
            if (!envVars[key] && process.env[key]) {
                envVars[key] = `"${process.env[key]}"`;
            }
        }

        // Build new .env content
        const newEnvContent = Object.entries(envVars)
            .map(([key, value]) => `${key}=${value}`)
            .join('\n');

        // Write to .env file
        fs.writeFileSync(envPath, newEnvContent, 'utf8');

        console.log('Custom AI API configuration saved successfully');
        return NextResponse.json({
            success: true,
            message: 'Custom AI API configuration saved successfully. Please restart the server for changes to take effect.'
        });

    } catch (error) {
        console.error('Error saving Custom AI API configuration:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return NextResponse.json(
            { error: `Failed to save Custom AI API configuration: ${errorMessage}` },
            { status: 500 }
        );
    }
}