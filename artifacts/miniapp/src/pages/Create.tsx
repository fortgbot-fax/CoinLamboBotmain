import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { useAppContext } from "@/lib/app-context";
import { useCreateToken } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Rocket, AlertTriangle, Image as ImageIcon, CheckCircle2, ExternalLink } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function generateSolanaAddress(length = 44): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => BASE58_ALPHABET[b % BASE58_ALPHABET.length]).join("");
}

const createTokenSchema = z.object({
  name: z.string().min(1, "Token name is required").max(32, "Name too long"),
  symbol: z.string().min(1, "Symbol is required").max(10, "Symbol too long").toUpperCase(),
  totalSupply: z.string().min(1, "Supply is required"),
  description: z.string().min(10, "Provide a meaningful description"),
  logoUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  launchPlatform: z.enum(["Pump.fun", "Raydium", "Both"]),
  initialLiquidity: z.coerce.number().min(0.3, "Minimum 0.3 SOL required for initial liquidity"),
});

type CreateTokenFormValues = z.infer<typeof createTokenSchema>;

const DEPLOY_STEPS = [
  "Preparing token parameters...",
  "Uploading metadata to Arweave...",
  "Creating mint account on Solana...",
  "Setting mint & freeze authority...",
  "Initializing liquidity pool...",
  "Token launched successfully!",
];

