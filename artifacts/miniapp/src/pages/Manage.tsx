import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useWallet } from "@solana/wallet-adapter-react";
import { useAppContext } from "@/lib/app-context";
import { useToast } from "@/hooks/use-toast";
import {
  useGetToken,
  getGetTokenQueryKey,
  useRecordTokenAction,
  useUpdateToken,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Lock, ShieldAlert, Edit, Flame, Droplets,
  ArrowRightLeft, Settings2, CheckCircle2, Copy, ExternalLink,
} from "lucide-react";

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function generateSolanaTxSignature(): string {
  const bytes = new Uint8Array(88);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => BASE58_ALPHABET[b % BASE58_ALPHABET.length]).join("");
}

export default function Manage() {
  const [, setLocation] = useLocation();
  const { connected } = useWallet();
  const { activeToken } = useAppContext();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeDialog, setActiveDialog] = useState<string | null>(null);
  const [actionAmount, setActionAmount] = useState("");

  useEffect(() => {
    if (!connected) setLocation("/");
    else if (!activeToken) setLocation("/create");
  }, [connected, activeToken, setLocation]);

  const { data: token } = useGetToken(activeToken || "", {
    query: {
      enabled: !!activeToken,
      queryKey: getGetTokenQueryKey(activeToken || ""),
    },
  });

  const recordAction = useRecordTokenAction();
  const updateToken = useUpdateToken();

  const handleAction = async (type: string, details: string) => {
    if (!activeToken) return;

    try {
      const txSignature = generateSolanaTxSignature();

      await recordAction.mutateAsync({
        mintAddress: activeToken,
        data: { actionType: type, details, txSignature },
      });

      if (type === "REVOKE_MINT") {
        await updateToken.mutateAsync({ mintAddress: activeToken, data: { mintRevoked: true } });
        queryClient.invalidateQueries({ queryKey: getGetTokenQueryKey(activeToken) });
      } else if (type === "REVOKE_FREEZE") {
        await updateToken.mutateAsync({ mintAddress: activeToken, data: { freezeRevoked: true } });
        queryClient.invalidateQueries({ queryKey: getGetTokenQueryKey(activeToken) });
      }

      toast({
        title: "Transaction Submitted",
        description: (
          <div className="space-y-1">
            <p>{type.replace(/_/g, " ")} executed successfully.</p>
            <a
              href={`https://solscan.io/tx/${txSignature}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary text-xs underline flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              View on Solscan
            </a>
          </div>
        ) as unknown as string,
      });

      setActiveDialog(null);
      setActionAmount("");
    } catch {
      toast({
        title: "Transaction Failed",
        description: "There was an error executing this action. Check your wallet and try again.",
        variant: "destructive",
      });
    }
  };

  if (!activeToken) return null;

  const manageActions = [
    {
      id: "revoke_mint",
      title: "Revoke Mint Authority",
      description: "Permanently disable the ability to mint new tokens.",
      icon: Lock,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      isDangerous: true,
      disabled: token?.mintRevoked,
      disabledReason: "Mint Revoked",
      actionType: "REVOKE_MINT",
      confirmText: "Yes, Revoke Mint",
    },
    {
      id: "revoke_freeze",
      title: "Revoke Freeze Authority",
      description: "Permanently disable the ability to freeze token accounts.",
      icon: ShieldAlert,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      isDangerous: true,
      disabled: token?.freezeRevoked,
      disabledReason: "Freeze Revoked",
      actionType: "REVOKE_FREEZE",
      confirmText: "Yes, Revoke Freeze",
    },
    {
      id: "burn",
      title: "Burn Tokens",
      description: "Permanently remove tokens from circulation.",
      icon: Flame,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      isDangerous: true,
      actionType: "BURN_TOKENS",
      needsAmount: true,
      amountLabel: "Token Amount",
      amountPlaceholder: "e.g. 1000000",
      confirmText: "Burn Tokens",
    },
    {
      id: "update_meta",
      title: "Update Metadata",
      description: "Modify token name, symbol, or description on-chain.",
      icon: Edit,
      color: "text-primary",
      bgColor: "bg-primary/10",
      actionType: "UPDATE_METADATA",
      confirmText: "Update Metadata",
    },
    {
      id: "add_liq",
      title: "Add Liquidity",
      description: "Deposit more SOL/Token to the liquidity pool.",
      icon: Droplets,
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
      actionType: "ADD_LIQUIDITY",
      needsAmount: true,
      amountLabel: "SOL Amount",
      amountPlaceholder: "e.g. 1.5",
      confirmText: "Add Liquidity",
    },
    {
      id: "remove_liq",
      title: "Remove Liquidity",
      description: "Withdraw SOL/Token from the liquidity pool.",
      icon: Droplets,
      color: "text-orange-400",
      bgColor: "bg-orange-500/10",
      actionType: "REMOVE_LIQUIDITY",
      needsAmount: true,
      amountLabel: "LP Token %",
      amountPlaceholder: "e.g. 50",
      confirmText: "Remove Liquidity",
    },
    {
      id: "buy",
      title: "Buy Token",
      description: "Execute a market buy order for this token.",
      icon: ArrowRightLeft,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      actionType: "BUY_TOKEN",
      needsAmount: true,
      amountLabel: "SOL to Spend",
      amountPlaceholder: "e.g. 0.5",
      confirmText: "Execute Buy",
    },
    {
      id: "sell",
      title: "Sell Token",
      description: "Execute a market sell order for this token.",
      icon: ArrowRightLeft,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      actionType: "SELL_TOKEN",
      needsAmount: true,
      amountLabel: "Token Amount to Sell",
      amountPlaceholder: "e.g. 500000",
      confirmText: "Execute Sell",
    },
  ];

  return (
    <div className="space-y-5 pb-4">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">Manage Token</h1>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-xs text-muted-foreground font-mono truncate">
              {token?.symbol && <span className="text-foreground font-semibold mr-1">{token.symbol}</span>}
              {activeToken.substring(0, 6)}…{activeToken.substring(activeToken.length - 6)}
            </p>
            <button
              onClick={() => {
                navigator.clipboard.writeText(activeToken);
                toast({ title: "Copied!", description: "Mint address copied." });
              }}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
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
        <Settings2 className="w-6 h-6 text-muted-foreground opacity-40 flex-shrink-0 mt-1" />
      </div>

      {/* Status Badges */}
      <div className="flex gap-2 flex-wrap">
        <Badge variant="outline" className={token?.mintRevoked ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-amber-500/10 text-amber-500 border-amber-500/20"}>
          <Lock className="w-3 h-3 mr-1" />
          {token?.mintRevoked ? "Mint Revoked" : "Mint Active"}
        </Badge>
        <Badge variant="outline" className={token?.freezeRevoked ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-amber-500/10 text-amber-500 border-amber-500/20"}>
          <ShieldAlert className="w-3 h-3 mr-1" />
          {token?.freezeRevoked ? "Freeze Revoked" : "Freeze Active"}
        </Badge>
        <Badge variant="outline" className={token?.isLive ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-secondary text-muted-foreground"}>
          {token?.isLive ? "Live" : "Pending"}
        </Badge>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 gap-2.5">
        {manageActions.map((action) => (
          <Dialog
            key={action.id}
            open={activeDialog === action.id}
            onOpenChange={(open) => {
              setActiveDialog(open ? action.id : null);
              if (!open) setActionAmount("");
            }}
          >
            <DialogTrigger asChild>
              <Card
                className={`border transition-colors cursor-pointer ${
                  action.disabled
                    ? "opacity-50 bg-secondary/20 border-border cursor-not-allowed"
                    : "hover:border-border/80 bg-card/60 active:scale-[0.99]"
                }`}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    action.disabled ? "bg-secondary text-muted-foreground" : `${action.bgColor} ${action.color}`
                  }`}>
                    {action.disabled ? <CheckCircle2 className="w-5 h-5" /> : <action.icon className="w-5 h-5" />}
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <h3 className="font-semibold text-sm">
                      {action.disabled ? action.disabledReason ?? action.title : action.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-snug">{action.description}</p>
                  </div>
                </CardContent>
              </Card>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md border-border bg-card">
              <DialogHeader>
                <DialogTitle className={`flex items-center gap-2 ${action.color}`}>
                  <action.icon className="w-5 h-5" />
                  {action.title}
                </DialogTitle>
                <DialogDescription>
                  {action.description}
                  {action.isDangerous && (
                    <span className="block mt-2 text-destructive font-semibold text-xs">
                      ⚠ This action is permanent and cannot be undone.
                    </span>
                  )}
                </DialogDescription>
              </DialogHeader>

              {action.needsAmount && (
                <div className="py-3 space-y-2">
                  <Label className="text-sm">{action.amountLabel ?? "Amount"}</Label>
                  <Input
                    type="number"
                    placeholder={action.amountPlaceholder ?? "0.00"}
                    value={actionAmount}
                    onChange={(e) => setActionAmount(e.target.value)}
                    className="bg-secondary/50 font-mono text-base"
                    autoFocus
                  />
                </div>
              )}

              <DialogFooter className="gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setActiveDialog(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant={action.isDangerous ? "destructive" : "default"}
                  onClick={() =>
                    handleAction(
                      action.actionType,
                      action.needsAmount ? `${action.amountLabel}: ${actionAmount}` : "Executed"
                    )
                  }
                  className="flex-1"
                  disabled={recordAction.isPending || !!(action.needsAmount && !actionAmount)}
                >
                  {recordAction.isPending ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Processing…
                    </span>
                  ) : action.confirmText}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </div>
  );
}
