'use client';

import { QRCodeSVG } from 'qrcode.react';

interface QRGeneratorProps {
    value: string;
    size?: number;
    bgColor?: string;
    fgColor?: string;
    includeMargin?: boolean;
    className?: string;
}

export function QRGenerator({
    value,
    size = 200,
    bgColor = '#ffffff',
    fgColor = '#000000',
    includeMargin = true,
    className = '',
}: QRGeneratorProps) {
    return (
        <div className={`inline-block rounded-2xl bg-white p-4 shadow-lg ${className}`}>
            <QRCodeSVG
                value={value}
                size={size}
                bgColor={bgColor}
                fgColor={fgColor}
                level="H"
                includeMargin={includeMargin}
            />
        </div>
    );
}
