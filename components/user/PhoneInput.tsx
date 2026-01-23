'use client';

import { useState } from 'react';

interface PhoneInputProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    isLoading?: boolean;
    error?: string | null;
}

// Common country codes for emerging markets
const countryCodes = [
    { code: '+1', country: 'US/CA', flag: '🇺🇸' },
    { code: '+52', country: 'MX', flag: '🇲🇽' },
    { code: '+55', country: 'BR', flag: '🇧🇷' },
    { code: '+57', country: 'CO', flag: '🇨🇴' },
    { code: '+58', country: 'VE', flag: '🇻🇪' },
    { code: '+56', country: 'CL', flag: '🇨🇱' },
    { code: '+54', country: 'AR', flag: '🇦🇷' },
    { code: '+51', country: 'PE', flag: '🇵🇪' },
    { code: '+506', country: 'CR', flag: '🇨🇷' },
    { code: '+507', country: 'PA', flag: '🇵🇦' },
    { code: '+1876', country: 'JM', flag: '🇯🇲' },
    { code: '+1868', country: 'TT', flag: '🇹🇹' },
    { code: '+1246', country: 'BB', flag: '🇧🇧' },
    { code: '+91', country: 'IN', flag: '🇮🇳' },
    { code: '+234', country: 'NG', flag: '🇳🇬' },
    { code: '+254', country: 'KE', flag: '🇰🇪' },
    { code: '+63', country: 'PH', flag: '🇵🇭' },
    { code: '+62', country: 'ID', flag: '🇮🇩' },
];

export function PhoneInput({
    value,
    onChange,
    onSubmit,
    isLoading = false,
    error = null,
}: PhoneInputProps) {
    const [countryCode, setCountryCode] = useState('+1');
    const [showCodes, setShowCodes] = useState(false);

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const phone = e.target.value.replace(/\D/g, '');
        onChange(countryCode + phone);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && value.length > 5) {
            onSubmit();
        }
    };

    const displayNumber = value.startsWith(countryCode)
        ? value.slice(countryCode.length)
        : value.replace(/^\+\d+/, '');

    return (
        <div className="w-full max-w-sm">
            <div className="flex gap-2">
                {/* Country code selector */}
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setShowCodes(!showCodes)}
                        className="flex items-center gap-1 px-3 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white hover:bg-gray-700 transition-colors"
                    >
                        <span className="text-xl">
                            {countryCodes.find((c) => c.code === countryCode)?.flag || '🌍'}
                        </span>
                        <span className="text-sm text-gray-300">{countryCode}</span>
                        <svg
                            className={`w-4 h-4 transition-transform ${showCodes ? 'rotate-180' : ''}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>

                    {showCodes && (
                        <div className="absolute top-full left-0 mt-1 w-48 max-h-60 overflow-y-auto bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-50">
                            {countryCodes.map((country) => (
                                <button
                                    key={country.code}
                                    type="button"
                                    onClick={() => {
                                        const oldCode = countryCode;
                                        setCountryCode(country.code);
                                        setShowCodes(false);
                                        if (value.startsWith(oldCode)) {
                                            onChange(country.code + value.slice(oldCode.length));
                                        }
                                    }}
                                    className="flex items-center gap-2 w-full px-3 py-2 hover:bg-gray-700 transition-colors text-left text-white"
                                >
                                    <span className="text-xl">{country.flag}</span>
                                    <span className="text-sm">{country.code}</span>
                                    <span className="text-xs text-gray-400">{country.country}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Phone number input */}
                <input
                    type="tel"
                    value={displayNumber}
                    onChange={handlePhoneChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Phone number"
                    className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-lg"
                    disabled={isLoading}
                />
            </div>

            {error && (
                <p className="mt-2 text-red-400 text-sm">{error}</p>
            )}

            <button
                type="button"
                onClick={onSubmit}
                disabled={isLoading || value.length < 6}
                className="w-full mt-4 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors"
            >
                {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Sending code...
                    </span>
                ) : (
                    'Send Verification Code'
                )}
            </button>
        </div>
    );
}
