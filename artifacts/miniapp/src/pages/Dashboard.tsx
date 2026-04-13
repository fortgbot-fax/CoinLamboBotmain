import { useEffect } from "react";
import { useLocation } from "wouter";
import { useWallet } from "@solana/wallet-adapter-react";
import { useAppContext } from "@/lib/app-context";
import { 
  useGetToken, 
  getGetTokenQueryKey, 
  useGetMarketSummary, 
  getGetMarketSummaryQueryKey 
} from "@workspace/api-client-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip 
} from "recharts";
import { 
  TrendingUp, Activity, Users, DollarSign, 
  ArrowUpRight, ArrowDownRight, Clock, Target
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { connected } = useWallet();
  const { activeToken } = useAppContext();

  useEffect(() => {
    if (!connected) {
      setLocation("/");
    } else if (!activeToken) {
      setLocation("/create");
    }
  }, [connected, activeToken, setLocation]);

  const { data: token, isLoading: isLoadingToken } = useGetToken(activeToken || "", {
    query: {
      enabled: !!activeToken,
      queryKey: getGetTokenQueryKey(activeToken || ""),
    }
  });

  const { data: market, isLoading: isLoadingMarket } = useGetMarketSummary(activeToken || "", {
    query: {
      enabled: !!activeToken,
      queryKey: getGetMarketSummaryQueryKey(activeToken || ""),
      refetchInterval: 10000, // Auto refresh every 10s
    }
  });

  // Mock chart data for visual effect
  const chartData = [
    { time: "00:00", price: 0.00012 },
    { time: "04:00", price: 0.00015 },
    { time: "08:00", price: 0.00014 },
    { time: "12:00", price: 0.00018 },
    { time: "16:00", price: 0.00022 },
    { time: "20:00", price: 0.00021 },
    { time: "24:00", price: 0.00025 },
  ];

  if (!activeToken) return null;

  const isPositive = (market?.price?.priceChange24h || 0) >= 0;

  return (
    <div className="space-y-4 pb-4">
      {/* Header Area */}
      <div className="flex items-center justify-between">
        {isLoadingToken ? (
          <div className="flex items-center gap-3">
            <Skeleton className="w-12 h-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        ) : token ? (
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-secondary border-2 border-border overflow-hidden flex items-center justify-center">
              {token.logoUrl ? (
                <img src={token.logoUrl} alt={token.symbol} className="w-full h-full object-cover" />
              ) : (
                <span className="font-bold text-lg">{token.symbol.substring(0, 2)}</span>
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                {token.name} 
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs">
                  ${token.symbol}
                </Badge>
              </h1>
              <p className="text-xs text-muted-foreground font-mono">
                {token.mintAddress.substring(0, 4)}...{token.mintAddress.substring(token.mintAddress.length - 4)}
              </p>
            </div>
          </div>
        ) : null}

        {token?.isLive && (
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-success"></span>
            </span>
            <span className="text-xs font-medium text-success uppercase tracking-wider">LIVE</span>
          </div>
        )}
      </div>

      {/* Price & Chart */}
      <Card className="border-border bg-card/50 overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 pb-0 flex justify-between items-end">
            <div>
              <div className="text-sm text-muted-foreground font-medium mb-1">Current Price</div>
              {isLoadingMarket ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <div className="text-3xl font-bold font-mono tracking-tight">
                  ${market?.price?.priceUsd || "0.0000"}
                </div>
              )}
            </div>
            {isLoadingMarket ? (
              <Skeleton className="h-6 w-16" />
            ) : (
              <Badge 
                variant="outline" 
                className={`flex items-center gap-1 ${isPositive ? 'bg-success/10 text-success border-success/20' : 'bg-destructive/10 text-destructive border-destructive/20'}`}
              >
                {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {Math.abs(market?.price?.priceChange24h || 0).toFixed(2)}%
              </Badge>
            )}
          </div>
          
          <div className="h-[140px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <XAxis dataKey="time" hide />
                <YAxis domain={['auto', 'auto']} hide />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                  formatter={(value: number) => [`$${value}`, 'Price']}
                  labelStyle={{ display: 'none' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="price" 
                  stroke={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} 
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-secondary/30 border-border/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <DollarSign className="w-3 h-3" /> Market Cap
            </div>
            {isLoadingMarket ? (
              <Skeleton className="h-5 w-20 mt-1" />
            ) : (
              <div className="text-base font-bold">${((market?.price?.marketCap || 0) / 1000).toFixed(1)}k</div>
            )}
          </CardContent>
        </Card>
        <Card className="bg-secondary/30 border-border/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Activity className="w-3 h-3" /> 24h Vol
            </div>
            {isLoadingMarket ? (
              <Skeleton className="h-5 w-20 mt-1" />
            ) : (
              <div className="text-base font-bold">${((market?.price?.volume24h || 0) / 1000).toFixed(1)}k</div>
            )}
          </CardContent>
        </Card>
        <Card className="bg-secondary/30 border-border/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Users className="w-3 h-3" /> Holders
            </div>
            {isLoadingMarket ? (
              <Skeleton className="h-5 w-20 mt-1" />
            ) : (
              <div className="text-base font-bold">{market?.holders?.holdersCount || 0}</div>
            )}
          </CardContent>
        </Card>
        <Card className="bg-secondary/30 border-border/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <TrendingUp className="w-3 h-3" /> Initial Liq.
            </div>
            {isLoadingToken ? (
              <Skeleton className="h-5 w-20 mt-1" />
            ) : (
              <div className="text-base font-bold font-mono">{token?.initialLiquidity} SOL</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Multiplier Tracker */}
      <Card className="border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" /> Target Multipliers
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="flex justify-between items-center mt-2">
            {['2x', '5x', '10x'].map((mult, i) => {
              const reached = market?.multipliers ? market.multipliers[`reached${mult}` as keyof typeof market.multipliers] : false;
              return (
                <div key={mult} className="flex flex-col items-center gap-2 flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 font-bold text-sm transition-colors ${
                    reached 
                      ? 'border-primary bg-primary/20 text-primary shadow-[0_0_10px_rgba(var(--primary),0.3)]' 
                      : 'border-border bg-secondary/50 text-muted-foreground'
                  }`}>
                    {mult}
                  </div>
                  {i < 2 && (
                    <div className={`h-[2px] w-full absolute -z-10 translate-y-[-14px] ${reached ? 'bg-primary' : 'bg-border'}`} style={{ left: `${20 + (i*30)}%`, width: '20%' }} />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="border-border flex-1">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" /> Live Transactions
            </span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Real-time</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[200px] w-full">
            {isLoadingMarket ? (
              <div className="p-4 space-y-3">
                {[1,2,3,4].map(i => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : market?.recentTransactions && market.recentTransactions.length > 0 ? (
              <div className="divide-y divide-border">
                {market.recentTransactions.map((tx) => {
                  const isBuy = tx.type.toLowerCase() === 'buy';
                  return (
                    <div key={tx.signature} className="p-3 flex items-center justify-between text-sm hover:bg-secondary/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isBuy ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                          {isBuy ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="font-medium flex items-center gap-2">
                            {isBuy ? 'Buy' : 'Sell'} 
                            <span className="text-xs text-muted-foreground font-mono">{tx.wallet.substring(0, 4)}..{tx.wallet.substring(tx.wallet.length - 4)}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(tx.timestamp * 1000), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                      <div className={`font-mono font-medium ${isBuy ? 'text-success' : 'text-foreground'}`}>
                        {isBuy ? '+' : '-'}{tx.amount}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground text-sm flex flex-col items-center justify-center h-full">
                <Activity className="w-8 h-8 mb-2 opacity-20" />
                No recent transactions
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
