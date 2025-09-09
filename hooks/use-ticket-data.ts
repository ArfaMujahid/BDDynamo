import { useState } from 'react';
import {
    fetchTicket,
    generateBDDTests,
    createJiraTickets,
    validateJiraInput,
} from '@/lib/api';
import { transformJiraResponse } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';

export const useTicketData = () => {
    const [ticketData, setTicketData] = useState<any>(null);
    const [testCases, setTestCases] = useState<any[]>([]);
    const [testAnalysis, setTestAnalysis] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    const getTicket = async (jiraInput: string) => {
        const validation = validateJiraInput(jiraInput);
        if (!validation.valid) {
            setError(validation.error || 'Invalid input');
            toast({
                title: 'Error',
                description: validation.error || 'Invalid input',
                variant: 'destructive',
            });
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const data = await fetchTicket(jiraInput);
            const ticket = transformJiraResponse(data);
            setTicketData(ticket);
            toast({
                title: 'Success',
                description: 'Ticket data fetched successfully.',
            });
        } catch (err: any) {
            setError(err.message);
            toast({
                title: 'Error',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    const generateTests = async () => {
        if (!ticketData) {
            setError('No ticket data available to generate tests.');
            toast({
                title: 'Error',
                description: 'No ticket data available to generate tests.',
                variant: 'destructive',
            });
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const data = await generateBDDTests(ticketData);
            console.log('Generated test cases:', data);
            
            // Handle new data structure with analysis
            if (data.testCases && data.analysis) {
                setTestCases(data.testCases);
                setTestAnalysis(data.analysis);
                toast({
                    title: 'Success',
                    description: `Generated ${data.testCases.length} BDD test cases with ${Math.round(data.analysis.averageConfidence)}% avg confidence.`,
                });
            } else {
                // Fallback for old format
                setTestCases(Array.isArray(data) ? data : data.testCases || []);
                setTestAnalysis(null);
                toast({
                    title: 'Success',
                    description: 'BDD test cases generated successfully by AI.',
                });
            }
        } catch (err: any) {
            console.error('Error generating tests:', err);
            setError(err.message);
            toast({
                title: 'Error',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    const createTickets = async (selectedTestCases: any[], parentTicketId: string, createAsSubtasks: boolean) => {
        setLoading(true);
        setError(null);
        try {
            const result = await createJiraTickets(selectedTestCases, parentTicketId, createAsSubtasks, ticketData);
            toast({
                title: 'Success',
                description: `Successfully created ${result.createdTickets?.length || selectedTestCases.length} JIRA test tickets.`,
            });
            return result;
        } catch (err: any) {
            setError(err.message);
            toast({
                title: 'Error',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    return {
        ticketData,
        testCases,
        testAnalysis,
        loading,
        error,
        getTicket,
        generateTests,
        createTickets,
        setTicketData,
        setTestCases,
        setTestAnalysis,
    };
};