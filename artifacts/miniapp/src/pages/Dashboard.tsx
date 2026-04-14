import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useWallet } from "@solana/wallet-adapter-react";
import { useAppContext } from "@/lib/app-context";
import {
  useGetToken,
  getGetTokenQueryKey,
  useGetMarketSummary,
  getGetMarketSummaryQueryKey,
} from "@workspace/api-client-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip,
} from "recharts";
import {
  TrendingUp, Activity, Users, DollarSign,
  ArrowUpRight, ArrowDownRight, Clock, Target,
  Copy, ExternalLink, Hourglass,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

function formatUsd(value: number | null | undefined): string {
  if (!value) return "—";
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

function formatPrice(price: string | null | undefined): string {
  if (!price || price === "0") return "—";
  const n = parseFloat(price);
  if (n === 0) return "—";
  if (n < 0.000001) return `$${n.toExponential(3)}`;
  if (n < 0.01) return `$${n.toFixed(8)}`;
  return `$${n.toFixed(4)}`;
}

function formatCount(n: number | null | undefined): string {
  if (!n) return "—";
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { connected } = useWallet();
  const { activeToken } = useAppContext();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!connected) setLocation("/");
    else if (!activeToken) setLocation("/create");
  }, [connected, activeToken, setLocation]);

  const { data: token, isLoading: isLoadingToken } = useGetToken(activeToken || "", {
    query: {
      enabled: !!activeToken,
      queryKey: getGetTokenQueryKey(activeToken || ""),
    },
  });

  const { data: market, isLoading: isLoadingMarket } = useGetMarketSummary(activeToken || "", {
    query: {
      enabled: !!activeToken,
      queryKey: getGetMarketSummaryQueryKey(activeToken || ""),
      refetchInterval: 15_000,
    },
  });

  if (!activeToken) return null;

  const hasPrice = !!(market?.price?.priceUsd && parseFloat(market.price.priceUsd) > 0);
  const isPositive = (market?.price?.priceChange24h ?? 0) >= 0;

  const copyMint = () => {
    navigator.clipboard.writeText(activeToken).then(() => {
      setCopied(true);
      toast({ title: "Copied!", description: "Mint address copied to clipboard." });
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-4 pb-4">

      {/* Header */}
      <div className="flex items-start justify-between">
        {isLoadingToken ? (
          <div className="flex items-center gap-3">
            <Skeleton className="w-12 h-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        ) : token ? (
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-secondary border-2 border-border overflow-hidden flex items-center justify-center flex-shrink-0">
              {token.logoUrl ? (
                <img src={token.logoUrl} alt={token.symbol} className="w-full h-full object-cover" />
              ) : (
                <span className="font-bold text-lg">{token.symbol.substring(0, 2)}</span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold flex items-center gap-2 flex-wrap">
                {token.name}
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs">
                  ${token.symbol}
                </Badge>
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-xs text-muted-foreground font-mono truncate">
                  {activeToken.substring(0, 6)}…{activeToken.substring(activeToken.length - 6)}
                </p>
                <button onClick={copyMint} className="text-muted-foreground hover:text-foreground transition-colors">
                  <Copy className="w-3 h-3" />
                </button>
                <a
                  href={`https://solscan.io/token/${activeToken}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        ) : null}

        {token?.isLive && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
            </span>
            <span className="text-xs font-semibold text-green-500 uppercase tracking-wider">LIVE</span>
          </div>
        )}
      </div>

      {/* Price Card */}
      <Card className="border-border bg-card/50 overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 pb-0 flex justify-between items-start">
            <div>
              <div className="text-xs text-muted-foreground font-medium mb-1 uppercase tracking-widest">Current Price</div>
              {isLoadingMarket ? (
                <Skeleton className="h-9 w-36" />
              ) : hasPrice ? (
                <div className="text-3xl font-bold font-mono tracking-tight">
                  {formatPrice(market?.price?.priceUsd)}
                </div>
              ) : (
                <div className="text-xl font-bold text-muted-foreground">Not Listed</div>
              )}
            </div>
            {isLoadingMarket ? (
              <Skeleton className="h-6 w-16 mt-1" />
            ) : hasPrice ? (
              <Badge
                variant="outline"
                className={`flex items-center gap-1 mt-1 ${isPositive
                  ? "bg-green-500/10 text-green-500 border-green-500/20"
                  : "bg-destructive/10 text-destructive border-destructive/20"
                }`}
              >
                {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {Math.abs(market?.price?.priceChange24h ?? 0).toFixed(2)}%
              </Badge>
            ) : null}
          </div>

          {/* Chart or Pending State */}
          <div className="h-[130px] w-full mt-3">
            {isLoadingMarket ? (
              <div className="h-full flex items-center justify-center">
                <Skeleton className="w-full h-20 mx-4" />
              </div>
            ) : hasPrice && market?.recentTransactions && market.recentTransactions.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={market.recentTransactions.map((tx, i) => ({
                    i,
                    price: parseFloat(market.price?.priceUsd ?? "0"),
                  }))}
                >
                  <XAxis dataKey="i" hide />
                  <YAxis domain={["auto", "auto"]} hide />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }}
                    itemStyle={{ color: "hsl(var(--foreground))" }}
                    formatter={(v: number) => [`$${v}`, "Price"]}
                    labelStyle={{ display: "none" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke={isPositive ? "#22c55e" : "hsl(var(--destructive))"}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground px-4">
                <Hourglass className="w-6 h-6 opacity-30" />
                <p className="text-xs text-center opacity-60">
                  Awaiting DEX listing. Chart appears once trading begins.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          {
            icon: DollarSign,
            label: "Market Cap",
            value: isLoadingMarket ? null : formatUsd(market?.price?.marketCap),
          },
          {
            icon: Activity,
            label: "24h Volume",
            value: isLoadingMarket ? null : formatUsd(market?.price?.volume24h),
          },
          {
            icon: Users,
            label: "Holders",
            value: isLoadingMarket ? null : formatCount(market?.holders?.holdersCount),
          },
          {
            icon: TrendingUp,
            label: "Initial Liq.",
            value: isLoadingToken ? null : token?.initialLiquidity ? `${token.initialLiquidity} SOL` : "—",
          },
        ].map(({ icon: Icon, label, value }) => (
          <Card key={label} className="bg-secondary/30 border-border/50">
            <CardContent className="p-3 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="w-3 h-3" />
                {label}
              </div>
              {value === null ? (
                <Skeleton className="h-5 w-20 mt-1" />
              ) : (
                <div className="text-base font-bold font-mono">{value}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Multiplier Tracker */}
      <Card className="border-border">
        <CardHeader className="p-4 pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" /> Target Multipliers
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 pt-0">
          <div className="relative flex items-center justify-between">
            <div className="absolute left-[16%] right-[16%] top-5 h-[2px] bg-border z-0" />
            {(["2x", "5x", "10x"] as const).map((mult) => {
              const key = `reached${mult}` as "reached2x" | "reached5x" | "reached10x";
              const reached = market?.multipliers?.[key] ?? false;
              return (
                <div key={mult} className="flex flex-col items-center gap-2 z-10">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 font-bold text-sm transition-all ${
                    reached
                      ? "border-primary bg-primary text-primary-foreground shadow-[0_0_14px_rgba(139,92,246,0.5)]"
                      : "border-border bg-card text-muted-foreground"
                  }`}>
                    {mult}
                  </div>
                  <span className={`text-[10px] font-medium ${reached ? "text-primary" : "text-muted-foreground"}`}>
                    {reached ? "Reached" : "Pending"}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Live Transactions */}
      <Card className="border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" /> Live Transactions
            </span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
              {hasPrice ? "Real-time" : "No data"}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[200px] w-full">
            {isLoadingMarket ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : market?.recentTransactions && market.recentTransactions.length > 0 ? (
              <div className="divide-y divide-border">
                {market.recentTransactions.map((tx) => {
                  const isBuy = tx.type.toLowerCase() === "buy";
                  return (
                    <div key={tx.signature} className="p-3 flex items-center justify-between text-sm hover:bg-secondary/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isBuy ? "bg-green-500/10 text-green-500" : "bg-destructive/10 text-destructive"}`}>
                          {isBuy ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="font-medium flex items-center gap-1.5">
                            {isBuy ? "Buy" : "Sell"}
                            <span className="text-xs text-muted-foreground font-mono">
                              {tx.wallet.substring(0, 4)}…{tx.wallet.substring(tx.wallet.length - 4)}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(tx.timestamp * 1000), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                      <div className={`font-mono font-medium text-sm ${isBuy ? "text-green-500" : "text-destructive"}`}>
                        {isBuy ? "+" : "−"}{tx.amount || "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground text-sm flex flex-col items-center justify-center h-full gap-2">
                <Activity className="w-8 h-8 opacity-20" />
                <span className="text-xs">No transactions yet. They appear here once trading begins.</span>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Explorer Links */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs gap-1.5"
          onClick={() => window.open(`https://solscan.io/token/${activeToken}`, "_blank")}
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Solscan
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs gap-1.5"
          onClick={() => window.open(`https://dexscreener.com/solana/${activeToken}`, "_blank")}
        >
          <ExternalLink className="w-3.5 h-3.5" />
          DexScreener
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs gap-1.5"
          onClick={() => window.open(`https://birdeye.so/token/${activeToken}?chain=solana`, "_blank")}
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Birdeye
        </Button>
      </div>
    </div>
  );
}
