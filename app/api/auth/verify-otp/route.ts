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

        // --- AUTH BRIDGE START ---
        // Create/Update Supabase Auth User to get a session
        // We use a dummy email based on the phone number
        const email = `${phone.replace(/\D/g, '')}@kredi.app`;
        const tempPassword = `Kredi-${phone}-${process.env.SUPABASE_SERVICE_ROLE_KEY?.substring(0, 8)}`;

        // Check if auth user exists
        const { data: { users: authUsers }, error: authUserError } = await supabaseAdmin.auth.admin.listUsers();
        let authUser = authUsers?.find(u => u.email === email);

        if (!authUser) {
            const { data: newAuthUser, error: createAuthError } = await supabaseAdmin.auth.admin.createUser({
                email,
                password: tempPassword,
                email_confirm: true,
                user_metadata: { phone }
            });
            if (createAuthError) throw createAuthError;
            authUser = newAuthUser.user;
        }

        // Sign in to get session
        const { data: sessionData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
            email,
            password: tempPassword,
        });

        if (signInError) {
            console.error('Bridge signin error:', signInError);
            throw new Error('Failed to generate session');
        }
        // --- AUTH BRIDGE END ---

        // Get trust score
        const { data: trustScore } = await supabaseAdmin
            .from('trust_scores')
            .select('*')
            .eq('user_id', user.id)
            .single();

        return NextResponse.json({
            user,
            trustScore,
            isNewUser,
            token: sessionData.session?.access_token, // Legacy field
            session: sessionData.session, // New field
        });
    } catch (error) {
        console.error('Verify OTP error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
