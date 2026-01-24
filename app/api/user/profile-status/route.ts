import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: Request) {
    try {
        const { userId } = await request.json();

        if (!userId) {
            return NextResponse.json(
                { error: 'userId required' },
                { status: 400 }
            );
        }

        // Fetch user profile
        const { data: userProfile } = await supabaseAdmin
            .from('user_profiles')
            .select('*')
            .eq('user_id', userId)
            .single();

        // Profile is complete if work_type is filled in
        const profileComplete = !!(userProfile?.work_type);

        return NextResponse.json({
            profileComplete,
            userProfile
        });
    } catch (error) {
        console.error('Profile status error:', error);
        return NextResponse.json(
            { error: 'Internal server error', profileComplete: false },
            { status: 500 }
        );
    }
}
