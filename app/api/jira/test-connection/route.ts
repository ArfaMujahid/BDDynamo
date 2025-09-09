import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { host, username, apiToken } = await request.json();

        if (!host || !username || !apiToken) {
            return NextResponse.json(
                { error: 'All JIRA credentials are required' },
                { status: 400 }
            );
        }

        // Construct the JIRA API URL
        const jiraUrl = host.startsWith('http') ? host : `https://${host}`;
        const testUrl = `${jiraUrl}/rest/api/3/myself`;

        // Create authorization header
        const auth = Buffer.from(`${username}:${apiToken}`).toString('base64');

        try {
            // Test the connection by calling the JIRA API
            const response = await fetch(testUrl, {
                method: 'GET',
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const userData = await response.json();
                return NextResponse.json({
                    success: true,
                    message: `JIRA connection successful! Connected as ${userData.displayName || username}`,
                    user: {
                        displayName: userData.displayName,
                        emailAddress: userData.emailAddress,
                        accountId: userData.accountId
                    }
                });
            } else {
                const errorText = await response.text();
                let errorMessage = 'Failed to connect to JIRA';
                
                if (response.status === 401) {
                    errorMessage = 'Invalid credentials. Please check your username and API token.';
                } else if (response.status === 403) {
                    errorMessage = 'Access denied. Please check your permissions.';
                } else if (response.status === 404) {
                    errorMessage = 'JIRA instance not found. Please check your host URL.';
                }

                return NextResponse.json({
                    success: false,
                    error: errorMessage
                }, { status: 400 });
            }
        } catch (fetchError) {
            console.error('Network error testing JIRA connection:', fetchError);
            return NextResponse.json({
                success: false,
                error: 'Network error. Please check your JIRA host URL and internet connection.'
            }, { status: 400 });
        }

    } catch (error) {
        console.error('Error testing JIRA connection:', error);
        return NextResponse.json(
            { error: 'Failed to test JIRA connection' },
            { status: 500 }
        );
    }
}