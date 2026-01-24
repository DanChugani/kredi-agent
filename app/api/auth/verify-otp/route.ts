import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: Request) {
    try {
        const { phone, otp } = await request.json();

        if (!phone || !otp) {
            return NextResponse.json(
                { error: 'Phone and OTP required' },
                { status: 400 }
            );
        }

        // Find valid OTP
        const { data: otpRecord, error: otpError } = await supabaseAdmin
            .from('otp_codes')
            .select('*')
            .eq('phone', phone)
            .eq('code', otp)
            .eq('used', false)
            .gt('expires_at', new Date().toISOString())
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        if (otpError || !otpRecord) {
            return NextResponse.json(
                { error: 'Invalid or expired code' },
                { status: 400 }
            );
        }

        // Mark OTP as used
        await supabaseAdmin
            .from('otp_codes')
            .update({ used: true })
            .eq('id', otpRecord.id);

        // Find or create public user
        let { data: user, error: userError } = await supabaseAdmin
            .from('users')
            .select('*')
            .eq('phone', phone)
            .single();

        let isNewUser = false;

        if (!user) {
            // Create new public user
            const { data: newUser, error: createError } = await supabaseAdmin
                .from('users')
                .insert({
                    phone,
                    phone_verified: true,
                })
                .select()
                .single();

            if (createError || !newUser) {
                console.error('Failed to create user:', createError);
                return NextResponse.json(
                    { error: 'Failed to create account' },
                    { status: 500 }
                );
            }

            user = newUser;
            isNewUser = true;

            // Initialize trust score for new user
            await supabaseAdmin
                .from('trust_scores')
                .insert({
                    user_id: user.id,
                    score: 100,
                    credit_limit: 0,
                    rejection_count: 0,
                });
        } else {
            // Update phone_verified if needed
            if (!user.phone_verified) {
                await supabaseAdmin
                    .from('users')
                    .update({ phone_verified: true })
                    .eq('id', user.id);
            }
        }

        // Get trust score
        const { data: trustScore } = await supabaseAdmin
            .from('trust_scores')
            .select('*')
            .eq('user_id', user.id)
            .single();

        // Get user profile to check if onboarding form was completed
        const { data: userProfile } = await supabaseAdmin
            .from('user_profiles')
            .select('*')
            .eq('user_id', user.id)
            .single();

        // Profile is complete if work_type is filled in
        const profileComplete = !!(userProfile?.work_type);

        // Generate simple token (in production, use JWT)
        const token = uuidv4();

        return NextResponse.json({
            user,
            trustScore,
            userProfile,
            profileComplete,
            isNewUser,
            token,
        });
    } catch (error) {
        console.error('Verify OTP error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
