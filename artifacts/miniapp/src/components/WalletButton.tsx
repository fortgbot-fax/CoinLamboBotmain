import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { Button } from "@/components/ui/button";
import { Wallet, ChevronDown } from "lucide-react";

export function WalletButton({ className }: { className?: string }) {
  const { connected, publicKey, disconnect, connecting } = useWallet();
  const { setVisible } = useWalletModal();

  if (connecting) {
    return (
      <Button disabled className={className}>
        Connecting...
      </Button>
    );
  }

  if (connected && publicKey) {
    const addr = publicKey.toBase58();
    const short = `${addr.slice(0, 4)}...${addr.slice(-4)}`;
    return (
      <Button
        variant="outline"
        className={`gap-2 font-mono ${className}`}
        onClick={() => disconnect()}
      >
        <Wallet className="w-4 h-4" />
        {short}
        <ChevronDown className="w-3 h-3 opacity-60" />
      </Button>
    );
  }

  return (
    <Button
      className={`gap-2 ${className}`}
      onClick={() => setVisible(true)}
    >
      <Wallet className="w-4 h-4" />
      Select Wallet
    </Button>
  );
}
