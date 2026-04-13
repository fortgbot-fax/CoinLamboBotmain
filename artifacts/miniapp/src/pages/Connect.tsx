import { useEffect, useState } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Wallet, AlertCircle, ArrowRight, Activity } from "lucide-react";
import { useAppContext } from "@/lib/app-context";
import { useListTokens, getListTokensQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Connect() {
  const { connected, publicKey } = useWallet();
  const { connection } = useConnection();
  const [, setLocation] = useLocation();
  const { setActiveToken, activeToken } = useAppContext();
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (connected && publicKey) {
      connection.getBalance(publicKey).then((lamports) => {
        setBalance(lamports / 1e9);
      });
    } else {
      setBalance(null);
    }
  }, [connected, publicKey, connection]);

  const { data: tokens, isLoading: isLoadingTokens } = useListTokens(
    { walletAddress: publicKey?.toBase58() || "" },
    {
      query: {
        enabled: connected && !!publicKey,
        queryKey: getListTokensQueryKey({ walletAddress: publicKey?.toBase58() || "" }),
      },
    }
  );

  const handleSelectToken = (mintAddress: string) => {
    setActiveToken(mintAddress);
    setLocation("/dashboard");
  };

  return (
    <div className="flex flex-col space-y-6 pt-4">
      <div className="flex flex-col items-center text-center space-y-2 mb-4">
        <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-2">
          <Activity className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">CoinLamboBot</h1>
        <p className="text-muted-foreground text-sm max-w-[280px]">
          High-stakes token creation & management terminal for Solana.
        </p>
      </div>

      <Card className="border-primary/20 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary" />
            Connect Wallet
          </CardTitle>
          <CardDescription>
            Connect your Solana wallet to access the terminal.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-center py-2">
            <WalletMultiButton className="!bg-primary hover:!bg-primary/90 !rounded-md !transition-colors !h-12 !px-8 !font-semibold" />
          </div>

          {!connected && (
            <Alert variant="default" className="bg-secondary/50 border-border">
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
              <AlertTitle className="text-sm font-medium">Requirement</AlertTitle>
              <AlertDescription className="text-xs text-muted-foreground">
                Minimum 0.3 SOL required in wallet to launch tokens.
              </AlertDescription>
            </Alert>
          )}

          {connected && balance !== null && (
            <div className="flex justify-between items-center p-3 rounded-md bg-secondary/50 border border-border">
              <span className="text-sm font-medium text-muted-foreground">Balance</span>
              <span className={`text-sm font-bold ${balance >= 0.3 ? 'text-success' : 'text-destructive'}`}>
                {balance.toFixed(4)} SOL
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {connected && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <h2 className="text-lg font-semibold px-1">Your Tokens</h2>
          
          {isLoadingTokens ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : tokens && tokens.length > 0 ? (
            <div className="space-y-3">
              {tokens.map((token) => (
                <Card 
                  key={token.id} 
                  className={`border hover:border-primary/50 transition-colors cursor-pointer ${activeToken === token.mintAddress ? 'border-primary bg-primary/5' : 'border-border'}`}
                  onClick={() => handleSelectToken(token.mintAddress)}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
                        {token.logoUrl ? (
                          <img src={token.logoUrl} alt={token.symbol} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-bold text-xs">{token.symbol.substring(0, 2)}</span>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm">{token.name} <span className="text-muted-foreground font-normal ml-1">${token.symbol}</span></div>
                        <div className="text-xs text-muted-foreground truncate w-32">{token.mintAddress.substring(0, 8)}...</div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="text-muted-foreground">
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
              <Button 
                variant="outline" 
                className="w-full h-12 mt-2 border-dashed border-border text-muted-foreground hover:text-foreground hover:border-primary/50"
                onClick={() => setLocation("/create")}
              >
                Create New Token
              </Button>
            </div>
          ) : (
            <Card className="border-dashed border-border bg-transparent">
              <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-3">
                <div className="text-muted-foreground text-sm">No tokens found in this wallet.</div>
                <Button 
                  className="w-full" 
                  onClick={() => setLocation("/create")}
                >
                  Create Your First Token
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
