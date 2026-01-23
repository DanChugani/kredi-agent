import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { handleOnboardingChat } from '@/lib/gemini';
import { ChatMessage } from '@/lib/types';

export async function POST(request: Request) {
    try {
        const { userId, message, conversationHistory, merchantId } = await request.json();

        if (!userId || !message) {
            return NextResponse.json(
                { error: 'userId and message required' },
                { status: 400 }
            );
        }

        // Fetch user's phone, profile, and trust score
        const { data: user } = await supabaseAdmin
            .from('users')
            .select(`
                phone,
                name,
                user_profiles (*),
                trust_scores (*)
            `)
            .eq('id', userId)
            .single();

        // Call Gemini for response with rich context
        const result = await handleOnboardingChat(message, {
            userId,
            userName: user?.name,
            userPhone: user?.phone,
            userProfile: user?.user_profiles?.[0], // Supabase returns array for joined relations
            trustScore: user?.trust_scores?.[0],
            merchantId,
            conversationHistory: conversationHistory || [],
        });

        // Handle Hard Rejection
        if (result.functionCall?.name === 'reject_and_close') {
            const args = result.functionCall.args as any;

            // Increment rejection count
            if (user?.trust_scores?.[0]) {
                await supabaseAdmin.rpc('increment_rejection_count', {
                    user_id_param: userId
                });
            }

            return NextResponse.json({
                response: args.final_message,
                isComplete: true, // End chat
                isRejection: true,
                functionResult: {
                    name: 'reject_and_close',
                    result: { success: true }
                }
            });
        }

        // Check if onboarding is complete (Approval)
        if (result.functionCall?.name === 'complete_onboarding') {
            const args = result.functionCall.args;

            // Ensure credit limit doesn't exceed $10 for new users
            const creditLimit = Math.min(args.credit_limit, 10);

            // Update trust score with initial credit limit
            await supabaseAdmin
                .from('trust_scores')
                .update({
                    credit_limit: creditLimit,
                    last_updated: new Date().toISOString(),
                })
                .eq('user_id', userId);

            // Create user profile with onboarding data
            await supabaseAdmin
                .from('user_profiles')
                .upsert({
                    user_id: userId,
                    onboarding_responses: {
                        conversation: conversationHistory,
                        trust_signals: args.trust_signals || [],
                        risk_flags: args.risk_flags || [],
                        summary: args.summary,
                    },
                }, { onConflict: 'user_id' });

            return NextResponse.json({
                response: result.response,
                isComplete: true,
                creditLimit,
                functionResult: {
                    name: 'complete_onboarding',
                    result: { creditLimit, summary: args.summary },
                },
            });
        }

        return NextResponse.json({
            response: result.response,
            isComplete: false,
        });
    } catch (error) {
        console.error('Onboarding chat error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { error: `Failed to process message: ${errorMessage}` },
            { status: 500 }
        );
    }
}
