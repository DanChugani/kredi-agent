import { initiateDeveloperControlledWalletsClient } from '@circle-fin/developer-controlled-wallets';

// Initialize Circle client
let circleClient: ReturnType<typeof initiateDeveloperControlledWalletsClient> | null = null;

export function getCircleClient() {
    if (!circleClient) {
        const apiKey = process.env.CIRCLE_API_KEY;
        const entitySecret = process.env.CIRCLE_ENTITY_SECRET;

        if (!apiKey || !entitySecret) {
            throw new Error('Circle API credentials not configured');
        }

        circleClient = initiateDeveloperControlledWalletsClient({
            apiKey,
            entitySecret,
        });
    }
    return circleClient;
}

/**
 * Create a wallet for a merchant
 */
export async function createMerchantWallet(merchantId: string): Promise<{
    walletId: string;
    address: string;
}> {
    const client = getCircleClient();
    const walletSetId = process.env.CIRCLE_WALLET_SET_ID;

    if (!walletSetId) {
        throw new Error('CIRCLE_WALLET_SET_ID not configured');
    }

    const response = await client.createWallets({
        walletSetId,
        // Arc L1 - use 'ETH-SEPOLIA' for demo/testnet, replace with Arc chain when available
        // Arc L1 - use 'ARC-TESTNET'
        blockchains: ['ARC-TESTNET'] as unknown as Parameters<typeof client.createWallets>[0]['blockchains'],
        count: 1,
        metadata: [{ name: 'merchantId', refId: merchantId }],
    });

    const wallet = response.data?.wallets?.[0];
    if (!wallet) {
        throw new Error('Failed to create wallet');
    }

    return {
        walletId: wallet.id,
        address: wallet.address,
    };
}

/**
 * Get USDC balance for a wallet
 */
export async function getWalletBalance(walletId: string): Promise<string> {
    const client = getCircleClient();

    const response = await client.getWalletTokenBalance({
        id: walletId,
    });

    // Find USDC balance
    const usdcBalance = response.data?.tokenBalances?.find(
        (tb) => tb.token?.symbol?.includes('USDC')
    );

    return usdcBalance?.amount || '0';
}

/**
 * Transfer USDC from Kredi Vault to merchant wallet
 */
export async function transferUSDC(
    toWalletId: string,
    toAddress: string,
    amount: string
): Promise<{
    transactionId: string;
    txHash?: string;
}> {
    const client = getCircleClient();
    const vaultWalletId = process.env.KREDI_VAULT_WALLET_ID;

    if (!vaultWalletId) {
        throw new Error('KREDI_VAULT_WALLET_ID not configured');
    }

    const tokenId = process.env.USDC_TOKEN_ID || '15dc2b5d-0994-58b0-bf8c-3a0501148ee8'; // Default to known Arc Testnet USDC ID

    // Create transfer from vault to merchant
    const response = await client.createTransaction({
        walletId: vaultWalletId,
        tokenId: tokenId, // USDC on Arc/testnet
        destinationAddress: toAddress,
        amount: [amount],
        fee: {
            type: 'level',
            config: {
                feeLevel: 'MEDIUM',
            },
        },
    });

    const transaction = response.data;
    if (!transaction?.id) {
        throw new Error('Failed to create transaction');
    }

    return {
        transactionId: transaction.id,
        txHash: (transaction as { txHash?: string }).txHash,
    };
}

/**
 * Get transaction status
 */
export async function getTransactionStatus(transactionId: string): Promise<{
    status: string;
    txHash?: string;
    error?: string;
}> {
    const client = getCircleClient();

    const response = await client.getTransaction({
        id: transactionId,
    });

    const transaction = response.data?.transaction;

    return {
        status: transaction?.state || 'UNKNOWN',
        txHash: transaction?.txHash,
        error: transaction?.errorReason,
    };
}

/**
 * Check if Circle is properly configured
 */
export function isCircleConfigured(): boolean {
    return Boolean(
        process.env.CIRCLE_API_KEY &&
        process.env.CIRCLE_ENTITY_SECRET &&
        process.env.CIRCLE_WALLET_SET_ID &&
        process.env.KREDI_VAULT_WALLET_ID
    );
}

/**
 * Get Arc Explorer URL for a transaction
 */
export function getExplorerUrl(txHash: string): string {
    const baseUrl = process.env.NEXT_PUBLIC_ARC_EXPLORER_URL || 'https://explorer.arc.io';
    return `${baseUrl}/tx/${txHash}`;
}