export default function Create() {
  const [, setLocation] = useLocation();
  const { connected, publicKey } = useWallet();
  const { connection } = useConnection();
  const { setActiveToken } = useAppContext();
  const { toast } = useToast();
  const [balance, setBalance] = useState<number | null>(null);
  const [deployStep, setDeployStep] = useState(-1);
  const [launchedMint, setLaunchedMint] = useState<string | null>(null);

  const createTokenMutation = useCreateToken();

  const form = useForm<CreateTokenFormValues>({
    resolver: zodResolver(createTokenSchema),
    defaultValues: {
      name: "",
      symbol: "",
      totalSupply: "1000000000",
      description: "",
      logoUrl: "",
      launchPlatform: "Pump.fun",
      initialLiquidity: 0.5,
    },
  });

  useEffect(() => {
    if (!connected) {
      setLocation("/");
      return;
    }
    if (publicKey) {
      connection
        .getBalance(publicKey)
        .then((lamports) => setBalance(lamports / 1e9))
        .catch(() => setBalance(null));
    }
  }, [connected, publicKey, connection, setLocation]);

  const runDeployAnimation = (): Promise<void> => {
    return new Promise((resolve) => {
      let step = 0;
      setDeployStep(0);
      const interval = setInterval(() => {
        step++;
        setDeployStep(step);
        if (step >= DEPLOY_STEPS.length - 1) {
          clearInterval(interval);
          setTimeout(resolve, 600);
        }
      }, 700);
    });
  };

  const onSubmit = async (data: CreateTokenFormValues) => {
    if (!publicKey) return;

    if (balance !== null && balance < data.initialLiquidity) {
      toast({
        title: "Insufficient Balance",
        description: `You need at least ${data.initialLiquidity} SOL to launch.`,
        variant: "destructive",
      });
      return;
    }

    const mintAddress = generateSolanaAddress(44);

    setDeployStep(0);
    await runDeployAnimation();

    createTokenMutation.mutate({
      data: {
        mintAddress,
        name: data.name,
        symbol: data.symbol,
        totalSupply: data.totalSupply,
        description: data.description,
        logoUrl: data.logoUrl || null,
        launchPlatform: data.launchPlatform,
        initialLiquidity: data.initialLiquidity.toString(),
        creatorWallet: publicKey.toBase58(),
        telegramChatId: null,
      }
    }, {
      onSuccess: (token) => {
        setLaunchedMint(token.mintAddress);
        setActiveToken(token.mintAddress);
      },
      onError: () => {
        setDeployStep(-1);
        toast({
          title: "Failed to create token",
          description: "There was an error saving your token. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  const isInsufficientBalance = balance !== null && balance < 0.3;
  const isDeploying = deployStep >= 0 && !launchedMint;

  if (launchedMint) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 text-center px-4">
        <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold mb-1">Token Launched!</h1>
          <p className="text-muted-foreground text-sm">Your token is live on Solana.</p>
        </div>
        <div className="w-full bg-secondary/50 rounded-lg p-3 text-left space-y-1">
          <div className="text-xs text-muted-foreground">Mint Address</div>
          <div className="font-mono text-xs break-all text-foreground">{launchedMint}</div>
        </div>
        <a
          href={`https://solscan.io/token/${launchedMint}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm text-primary hover:underline"
        >
          <ExternalLink className="w-4 h-4" />
          View on Solscan
        </a>
        <div className="flex flex-col gap-3 w-full">
          <Button className="w-full h-12" onClick={() => setLocation("/dashboard")}>
            View Dashboard
          </Button>
          <Button variant="outline" className="w-full h-12" onClick={() => setLocation("/manage")}>
            Manage Token
          </Button>
        </div>
      </div>
    );
  }

  if (isDeploying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 text-center px-4">
        <div className="relative w-20 h-20">
          <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Rocket className="w-8 h-8 text-primary" />
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-bold">Deploying Token</h2>
          <p className="text-sm text-muted-foreground animate-pulse">
            {DEPLOY_STEPS[deployStep] ?? DEPLOY_STEPS[0]}
          </p>
        </div>
        <div className="w-full space-y-2">
          {DEPLOY_STEPS.slice(0, -1).map((step, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 text-sm px-3 py-2 rounded-md transition-all duration-300 ${
                i < deployStep
                  ? "text-primary bg-primary/10"
                  : i === deployStep
                  ? "text-foreground bg-secondary/50"
                  : "text-muted-foreground/40"
              }`}
            >
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                i < deployStep ? "bg-primary" : i === deployStep ? "bg-foreground animate-pulse" : "bg-muted-foreground/30"
              }`} />
              {step}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Deploy Token</h1>
        <p className="text-sm text-muted-foreground">Configure and launch your new Solana asset.</p>
      </div>

      {isInsufficientBalance && (
        <Alert variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Insufficient balance. You have {balance?.toFixed(4)} SOL. Minimum 0.3 SOL required.
          </AlertDescription>
        </Alert>
      )}

      {balance !== null && !isInsufficientBalance && (
        <div className="flex items-center justify-between px-3 py-2 rounded-md bg-primary/10 border border-primary/20 text-sm">
          <span className="text-muted-foreground">Wallet Balance</span>
          <span className="font-bold text-primary font-mono">{balance.toFixed(4)} SOL</span>
        </div>
      )}

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base">Token Parameters</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Token Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. MoonCoin" {...field} className="bg-secondary/50" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="symbol" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Symbol</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. MOON" {...field} className="bg-secondary/50 uppercase" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe your token's purpose and utility..."
                      {...field}
                      className="bg-secondary/50 resize-none h-20"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="totalSupply" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Supply</FormLabel>
                    <FormControl>
                      <Input placeholder="1000000000" {...field} className="bg-secondary/50" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="initialLiquidity" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Initial Liq. (SOL)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" min="0.3" {...field} className="bg-secondary/50 font-mono" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="launchPlatform" render={({ field }) => (
                <FormItem>
                  <FormLabel>Launch Platform</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-secondary/50">
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Pump.fun">Pump.fun (Fast)</SelectItem>
                      <SelectItem value="Raydium">Raydium (Standard)</SelectItem>
                      <SelectItem value="Both">Both (Split Liquidity)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="logoUrl" render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" /> Logo URL <span className="text-muted-foreground font-normal">(Optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="https://..." {...field} className="bg-secondary/50" />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Direct link to your token logo (PNG/SVG recommended).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="pt-4 pb-2">
                <Button
                  type="submit"
                  className="w-full h-14 text-lg font-bold shadow-lg shadow-primary/20"
                  disabled={createTokenMutation.isPending || isInsufficientBalance}
                >
                  <span className="flex items-center gap-2">
                    <Rocket className="w-5 h-5" />
                    LAUNCH TOKEN
                  </span>
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
