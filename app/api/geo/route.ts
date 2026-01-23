import { NextResponse } from 'next/server';
import { COUNTRIES } from '@/lib/countries';

export async function GET(request: Request) {
    try {
        // Vercel populates this header
        const countryCode = request.headers.get('x-vercel-ip-country');

        if (!countryCode) {
            return NextResponse.json({ country: 'US', calling_code: '+1' });
        }

        // Find the calling code in our supported list
        // Note: multiple countries share +1, so we try to find exact ISO match first
        const supported = COUNTRIES.find(c => c.country === countryCode);

        return NextResponse.json({
            country: countryCode,
            calling_code: supported ? supported.code : '+1'
        });
    } catch (error) {
        return NextResponse.json({ country: 'US', calling_code: '+1' });
    }
}
