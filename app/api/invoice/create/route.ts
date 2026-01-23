import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: Request) {
    try {
        const { merchantId, amount, description } = await request.json();

        if (!merchantId || !amount) {
            return NextResponse.json(
                { error: 'merchantId and amount required' },
                { status: 400 }
            );
        }

        if (amount <= 0 || amount > 500) {
            return NextResponse.json(
                { error: 'Amount must be between $0.01 and $500' },
                { status: 400 }
            );
        }

        // Verify merchant exists
        const { data: merchant, error: merchantError } = await supabaseAdmin
            .from('merchants')
            .select('*')
            .eq('id', merchantId)
            .single();

        if (merchantError || !merchant) {
            return NextResponse.json(
                { error: 'Merchant not found' },
                { status: 404 }
            );
        }

        // Create invoice with 1 hour expiry
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

        const { data: invoice, error: invoiceError } = await supabaseAdmin
            .from('invoices')
            .insert({
                merchant_id: merchantId,
                amount,
                description: description || null,
                status: 'pending',
                expires_at: expiresAt,
            })
            .select()
            .single();

        if (invoiceError || !invoice) {
            console.error('Failed to create invoice:', invoiceError);
            return NextResponse.json(
                { error: 'Failed to create invoice' },
                { status: 500 }
            );
        }

        // Generate QR URL
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        const qrUrl = `${appUrl}/pay/${invoice.id}`;

        return NextResponse.json({
            invoiceId: invoice.id,
            qrUrl,
            expiresAt,
            amount,
            description,
        });
    } catch (error) {
        console.error('Create invoice error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
