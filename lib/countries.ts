export interface Country {
    code: string;
    country: string;
    name: string;
    flag: string;
    currency: string;
    exchangeRate: number; // Approx rate to 1 USD
}

export const COUNTRIES: Country[] = [
    // North America
    { code: '+1', country: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', exchangeRate: 1 },
    { code: '+1', country: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD', exchangeRate: 1.35 },
    { code: '+52', country: 'MX', name: 'Mexico', flag: '🇲🇽', currency: 'MXN', exchangeRate: 17.5 },

    // Central America
    { code: '+502', country: 'GT', name: 'Guatemala', flag: '🇬🇹', currency: 'GTQ', exchangeRate: 7.8 },
    { code: '+503', country: 'SV', name: 'El Salvador', flag: '🇸🇻', currency: 'USD', exchangeRate: 1 },
    { code: '+504', country: 'HN', name: 'Honduras', flag: '🇭🇳', currency: 'HNL', exchangeRate: 24.7 },
    { code: '+505', country: 'NI', name: 'Nicaragua', flag: '🇳🇮', currency: 'NIO', exchangeRate: 36.6 },
    { code: '+506', country: 'CR', name: 'Costa Rica', flag: '🇨🇷', currency: 'CRC', exchangeRate: 515 },
    { code: '+507', country: 'PA', name: 'Panama', flag: '🇵🇦', currency: 'USD', exchangeRate: 1 },
    { code: '+501', country: 'BZ', name: 'Belize', flag: '🇧🇿', currency: 'BZD', exchangeRate: 2 },

    // South America
    { code: '+55', country: 'BR', name: 'Brazil', flag: '🇧🇷', currency: 'BRL', exchangeRate: 4.9 },
    { code: '+57', country: 'CO', name: 'Colombia', flag: '🇨🇴', currency: 'COP', exchangeRate: 3900 },
    { code: '+58', country: 'VE', name: 'Venezuela', flag: '🇻🇪', currency: 'VES', exchangeRate: 36.2 },
    { code: '+56', country: 'CL', name: 'Chile', flag: '🇨🇱', currency: 'CLP', exchangeRate: 980 },
    { code: '+54', country: 'AR', name: 'Argentina', flag: '🇦🇷', currency: 'ARS', exchangeRate: 850 },
    { code: '+51', country: 'PE', name: 'Peru', flag: '🇵🇪', currency: 'PEN', exchangeRate: 3.7 },
    { code: '+593', country: 'EC', name: 'Ecuador', flag: '🇪🇨', currency: 'USD', exchangeRate: 1 },
    { code: '+595', country: 'PY', name: 'Paraguay', flag: '🇵🇾', currency: 'PYG', exchangeRate: 7280 },
    { code: '+598', country: 'UY', name: 'Uruguay', flag: '🇺🇾', currency: 'UYU', exchangeRate: 39 },
    { code: '+591', country: 'BO', name: 'Bolivia', flag: '🇧🇴', currency: 'BOB', exchangeRate: 6.9 },
    { code: '+592', country: 'GY', name: 'Guyana', flag: '🇬🇾', currency: 'GYD', exchangeRate: 209 },
    { code: '+597', country: 'SR', name: 'Suriname', flag: '🇸🇷', currency: 'SRD', exchangeRate: 35.8 },

    // Caribbean
    { code: '+1809', country: 'DO', name: 'Dominican Republic', flag: '🇩🇴', currency: 'DOP', exchangeRate: 59 },
    { code: '+1876', country: 'JM', name: 'Jamaica', flag: '🇯🇲', currency: 'JMD', exchangeRate: 155 },
    { code: '+1868', country: 'TT', name: 'Trinidad & Tobago', flag: '🇹🇹', currency: 'TTD', exchangeRate: 6.8 },
    { code: '+1246', country: 'BB', name: 'Barbados', flag: '🇧🇧', currency: 'BBD', exchangeRate: 2 },
    { code: '+1242', country: 'BS', name: 'Bahamas', flag: '🇧🇸', currency: 'BSD', exchangeRate: 1 },
    { code: '+1758', country: 'LC', name: 'Saint Lucia', flag: '🇱🇨', currency: 'XCD', exchangeRate: 2.7 },
    { code: '+1784', country: 'VC', name: 'St. Vincent', flag: '🇻🇨', currency: 'XCD', exchangeRate: 2.7 },
    { code: '+1473', country: 'GD', name: 'Grenada', flag: '🇬🇩', currency: 'XCD', exchangeRate: 2.7 },
    { code: '+1268', country: 'AG', name: 'Antigua', flag: '🇦🇬', currency: 'XCD', exchangeRate: 2.7 },
    { code: '+1767', country: 'DM', name: 'Dominica', flag: '🇩🇲', currency: 'XCD', exchangeRate: 2.7 },
    { code: '+1869', country: 'KN', name: 'St. Kitts', flag: '🇰🇳', currency: 'XCD', exchangeRate: 2.7 },
    { code: '+509', country: 'HT', name: 'Haiti', flag: '🇭🇹', currency: 'HTG', exchangeRate: 132 },
    { code: '+53', country: 'CU', name: 'Cuba', flag: '🇨🇺', currency: 'CUP', exchangeRate: 24 },
];
