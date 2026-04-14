import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { useAppContext } from "@/lib/app-context";
import { useCreateToken } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Rocket, AlertTriangle, Image as ImageIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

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

export default function Create() {
  const [, setLocation] = useLocation();
  const { connected, publicKey } = useWallet();
  const { connection } = useConnection();
  const { setActiveToken } = useAppContext();
  const { toast } = useToast();
  const [balance, setBalance] = useState<number | null>(null);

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

    try {
      // Mock mint address generation
      const mockMintAddress = `${data.symbol}${Math.random().toString(36).substring(2, 10).toUpperCase()}Mint`;

      createTokenMutation.mutate({
        data: {
          mintAddress: mockMintAddress,
          name: data.name,
          symbol: data.symbol,
          totalSupply: data.totalSupply,
          description: data.description,
          logoUrl: data.logoUrl || null,
          launchPlatform: data.launchPlatform,
          initialLiquidity: data.initialLiquidity.toString(),
          creatorWallet: publicKey.toBase58(),
          telegramChatId: null
        }
      }, {
        onSuccess: (token) => {
          toast({
            title: "Token Launched!",
            description: `${token.name} has been successfully created.`,
          });
          setActiveToken(token.mintAddress);
          setLocation("/dashboard");
        },
        onError: (error) => {
          toast({
            title: "Failed to create token",
            description: "There was an error launching your token. Please try again.",
            variant: "destructive",
          });
        }
      });
    } catch (error) {
      console.error(error);
    }
  };

  const isInsufficientBalance = balance !== null && balance < 0.3;

  return (
    <div className="space-y-6 pb-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Deploy Token</h1>
        <p className="text-sm text-muted-foreground">Configure and launch your new asset.</p>
      </div>

      {isInsufficientBalance && (
        <Alert variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Insufficient balance. You have {balance?.toFixed(4)} SOL. Minimum 0.3 SOL required.
          </AlertDescription>
        </Alert>
      )}

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base">Token Parameters</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Token Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. MoonCoin" {...field} className="bg-secondary/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="symbol"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Symbol</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. MOON" {...field} className="bg-secondary/50 uppercase" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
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
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="totalSupply"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Supply</FormLabel>
                      <FormControl>
                        <Input placeholder="1000000000" {...field} className="bg-secondary/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="initialLiquidity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Initial Liq. (SOL)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" min="0.3" {...field} className="bg-secondary/50 font-mono" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="launchPlatform"
                render={({ field }) => (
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
                )}
              />

              <FormField
                control={form.control}
                name="logoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" /> Logo URL (Optional)
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} className="bg-secondary/50" />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Direct link to your token's logo image.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 pb-2">
                <Button 
                  type="submit" 
                  className="w-full h-14 text-lg font-bold shadow-lg shadow-primary/20"
                  disabled={createTokenMutation.isPending || isInsufficientBalance}
                >
                  {createTokenMutation.isPending ? (
                    <span className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div>
                      DEPLOYING...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Rocket className="w-5 h-5" />
                      LAUNCH TOKEN
                    </span>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
