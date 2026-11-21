import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getValidShopeeToken } from '@/lib/shopee-client';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Cron — Refresh all Shopee shop tokens.
 * Shopee access tokens last 4h, refresh tokens 30 days (and rotate on every refresh).
 * Refreshing proactively keeps the refresh token alive so shops never need re-authorising.
 * Auth: Authorization: Bearer <CRON_SECRET>
 */
export async function GET(request: Request) {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
        return NextResponse.json({ error: 'CRON_SECRET missing' }, { status: 500 });
    }
    if (request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const res = await query(
        'SELECT shop_id, shop_name, refresh_token_expires_at FROM credentials.refresh_shopeeshops_token'
    );

    const results: any[] = [];
    // Sequential to stay gentle on Shopee rate limits
    for (const shop of res.rows) {
        const shopId = Number(shop.shop_id);
        try {
            await getValidShopeeToken(shopId, true); // force refresh + save new tokens
            results.push({ shopId, shopName: shop.shop_name, success: true });
        } catch (e: any) {
            const daysLeft = Math.floor(
                (new Date(shop.refresh_token_expires_at).getTime() - Date.now()) / 86400000
            );
            console.error(`[cron/refresh-shopee-tokens] shop ${shopId} failed:`, e.message);
            results.push({
                shopId,
                shopName: shop.shop_name,
                success: false,
                error: e.message,
                refreshTokenDaysLeft: daysLeft,
            });
        }
    }

    const failed = results.filter(r => !r.success).length;
    return NextResponse.json(
        { success: failed === 0, total: results.length, failed, results },
        { status: failed === 0 ? 200 : 207 }
    );
}
