import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { apiUrl, apiKey } = await request.json();

        if (!apiUrl || !apiKey) {
            return NextResponse.json(
                { error: 'API URL and API Key are required' },
                { status: 400 }
            );
        }

        // Test the actual Langfuse connection by calling the models endpoint
        try {
            const modelsResponse = await fetch(`${apiUrl}/models`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            if (modelsResponse.ok) {
                const modelsData = await modelsResponse.json();
                
                // Transform the response to our expected format
                const models = modelsData.data?.map((model: any) => ({
                    id: model.id,
                    name: model.id, // Use ID as name if no display name
                    provider: model.owned_by || 'Unknown'
                })) || [];

                return NextResponse.json({
                    success: true,
                    message: `Langfuse connection successful! Found ${models.length} available models.`,
                    models: models
                });
            } else {
                const errorText = await modelsResponse.text();
                return NextResponse.json({
                    success: false,
                    error: `Failed to fetch models from Langfuse API: ${modelsResponse.status} ${errorText}`
                }, { status: 400 });
            }
        } catch (fetchError) {
            console.error('Error fetching models from Langfuse:', fetchError);
            return NextResponse.json({
                success: false,
                error: 'Network error connecting to Langfuse API. Please check your URL and credentials.'
            }, { status: 400 });
        }

    } catch (error) {
        console.error('Error testing Langfuse connection:', error);
        return NextResponse.json(
            { error: 'Failed to test Langfuse connection' },
            { status: 500 }
        );
    }
}