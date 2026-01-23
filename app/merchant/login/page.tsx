'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { PhoneInput } from '@/components/user/PhoneInput';
import { OTPInput } from '@/components/user/OTPInput';
import { useMerchantAuth } from '@/hooks/useAuth';

type Step = 'phone' | 'otp';

export default function MerchantLoginPage() {
    const router = useRouter();
    const { setMerchant } = useMerchantAuth();

    const [step, setStep] = useState<Step>('phone');
    const [phone, setPhone] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSendOtp = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const res = await fetch('/api/auth/send-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to send code');
            }

            if (data.demo_otp) {
                console.log(`Demo OTP: ${data.demo_otp}`);
            }

            setStep('otp');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOtp = async (otp: string) => {
        setIsLoading(true);
        setError(null);

        try {
            // For demo: we'll simulate merchant login
            // In production, this would verify against merchants table

            // Demo merchant data
            const demoMerchant = {
                id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
                businessName: 'Demo Corner Store',
                token: 'demo-token',
            };

            setMerchant(demoMerchant.id, demoMerchant.businessName, demoMerchant.token);
            router.push('/merchant/dashboard');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Invalid code');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-sm"
            >
                {/* Logo */}
                <div className="flex items-center justify-center gap-3 mb-8">
                    <Image
                        src="/icon.png"
                        alt="Kredi"
                        width={48}
                        height={48}
                        className="rounded-xl"
                    />
                    <div>
                        <span className="text-xl font-bold">Kredi</span>
                        <span className="text-[#f5c211] text-sm block">Merchant</span>
                    </div>
                </div>

                {step === 'phone' && (
                    <>
                        <h1 className="text-2xl font-bold text-center mb-2">Merchant Login</h1>
                        <p className="text-gray-400 text-center mb-8">
                            Enter your registered phone number
                        </p>

                        <PhoneInput
                            value={phone}
                            onChange={setPhone}
                            onSubmit={handleSendOtp}
                            isLoading={isLoading}
                            error={error}
                        />
                    </>
                )}

                {step === 'otp' && (
                    <>
                        <h1 className="text-2xl font-bold text-center mb-2">Enter Code</h1>
                        <p className="text-gray-400 text-center mb-8">
                            Sent to {phone}
                        </p>

                        <OTPInput
                            onComplete={handleVerifyOtp}
                            isLoading={isLoading}
                            error={error}
                            onResend={handleSendOtp}
                        />

                        <button
                            onClick={() => setStep('phone')}
                            className="w-full mt-6 text-gray-500 hover:text-gray-300 transition-colors text-center"
                        >
                            Change number
                        </button>
                    </>
                )}
            </motion.div>
        </div>
    );
}
