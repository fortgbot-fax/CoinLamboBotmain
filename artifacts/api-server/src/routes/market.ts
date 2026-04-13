import { Router, type IRouter } from "express";
import {
  GetTokenPriceParams,
  GetTokenPriceResponse,
  GetTokenHoldersParams,
  GetTokenHoldersResponse,
  GetTokenTransactionsParams,
  GetTokenTransactionsQueryParams,
  GetTokenTransactionsResponse,
  GetMarketSummaryParams,
  GetMarketSummaryResponse,
} from "@workspace/api-zod";

const HELIUS_API_KEY = process.env.HELIUS_API_KEY || "";
const HELIUS_RPC = `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;

const router: IRouter = Router();

async function fetchDexScreener(mintAddress: string) {
  try {
    const resp = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${mintAddress}`
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as { pairs?: Array<{ priceUsd?: string; priceNative?: string; marketCap?: number; volume?: { h24?: number }; priceChange?: { h24?: number }; liquidity?: { usd?: number }; dexId?: string; pairAddress?: string }> };
    const pair = data.pairs?.[0];
    if (!pair) return null;
    return {
      priceUsd: pair.priceUsd || null,
      priceNative: pair.priceNative || null,
      marketCap: pair.marketCap || null,
      volume24h: pair.volume?.h24 || null,
      priceChange24h: pair.priceChange?.h24 || null,
      liquidity: pair.liquidity?.usd || null,
      dexId: pair.dexId || null,
      pairAddress: pair.pairAddress || null,
    };
  } catch {
    return {
      priceUsd: null,
      priceNative: null,
      marketCap: null,
      volume24h: null,
      priceChange24h: null,
      liquidity: null,
      dexId: null,
      pairAddress: null,
    };
  }
}

async function fetchHolders(mintAddress: string) {
  try {
    const resp = await fetch(HELIUS_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTokenLargestAccounts",
        params: [mintAddress],
      }),
    });
    const data = (await resp.json()) as { result?: { value?: Array<{ address: string; uiAmount: number; uiAmountString: string }> } };
    const accounts = data.result?.value || [];
    const totalSupply = accounts.reduce(
      (sum: number, a: { uiAmount: number }) => sum + (a.uiAmount || 0),
      0
    );
    const topHolders = accounts.slice(0, 10).map((a: { address: string; uiAmount: number; uiAmountString: string }) => ({
      address: a.address,
      balance: a.uiAmountString || String(a.uiAmount || 0),
      percentage: totalSupply > 0 ? ((a.uiAmount || 0) / totalSupply) * 100 : 0,
    }));
    return {
      holdersCount: accounts.length,
      topHolders,
    };
  } catch {
    return { holdersCount: 0, topHolders: [] };
  }
}

async function fetchTransactions(mintAddress: string, limit: number = 20) {
  try {
    const resp = await fetch(HELIUS_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getSignaturesForAddress",
        params: [mintAddress, { limit }],
      }),
    });
    const data = (await resp.json()) as { result?: Array<{ signature: string; blockTime?: number; memo?: string }> };
    const sigs = data.result || [];
    return sigs.map((s: { signature: string; blockTime: number; memo?: string }) => ({
      signature: s.signature,
      type: s.memo?.includes("sell") ? "sell" : "buy",
      amount: "0",
      price: null,
      wallet: mintAddress,
      timestamp: s.blockTime || Math.floor(Date.now() / 1000),
    }));
  } catch {
    return [];
  }
}

router.get("/market/:mintAddress/price", async (req, res): Promise<void> => {
  const params = GetTokenPriceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const raw = Array.isArray(params.data.mintAddress)
    ? params.data.mintAddress[0]
    : params.data.mintAddress;
  const price = await fetchDexScreener(raw);
  res.json(GetTokenPriceResponse.parse(price || {}));
});

router.get("/market/:mintAddress/holders", async (req, res): Promise<void> => {
  const params = GetTokenHoldersParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const raw = Array.isArray(params.data.mintAddress)
    ? params.data.mintAddress[0]
    : params.data.mintAddress;
  const holders = await fetchHolders(raw);
  res.json(GetTokenHoldersResponse.parse(holders));
});

router.get(
  "/market/:mintAddress/transactions",
  async (req, res): Promise<void> => {
    const params = GetTokenTransactionsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const query = GetTokenTransactionsQueryParams.safeParse(req.query);
    const limit = query.success ? query.data.limit : 20;
    const raw = Array.isArray(params.data.mintAddress)
      ? params.data.mintAddress[0]
      : params.data.mintAddress;
    const txs = await fetchTransactions(raw, limit ?? 20);
    res.json(GetTokenTransactionsResponse.parse(txs));
  }
);

router.get(
  "/market/:mintAddress/summary",
  async (req, res): Promise<void> => {
    const params = GetMarketSummaryParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const raw = Array.isArray(params.data.mintAddress)
      ? params.data.mintAddress[0]
      : params.data.mintAddress;
    const [price, holders, txs] = await Promise.all([
      fetchDexScreener(raw),
      fetchHolders(raw),
      fetchTransactions(raw, 20),
    ]);

    const initialPrice = null;
    const currentPrice = price?.priceUsd || null;
    let multiplier = null;
    if (initialPrice && currentPrice) {
      multiplier = parseFloat(currentPrice) / parseFloat(initialPrice);
    }

    const summary = {
      price: price || {},
      holders,
      recentTransactions: txs,
      multipliers: {
        initialPrice,
        currentPrice,
        multiplier,
        reached2x: (multiplier || 0) >= 2,
        reached5x: (multiplier || 0) >= 5,
        reached10x: (multiplier || 0) >= 10,
      },
    };
    res.json(GetMarketSummaryResponse.parse(summary));
  }
);

export default router;
