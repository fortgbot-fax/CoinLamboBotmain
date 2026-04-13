import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useWallet } from "@solana/wallet-adapter-react";
import { useAppContext } from "@/lib/app-context";
import { useToast } from "@/hooks/use-toast";
import { 
  useGetToken, 
  getGetTokenQueryKey,
  useRecordTokenAction,
  useUpdateToken
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Lock, ShieldAlert, Edit, Flame, Droplets, 
  ArrowRightLeft, Settings2, CheckCircle2
} from "lucide-react";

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
    }
  });

  const recordAction = useRecordTokenAction();
  const updateToken = useUpdateToken();

  const handleAction = async (type: string, details: string) => {
    if (!activeToken) return;

    try {
      // Record action history
      await recordAction.mutateAsync({
        mintAddress: activeToken,
        data: {
          actionType: type,
          details,
          txSignature: `mock_tx_${Math.random().toString(36).substring(7)}`
        }
      });

      // Update token metadata state for revoke actions
      if (type === "REVOKE_MINT") {
        await updateToken.mutateAsync({
          mintAddress: activeToken,
          data: { mintRevoked: true }
        });
        queryClient.invalidateQueries({ queryKey: getGetTokenQueryKey(activeToken) });
      } else if (type === "REVOKE_FREEZE") {
        await updateToken.mutateAsync({
          mintAddress: activeToken,
          data: { freezeRevoked: true }
        });
        queryClient.invalidateQueries({ queryKey: getGetTokenQueryKey(activeToken) });
      }

      toast({
        title: "Action Successful",
        description: `Successfully executed: ${type.replace(/_/g, ' ')}`,
      });
      setActiveDialog(null);
      setActionAmount("");
    } catch (error) {
      toast({
        title: "Action Failed",
        description: "There was an error executing this action.",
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
      borderColor: "border-amber-500/20",
      isDangerous: true,
      disabled: token?.mintRevoked,
      disabledReason: "Already Revoked",
      actionType: "REVOKE_MINT",
      confirmText: "Yes, Revoke Mint"
    },
    {
      id: "revoke_freeze",
      title: "Revoke Freeze Authority",
      description: "Permanently disable the ability to freeze token accounts.",
      icon: ShieldAlert,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      borderColor: "border-amber-500/20",
      isDangerous: true,
      disabled: token?.freezeRevoked,
      disabledReason: "Already Revoked",
      actionType: "REVOKE_FREEZE",
      confirmText: "Yes, Revoke Freeze"
    },
    {
      id: "burn",
      title: "Burn Tokens",
      description: "Permanently remove tokens from circulation.",
      icon: Flame,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      borderColor: "border-destructive/20",
      isDangerous: true,
      actionType: "BURN_TOKENS",
      needsAmount: true,
      confirmText: "Burn Tokens"
    },
    {
      id: "update_meta",
      title: "Update Metadata",
      description: "Modify token name, symbol, or description.",
      icon: Edit,
      color: "text-primary",
      bgColor: "bg-primary/10",
      borderColor: "border-primary/20",
      actionType: "UPDATE_METADATA",
      confirmText: "Update"
    },
    {
      id: "add_liq",
      title: "Add Liquidity",
      description: "Deposit more SOL/Token to the pool.",
      icon: Droplets,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/20",
      actionType: "ADD_LIQUIDITY",
      needsAmount: true,
      amountLabel: "SOL Amount",
      confirmText: "Add Liquidity"
    },
    {
      id: "remove_liq",
      title: "Remove Liquidity",
      description: "Withdraw SOL/Token from the pool.",
      icon: Droplets,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
      borderColor: "border-orange-500/20",
      actionType: "REMOVE_LIQUIDITY",
      needsAmount: true,
      amountLabel: "LP Token Amount",
      confirmText: "Remove Liquidity"
    },
    {
      id: "buy",
      title: "Buy Token",
      description: "Execute a buy order for this token.",
      icon: ArrowRightLeft,
      color: "text-success",
      bgColor: "bg-success/10",
      borderColor: "border-success/20",
      actionType: "BUY_TOKEN",
      needsAmount: true,
      amountLabel: "SOL Amount to Spend",
      confirmText: "Execute Buy"
    },
    {
      id: "sell",
      title: "Sell Token",
      description: "Execute a sell order for this token.",
      icon: ArrowRightLeft,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      borderColor: "border-destructive/20",
      actionType: "SELL_TOKEN",
      needsAmount: true,
      amountLabel: "Token Amount to Sell",
      confirmText: "Execute Sell"
    },
  ];

  return (
    <div className="space-y-6 pb-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Token</h1>
          <p className="text-sm text-muted-foreground font-mono">
            {token?.symbol} • {activeToken.substring(0, 6)}...{activeToken.substring(activeToken.length - 4)}
          </p>
        </div>
        <Settings2 className="w-8 h-8 text-muted-foreground opacity-50" />
      </div>

      <div className="grid grid-cols-1 gap-3">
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
              <Card className={`border cursor-pointer transition-colors ${
                action.disabled 
                  ? "opacity-60 bg-secondary/20 border-border" 
                  : `hover:${action.borderColor} bg-card/40`
              }`}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${action.disabled ? 'bg-secondary text-muted-foreground' : `${action.bgColor} ${action.color}`}`}>
                      {action.disabled ? <CheckCircle2 className="w-5 h-5" /> : <action.icon className="w-5 h-5" />}
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-sm">{action.disabled ? action.disabledReason : action.title}</h3>
                      <p className="text-xs text-muted-foreground">{action.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </DialogTrigger>
            
            <DialogContent className="sm:max-w-md border-border bg-card">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <action.icon className={`w-5 h-5 ${action.color}`} />
                  {action.title}
                </DialogTitle>
                <DialogDescription>
                  {action.description}
                  {action.isDangerous && (
                    <span className="block mt-2 font-bold text-destructive">
                      WARNING: This action is irreversible.
                    </span>
                  )}
                </DialogDescription>
              </DialogHeader>
              
              {action.needsAmount && (
                <div className="py-4 space-y-2">
                  <Label>{action.amountLabel || "Amount"}</Label>
                  <Input 
                    type="number" 
                    placeholder="0.00" 
                    value={actionAmount}
                    onChange={(e) => setActionAmount(e.target.value)}
                    className="bg-secondary/50 font-mono text-lg"
                  />
                </div>
              )}
              
              <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0 pt-2">
                <Button 
                  variant="outline" 
                  onClick={() => setActiveDialog(null)}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button 
                  variant={action.isDangerous ? "destructive" : "default"}
                  onClick={() => handleAction(action.actionType, action.needsAmount ? `Amount: ${actionAmount}` : "Executed")}
                  className={`w-full sm:w-auto ${!action.isDangerous ? 'bg-primary hover:bg-primary/90' : ''}`}
                  disabled={recordAction.isPending || (action.needsAmount && !actionAmount)}
                >
                  {recordAction.isPending ? "Processing..." : action.confirmText}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </div>
  );
}
