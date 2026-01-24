import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { updateTrustScoreOnRepayment, isLoanOverdue } from '@/lib/trust';
import { evaluateCreditIncrease, CreditEvaluationContext, isGeminiConfigured } from '@/lib/gemini';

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

        // Calculate new trust score (with repaid amount for credit bonus)
        const updates = updateTrustScoreOnRepayment(trustScore, isOnTime, Number(loan.total_due));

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

        // --- AI Credit Increase Evaluation ---
        let creditIncreaseOffer = null;

        // Only evaluate if on-time and Gemini is configured
        if (isOnTime && isGeminiConfigured()) {
            try {
                // Get user info
                const { data: user } = await supabaseAdmin
                    .from('users')
                    .select('*')
                    .eq('id', loan.user_id)
                    .single();

                // Get user profile
                const { data: profile } = await supabaseAdmin
                    .from('user_profiles')
                    .select('*')
                    .eq('user_id', loan.user_id)
                    .single();

                // Get loan history for evaluation
                const { data: loanHistory } = await supabaseAdmin
                    .from('loans')
                    .select('principal, total_due, status, due_date, repaid_at')
                    .eq('user_id', loan.user_id)
                    .eq('status', 'repaid')
                    .order('repaid_at', { ascending: false })
                    .limit(10);

                // Build evaluation context
                const evalContext: CreditEvaluationContext = {
                    user: {
                        name: user?.name,
                        phone: user?.phone || '',
                    },
                    profile: profile ? {
                        work_type: profile.work_type,
                        weekly_income_estimate: profile.weekly_income_estimate,
                        income_variability: profile.income_variability,
                    } : undefined,
                    trustScore: {
                        score: newTrustScore?.score || 0,
                        credit_limit: newTrustScore?.credit_limit || 0,
                        total_loans: newTrustScore?.total_loans || 0,
                        successful_repayments: newTrustScore?.successful_repayments || 0,
                        late_repayments: newTrustScore?.late_repayments || 0,
                        defaults: newTrustScore?.defaults || 0,
                    },
                    loanHistory: (loanHistory || []).map(l => ({
                        amount: Number(l.total_due),
                        repaid_on_time: new Date(l.repaid_at) <= new Date(l.due_date),
                        repaid_at: l.repaid_at,
                    })),
                    currentLimit: newTrustScore?.credit_limit || 0,
                };

                // Call Gemini to evaluate credit increase
                const evaluation = await evaluateCreditIncrease(evalContext);

                if (evaluation.shouldOffer && evaluation.newLimit) {
                    creditIncreaseOffer = {
                        newLimit: evaluation.newLimit,
                        currentLimit: newTrustScore?.credit_limit || 0,
                        reason: evaluation.reason,
                    };
                }
            } catch (evalError) {
                console.error('Credit evaluation failed (non-blocking):', evalError);
                // Don't fail the repayment if evaluation fails
            }
        }

        return NextResponse.json({
            success: true,
            isOnTime,
            newCreditLimit: newTrustScore?.credit_limit,
            newScore: newTrustScore?.score,
            creditIncreaseOffer,
        });
    } catch (error) {
        console.error('Confirm repayment error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
