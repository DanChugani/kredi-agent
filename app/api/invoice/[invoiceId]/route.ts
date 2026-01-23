import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ invoiceId: string }> }
) {
    try {
        const { invoiceId } = await params;

        // Get invoice with merchant details
        const { data: invoice, error } = await supabaseAdmin
            .from('invoices')
            .select(`
        *,
        merchant:merchants(*)
      `)
            .eq('id', invoiceId)
            .single();

        if (error || !invoice) {
            return NextResponse.json(
                { error: 'Invoice not found' },
                { status: 404 }
            );
        }

        // Check if expired
        if (new Date(invoice.expires_at) < new Date() && invoice.status === 'pending') {
            // Update status to expired
            await supabaseAdmin
                .from('invoices')
                .update({ status: 'expired' })
                .eq('id', invoiceId);

            invoice.status = 'expired';
        }

        return NextResponse.json(invoice);
    } catch (error) {
        console.error('Get invoice error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
