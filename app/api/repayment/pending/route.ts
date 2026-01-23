import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const merchantId = searchParams.get('merchantId');

        if (!merchantId) {
            return NextResponse.json(
                { error: 'merchantId required' },
                { status: 400 }
            );
        }

        // Get active loans where repayment method is cash and not yet repaid
        const { data: loans, error } = await supabaseAdmin
            .from('loans')
            .select(`
        *,
        invoice:invoices(*),
        user:users(phone)
      `)
            .eq('merchant_id', merchantId)
            .eq('status', 'active')
            .order('due_date', { ascending: true });

        if (error) {
            console.error('Failed to fetch pending repayments:', error);
            return NextResponse.json(
                { error: 'Failed to fetch repayments' },
                { status: 500 }
            );
        }

        return NextResponse.json({ loans: loans || [] });
    } catch (error) {
        console.error('Get pending repayments error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
