import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// For hackathon: Generate a mock OTP and store it
// In production: integrate with Twilio or similar SMS provider

export async function POST(request: Request) {
    try {
        const { phone } = await request.json();

        if (!phone || phone.length < 6) {
            return NextResponse.json(
                { error: 'Invalid phone number' },
                { status: 400 }
            );
        }

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Set expiry to 5 minutes from now
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

        // Store OTP in database
        const { error: dbError } = await supabaseAdmin
            .from('otp_codes')
            .insert({
                phone,
                code: otp,
                expires_at: expiresAt,
            });

        if (dbError) {
            console.error('Failed to store OTP:', dbError);
            return NextResponse.json(
                { error: 'Failed to send verification code' },
                { status: 500 }
            );
        }

        // For hackathon demo: log OTP to console
        console.log(`\n📱 OTP for ${phone}: ${otp}\n`);

        // In production, send via SMS:
        // await twilioClient.messages.create({
        //   body: `Your Kredi verification code is: ${otp}`,
        //   to: phone,
        //   from: process.env.TWILIO_PHONE_NUMBER,
        // });

        return NextResponse.json({
            success: true,
            message: 'Verification code sent',
            // For demo purposes only - remove in production
            demo_otp: process.env.NODE_ENV === 'development' ? otp : undefined,
        });
    } catch (error) {
        console.error('Send OTP error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
