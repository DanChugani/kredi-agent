import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { updateTrustScoreOnRepayment, isLoanOverdue } from '@/lib/trust';

export async function POST(request: Request) {
    try {
        const { loanId, merchantId } = await request.json();

        if (!loanId || !merchantId) {
            return NextResponse.json(
                { error: 'loanId and merchantId required' },
                { status: 400 }
            );
        }

        // Get loan
        const { data: loan, error: loanError } = await supabaseAdmin
            .from('loans')
            .select('*')
            .eq('id', loanId)
            .single();

        if (loanError || !loan) {
            return NextResponse.json(
                { error: 'Loan not found' },
                { status: 404 }
            );
        }

        // Verify merchant owns the loan
        if (loan.merchant_id !== merchantId) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 403 }
            );
        }

        // Check if already repaid
        if (loan.status === 'repaid') {
            return NextResponse.json(
                { error: 'Loan already repaid' },
                { status: 400 }
            );
        }

        // Determine if payment is on time
        const isOnTime = !isLoanOverdue(loan.due_date);

        // Get current trust score
        const { data: trustScore, error: trustError } = await supabaseAdmin
            .from('trust_scores')
            .select('*')
            .eq('user_id', loan.user_id)
            .single();

        if (trustError || !trustScore) {
            return NextResponse.json(
                { error: 'User trust score not found' },
                { status: 404 }
            );
        }

        // Calculate new trust score
        const updates = updateTrustScoreOnRepayment(trustScore, isOnTime);

        // Update trust score
        await supabaseAdmin
            .from('trust_scores')
            .update(updates)
            .eq('user_id', loan.user_id);

        // Mark loan as repaid
        await supabaseAdmin
            .from('loans')
            .update({
                status: 'repaid',
                repaid_at: new Date().toISOString(),
            })
            .eq('id', loanId);

        // Create repayment record
        await supabaseAdmin
            .from('repayments')
            .insert({
                loan_id: loanId,
                amount: loan.total_due,
                method: 'cash',
                confirmed_by: merchantId,
                confirmed_at: new Date().toISOString(),
            });

        // Get updated trust score
        const { data: newTrustScore } = await supabaseAdmin
            .from('trust_scores')
            .select('*')
            .eq('user_id', loan.user_id)
            .single();

        return NextResponse.json({
            success: true,
            isOnTime,
            newCreditLimit: newTrustScore?.credit_limit,
            newScore: newTrustScore?.score,
        });
    } catch (error) {
        console.error('Confirm repayment error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
