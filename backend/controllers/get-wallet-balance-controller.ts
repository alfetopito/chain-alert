import {
  inferNetworkFromAddress,
  isEvmNetwork,
  normalizeNetwork,
  SupportedNetworkSlug,
} from "../../config/chains";
import bitcoinService from "../services/bitcoinBalanceService";
import evmService from "../services/evmBalanceService";
import solanaService from "../services/solanaBalanceService";

export interface WalletBalance {
  chainType: "evm" | "solana" | "bitcoin";
  balance: unknown;
  chain: SupportedNetworkSlug;
  confirmedBalanceSats?: number;
  unconfirmedBalanceSats?: number;
  totalBalanceSats?: number;
  transactionCount?: number;
}

export const getWalletBalance = async (
  walletAddress: string,
  chain?: string
): Promise<WalletBalance> => {
  const network = chain
    ? normalizeNetwork(chain)
    : inferNetworkFromAddress(walletAddress);

  if (isEvmNetwork(network)) {
    const balance = await evmService.getWalletBalance(walletAddress, network);
    return {
      chainType: "evm",
      chain: balance.chain,
      balance: balance.balance,
    };
  }

  if (network === "bitcoin") {
    const balance = await bitcoinService.getWalletBalance(walletAddress);
    return {
      chainType: "bitcoin",
      chain: "bitcoin",
      balance: balance.balance,
      confirmedBalanceSats: balance.confirmedBalanceSats,
      unconfirmedBalanceSats: balance.unconfirmedBalanceSats,
      totalBalanceSats: balance.totalBalanceSats,
      transactionCount: balance.transactionCount,
    };
  }

  const balance = await solanaService.getWalletBalance(walletAddress);
  return {
    chainType: "solana",
    chain: "solana",
    balance: balance.balance,
  };
};
