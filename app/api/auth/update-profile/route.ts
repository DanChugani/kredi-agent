import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: Request) {
    try {
        const { userId, name, workType, income, country, currency } = await request.json();

        if (!userId || !name) {
            return NextResponse.json(
                { error: 'userId and name required' },
                { status: 400 }
            );
        }

        // Update user's name
        const { error: userError } = await supabaseAdmin
            .from('users')
            .update({ name: name.trim() })
            .eq('id', userId);

        if (userError) throw userError;

        // Upsert user profile
        const { error: profileError } = await supabaseAdmin
            .from('user_profiles')
            .upsert({
                user_id: userId,
                work_type: workType,
                weekly_income_estimate: income ? parseFloat(income) : null,
                country,
                currency,
                updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' });

        if (profileError) throw profileError;

        // Fetch updated data
        const { data: user } = await supabaseAdmin
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();

        return NextResponse.json({ user });
    } catch (error) {
        console.error('Update profile error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
