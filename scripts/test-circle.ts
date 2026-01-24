import { initiateDeveloperControlledWalletsClient } from '@circle-fin/developer-controlled-wallets';
import fs from 'fs';
import path from 'path';

// Manually load .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
        // Skip comments and empty lines
        if (!line || line.startsWith('#')) return;

        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
            const key = match[1].trim();
            const value = match[2].trim();
            process.env[key] = value;
        }
    });
}

async function main() {
    const apiKey = process.env.CIRCLE_API_KEY;
    const entitySecret = process.env.CIRCLE_ENTITY_SECRET;
    const walletId = process.env.KREDI_VAULT_WALLET_ID;

    console.log('Checking configuration...');
    console.log(`API Key present: ${!!apiKey}`);
    console.log(`Entity Secret present: ${!!entitySecret}`);
    console.log(`Wallet ID: ${walletId}`);

    if (!apiKey || !entitySecret || !walletId) {
        console.error('Missing configuration');
        process.exit(1);
    }

    const client = initiateDeveloperControlledWalletsClient({
        apiKey,
        entitySecret,
    });

    try {
        console.log('Fetching wallet balance...');
        const response = await client.getWalletTokenBalance({
            id: walletId,
        });

        console.log('Response:', JSON.stringify(response.data, null, 2));

        const usdc = response.data?.tokenBalances?.find(t => t.token?.symbol === 'USDC');
        if (usdc) {
            console.log(`USDC Balance: ${usdc.amount}`);
        } else {
            console.log('No USDC balance found');
        }

    } catch (error: any) {
        console.error('Error fetching balance:', error.response?.data || error.message);
    }
}

main();
