import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getMaxLimitForTier } from '@/lib/trust';

export async function POST(request: Request) {
    try {
        const { userId, newLimit } = await request.json();

        if (!userId || !newLimit) {
            return NextResponse.json(
                { error: 'userId and newLimit required' },
                { status: 400 }
            );
        }

        // Get current trust score
        const { data: trustScore, error: trustError } = await supabaseAdmin
            .from('trust_scores')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (trustError || !trustScore) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        // Validate the new limit doesn't exceed tier max
        const maxLimit = getMaxLimitForTier(trustScore.successful_repayments);
        const validLimit = Math.min(newLimit, maxLimit);

        // Update credit limit
        const { error: updateError } = await supabaseAdmin
            .from('trust_scores')
            .update({
                credit_limit: validLimit,
                last_updated: new Date().toISOString(),
            })
            .eq('user_id', userId);

        if (updateError) {
            return NextResponse.json(
                { error: 'Failed to update credit limit' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            newLimit: validLimit,
        });
    } catch (error) {
        console.error('Accept credit increase error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
