import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json(
                { error: 'userId is required' },
                { status: 400 }
            );
        }

        // Fetch loans with merchant data
        const { data: loans, error } = await supabaseAdmin
            .from('loans')
            .select('*, merchant:merchants(*)')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching loans:', error);
            return NextResponse.json(
                { error: 'Failed to fetch loans' },
                { status: 500 }
            );
        }

        return NextResponse.json({ loans: loans || [] });
    } catch (error) {
        console.error('Loans API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
