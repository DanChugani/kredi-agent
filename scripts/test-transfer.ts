import { initiateDeveloperControlledWalletsClient } from '@circle-fin/developer-controlled-wallets';
import fs from 'fs';
import path from 'path';

// Manually load .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
        if (!line || line.startsWith('#')) return;
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
            process.env[match[1].trim()] = match[2].trim();
        }
    });
}

async function main() {
    const apiKey = process.env.CIRCLE_API_KEY;
    const entitySecret = process.env.CIRCLE_ENTITY_SECRET;
    const vaultWalletId = process.env.KREDI_VAULT_WALLET_ID;
    const tokenId = process.env.USDC_TOKEN_ID;

    // Use the merchant address provided by user or fall back to a safe placeholder
    // User provided: DEMO_MERCHANT_ADDRESS=0xe85bd83b15406cc30cd6d71627de297322fb53f0
    const destinationAddress = process.env.DEMO_MERCHANT_ADDRESS || '0xe85bd83b15406cc30cd6d71627de297322fb53f0';

    console.log('--- Configuration ---');
    console.log(`Vault ID: ${vaultWalletId}`);
    console.log(`Token ID: ${tokenId}`);
    console.log(`Destination: ${destinationAddress}`);
    console.log('---------------------');

    if (!apiKey || !entitySecret || !vaultWalletId || !tokenId) {
        console.error('Missing configuration');
        process.exit(1);
    }

    const client = initiateDeveloperControlledWalletsClient({
        apiKey,
        entitySecret,
    });

    try {
        console.log('Attempting transfer of 0.1 USDC...');

        const response = await client.createTransaction({
            walletId: vaultWalletId,
            tokenId: tokenId,
            destinationAddress: destinationAddress,
            amount: ['0.1'],
            fee: {
                type: 'level',
                config: {
                    feeLevel: 'MEDIUM',
                },
            },
        });

        console.log('Success!');
        console.log('Transaction:', JSON.stringify(response.data, null, 2));

    } catch (error: any) {
        console.error('Transfer Failed!');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Error:', error.message);
        }
    }
}

main();
