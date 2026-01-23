'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface QRScannerProps {
    onScan: (result: string) => void;
    onError?: (error: string) => void;
    className?: string;
}

export function QRScanner({ onScan, onError, className = '' }: QRScannerProps) {
    const [isScanning, setIsScanning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        return () => {
            if (scannerRef.current?.isScanning) {
                scannerRef.current.stop().catch(console.error);
            }
        };
    }, []);

    const startScanning = async () => {
        if (!containerRef.current) return;

        try {
            setError(null);
            const scanner = new Html5Qrcode('qr-reader');
            scannerRef.current = scanner;

            await scanner.start(
                { facingMode: 'environment' },
                {
                    fps: 10,
                    qrbox: { width: 250, height: 250 },
                },
                (decodedText) => {
                    scanner.stop().then(() => {
                        setIsScanning(false);
                        onScan(decodedText);
                    });
                },
                () => {
                    // Ignore decode failures (expected during scanning)
                }
            );

            setIsScanning(true);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to start camera';
            setError(message);
            onError?.(message);
        }
    };

    const stopScanning = async () => {
        if (scannerRef.current?.isScanning) {
            await scannerRef.current.stop();
            setIsScanning(false);
        }
    };

    return (
        <div className={`flex flex-col items-center gap-4 ${className}`}>
            <div
                id="qr-reader"
                ref={containerRef}
                className="w-full max-w-[300px] aspect-square bg-gray-900 rounded-2xl overflow-hidden"
            />

            {error && (
                <p className="text-red-500 text-sm text-center">{error}</p>
            )}

            <button
                onClick={isScanning ? stopScanning : startScanning}
                className={`px-6 py-3 rounded-full font-semibold transition-all ${isScanning
                        ? 'bg-red-500 hover:bg-red-600 text-white'
                        : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                    }`}
            >
                {isScanning ? 'Stop Scanning' : 'Start Scanning'}
            </button>

            {!isScanning && !error && (
                <p className="text-gray-400 text-sm text-center">
                    Point your camera at a Kredi QR code
                </p>
            )}
        </div>
    );
}
