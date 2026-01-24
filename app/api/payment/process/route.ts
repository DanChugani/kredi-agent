import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { processPaymentDecision } from '@/lib/gemini';
import { transferUSDC, getExplorerUrl, isCircleConfigured } from '@/lib/circle';
import { calculateLoanFee } from '@/lib/trust';

export async function POST(request: Request) {
    try {
        const { userId, invoiceId } = await request.json();

        if (!userId || !invoiceId) {
            return NextResponse.json(
                { error: 'userId and invoiceId required' },
                { status: 400 }
            );
        }

        // Get invoice with merchant
        const { data: invoice, error: invoiceError } = await supabaseAdmin
            .from('invoices')
            .select(`*, merchant:merchants(*)`)
            .eq('id', invoiceId)
            .single();

        if (invoiceError || !invoice) {
            return NextResponse.json(
                { error: 'Invoice not found' },
                { status: 404 }
            );
        }

        // Check invoice status
        if (invoice.status !== 'pending') {
            return NextResponse.json(
                { error: `Invoice is ${invoice.status}` },
                { status: 400 }
            );
        }

        // Check if expired
        if (new Date(invoice.expires_at) < new Date()) {
            return NextResponse.json(
                { error: 'Invoice has expired' },
                { status: 400 }
            );
        }

        // Get user's trust score
        const { data: trustScore, error: trustError } = await supabaseAdmin
            .from('trust_scores')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (trustError || !trustScore) {
            return NextResponse.json(
                { error: 'User credit profile not found' },
                { status: 404 }
            );
        }

        // Get active loans
        const { data: activeLoans } = await supabaseAdmin
            .from('loans')
            .select('*')
            .eq('user_id', userId)
            .in('status', ['active', 'overdue']);

        // Check for overdue loans
        const hasOverdue = activeLoans?.some(loan => loan.status === 'overdue');
        if (hasOverdue) {
            return NextResponse.json({
                success: false,
                reason: 'You have an overdue loan',
                suggestion: 'Please repay your overdue loan first to unlock new credit',
            });
        }

        // Calculate current outstanding
        const currentOutstanding = activeLoans?.reduce((sum, loan) => sum + parseFloat(loan.total_due), 0) || 0;
        const availableCredit = parseFloat(trustScore.credit_limit.toString()) - currentOutstanding;

        // Quick credit check
        if (invoice.amount > availableCredit) {
            return NextResponse.json({
                success: false,
                reason: 'Insufficient credit available',
                suggestion: `You have $${availableCredit.toFixed(2)} available. Repay existing loans to increase your limit.`,
            });
        }

        // Get AI decision
        const decision = await processPaymentDecision({
            userId,
            invoice,
            userTrustScore: trustScore,
            activeLoans: activeLoans || [],
        });

        if (!decision.approved) {
            return NextResponse.json({
                success: false,
                reason: decision.functionCall?.args && 'reason' in decision.functionCall.args
                    ? (decision.functionCall.args as { reason: string }).reason
                    : 'Payment not approved',
                suggestion: decision.functionCall?.args && 'suggestion' in decision.functionCall.args
                    ? (decision.functionCall.args as { suggestion?: string }).suggestion
                    : undefined,
                aiResponse: decision.response,
            });
        }

        // Calculate fee structure
        const feeCalc = calculateLoanFee(invoice.amount);

        // Execute USDC transfer (if Circle is configured)
        let txHash: string | null = null;
        let transactionId: string | null = null;

        if (isCircleConfigured() && invoice.merchant?.wallet_address) {
            try {
                const transfer = await transferUSDC(
                    invoice.merchant.wallet_id!,
                    invoice.merchant.wallet_address,
                    invoice.amount.toString()
                );
                txHash = transfer.txHash || null;
                transactionId = transfer.transactionId;
            } catch (transferError) {
                console.error('Transfer failed:', transferError);
                // For demo, continue without actual transfer
                txHash = `demo_tx_${Date.now()}`;
            }
        } else {
            // Demo mode - generate fake tx hash
            txHash = `demo_tx_${Date.now()}`;
        }


        // Create loan record
        const { data: loan, error: loanError } = await supabaseAdmin
            .from('loans')
            .insert({
                user_id: userId,
                merchant_id: invoice.merchant_id,
                invoice_id: invoiceId,
                principal: invoice.amount,
                fee: feeCalc.fee,
                total_due: feeCalc.totalDue,
                status: 'active',
                due_date: feeCalc.dueDate.toISOString().split('T')[0],
                tx_hash: txHash,
            })
            .select()
            .single();

        if (loanError) {
            console.error('Failed to create loan:', loanError);
            return NextResponse.json(
                { error: 'Failed to create loan record' },
                { status: 500 }
            );
        }

        // Update invoice status
        await supabaseAdmin
            .from('invoices')
            .update({ status: 'paid' })
            .eq('id', invoiceId);

        // Update trust score - increment total loans
        await supabaseAdmin
            .from('trust_scores')
            .update({
                total_loans: trustScore.total_loans + 1,
                last_updated: new Date().toISOString(),
            })
            .eq('user_id', userId);

        return NextResponse.json({
            success: true,
            loan: {
                ...loan,
                merchant: invoice.merchant,
            },
            txHash,
            transactionId: transactionId || (txHash?.startsWith('demo') ? txHash : null),
            explorerUrl: txHash && !txHash.startsWith('demo') ? getExplorerUrl(txHash) : null,
            aiResponse: decision.response,
        });
    } catch (error) {
        console.error('Process payment error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
