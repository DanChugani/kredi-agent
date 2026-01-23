/**
 * Region detection based on phone number country codes
 * Used to provide culturally appropriate AI conversations
 */

export type Region = 'latam' | 'caribbean' | 'us_canada' | 'other';

interface RegionInfo {
    region: Region;
    country: string;
    culturalContext: string;
}

// Country code to region mapping
const COUNTRY_CODE_MAP: Record<string, RegionInfo> = {
    // Latin America (Spanish-speaking, uses "chamba", "puesto", etc.)
    '+52': { region: 'latam', country: 'Mexico', culturalContext: 'Mexican Spanish, "chamba" for informal work' },
    '+502': { region: 'latam', country: 'Guatemala', culturalContext: 'Central American Spanish' },
    '+503': { region: 'latam', country: 'El Salvador', culturalContext: 'Central American Spanish' },
    '+504': { region: 'latam', country: 'Honduras', culturalContext: 'Central American Spanish' },
    '+505': { region: 'latam', country: 'Nicaragua', culturalContext: 'Central American Spanish' },
    '+506': { region: 'latam', country: 'Costa Rica', culturalContext: 'Central American Spanish' },
    '+507': { region: 'latam', country: 'Panama', culturalContext: 'Central American Spanish' },
    '+51': { region: 'latam', country: 'Peru', culturalContext: 'Andean Spanish, "chamba" common' },
    '+57': { region: 'latam', country: 'Colombia', culturalContext: 'Colombian Spanish' },
    '+58': { region: 'latam', country: 'Venezuela', culturalContext: 'Venezuelan Spanish' },
    '+54': { region: 'latam', country: 'Argentina', culturalContext: 'Rioplatense Spanish' },
    '+56': { region: 'latam', country: 'Chile', culturalContext: 'Chilean Spanish' },
    '+593': { region: 'latam', country: 'Ecuador', culturalContext: 'Andean Spanish' },
    '+591': { region: 'latam', country: 'Bolivia', culturalContext: 'Andean Spanish' },
    '+595': { region: 'latam', country: 'Paraguay', culturalContext: 'Paraguayan Spanish' },
    '+598': { region: 'latam', country: 'Uruguay', culturalContext: 'Rioplatense Spanish' },
    '+55': { region: 'latam', country: 'Brazil', culturalContext: 'Brazilian Portuguese' },

    // Caribbean (English/French/Dutch speaking, different work culture)
    '+1876': { region: 'caribbean', country: 'Jamaica', culturalContext: 'Jamaican English, hustling culture' },
    '+1868': { region: 'caribbean', country: 'Trinidad and Tobago', culturalContext: 'Trinidadian English' },
    '+1246': { region: 'caribbean', country: 'Barbados', culturalContext: 'Bajan English' },
    '+1758': { region: 'caribbean', country: 'Saint Lucia', culturalContext: 'Saint Lucian English/Creole' },
    '+1767': { region: 'caribbean', country: 'Dominica', culturalContext: 'Dominican English/Creole' },
    '+1784': { region: 'caribbean', country: 'Saint Vincent', culturalContext: 'Vincentian English' },
    '+1473': { region: 'caribbean', country: 'Grenada', culturalContext: 'Grenadian English' },
    '+1264': { region: 'caribbean', country: 'Anguilla', culturalContext: 'Anguillan English' },
    '+1268': { region: 'caribbean', country: 'Antigua and Barbuda', culturalContext: 'Antiguan English' },
    '+1284': { region: 'caribbean', country: 'British Virgin Islands', culturalContext: 'BVI English' },
    '+1345': { region: 'caribbean', country: 'Cayman Islands', culturalContext: 'Caymanian English' },
    '+1441': { region: 'caribbean', country: 'Bermuda', culturalContext: 'Bermudian English' },
    '+1649': { region: 'caribbean', country: 'Turks and Caicos', culturalContext: 'TCI English' },
    '+1809': { region: 'caribbean', country: 'Dominican Republic', culturalContext: 'Dominican Spanish' },
    '+1829': { region: 'caribbean', country: 'Dominican Republic', culturalContext: 'Dominican Spanish' },
    '+1849': { region: 'caribbean', country: 'Dominican Republic', culturalContext: 'Dominican Spanish' },
    '+1787': { region: 'caribbean', country: 'Puerto Rico', culturalContext: 'Puerto Rican Spanish' },
    '+1939': { region: 'caribbean', country: 'Puerto Rico', culturalContext: 'Puerto Rican Spanish' },
    '+509': { region: 'caribbean', country: 'Haiti', culturalContext: 'Haitian Creole/French' },
    '+599': { region: 'caribbean', country: 'Curaçao', culturalContext: 'Papiamento/Dutch' },
    '+297': { region: 'caribbean', country: 'Aruba', culturalContext: 'Papiamento/Dutch' },

    // US & Canada
    '+1': { region: 'us_canada', country: 'US/Canada', culturalContext: 'North American English' },
};

/**
 * Detect region from phone number
 */
export function detectRegionFromPhone(phone: string): RegionInfo {
    // Normalize phone number
    const normalized = phone.replace(/[\s\-\(\)]/g, '');

    // Try longer codes first (Caribbean +1xxx codes)
    const sortedCodes = Object.keys(COUNTRY_CODE_MAP).sort((a, b) => b.length - a.length);

    for (const code of sortedCodes) {
        if (normalized.startsWith(code)) {
            return COUNTRY_CODE_MAP[code];
        }
    }

    // Default fallback
    return {
        region: 'other',
        country: 'Unknown',
        culturalContext: 'General international English',
    };
}

/**
 * Get cultural context prompt additions based on region
 */
export function getCulturalContextPrompt(region: Region): string {
    switch (region) {
        case 'latam':
            return `
CULTURAL CONTEXT (Latin America)
- Know informal work terms: 'Chamba', 'Puesto', 'Jornada', 'Maestro de obra', 'Changarrito'
- Income volatility is normal—a vendor might earn $200 one week and $40 the next
- Many have never had formal financial services—be patient
- Understand "feria" (small change), "lana" (money), "quincena" (bi-weekly pay)`;

        case 'caribbean':
            return `
CULTURAL CONTEXT (Caribbean)
- Understand hustle culture: 'side ting', 'likkle hustle', 'run a food'
- Many work multiple informal jobs - fishing, vending, tourism services
- Remittances are common income sources
- Understand terms like 'pardner' (savings group), 'box hand' (rotating credit)
- Be aware of seasonal tourism income fluctuations`;

        case 'us_canada':
            return `
CULTURAL CONTEXT (US/Canada)
- Gig economy is common: Uber, DoorDash, freelance work
- Many live paycheck to paycheck despite formal employment
- Credit history often gatekeeps traditional banking
- Understand side hustles alongside main jobs`;

        default:
            return `
CULTURAL CONTEXT (International)
- Be adaptable to different work cultures
- Informal economy is common globally
- Income volatility is normal for many workers`;
    }
}
