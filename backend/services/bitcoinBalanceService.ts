import dotenv from "dotenv";
import { getBitcoinApiBaseUrl } from "../../config/chains";

dotenv.config();

interface BitcoinAddressStats {
  funded_txo_count: number;
  funded_txo_sum: number;
  spent_txo_count: number;
  spent_txo_sum: number;
  tx_count: number;
}

interface BitcoinAddressResponse {
  address: string;
  chain_stats: BitcoinAddressStats;
  mempool_stats: BitcoinAddressStats;
}

export interface BitcoinBalanceResponse {
  chain: "bitcoin";
  balance: string;
  confirmedBalanceSats: number;
  unconfirmedBalanceSats: number;
  totalBalanceSats: number;
  transactionCount: number;
}

export interface BitcoinTransaction {
  txid: string;
  status?: {
    confirmed: boolean;
    block_height?: number;
    block_time?: number;
  };
}

const trimTrailingSlashes = (value: string): string =>
  value.replace(/\/+$/, "");

export const formatSatsToBtc = (sats: number): string => {
  const sign = sats < 0 ? "-" : "";
  let value = String(Math.abs(Math.trunc(sats)));
  while (value.length <= 8) {
    value = "0" + value;
  }

  const integerPart = value.slice(0, value.length - 8);
  const fractionalPart = value.slice(value.length - 8);
  return `${sign}${integerPart}.${fractionalPart}`;
};

class BitcoinBalanceService {
  private get baseUrl(): string {
    return trimTrailingSlashes(getBitcoinApiBaseUrl());
  }

  private async requestJson<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`);
    if (!response.ok) {
      throw new Error(
        `Bitcoin API request failed: ${response.status} ${response.statusText}`
      );
    }

    return (await response.json()) as T;
  }

  async getWalletBalance(
    walletAddress: string
  ): Promise<BitcoinBalanceResponse> {
    const addressData = await this.requestJson<BitcoinAddressResponse>(
      `/address/${encodeURIComponent(walletAddress)}`
    );

    const confirmedBalanceSats =
      addressData.chain_stats.funded_txo_sum -
      addressData.chain_stats.spent_txo_sum;
    const unconfirmedBalanceSats =
      addressData.mempool_stats.funded_txo_sum -
      addressData.mempool_stats.spent_txo_sum;
    const totalBalanceSats = confirmedBalanceSats + unconfirmedBalanceSats;
    const transactionCount =
      addressData.chain_stats.tx_count + addressData.mempool_stats.tx_count;

    return {
      chain: "bitcoin",
      balance: formatSatsToBtc(confirmedBalanceSats),
      confirmedBalanceSats,
      unconfirmedBalanceSats,
      totalBalanceSats,
      transactionCount,
    };
  }

  async getAddressTransactions(
    walletAddress: string,
    limit = 5
  ): Promise<BitcoinTransaction[]> {
    const transactions = await this.requestJson<BitcoinTransaction[]>(
      `/address/${encodeURIComponent(walletAddress)}/txs`
    );

    return transactions.slice(0, limit);
  }
}

export { BitcoinBalanceService };
export default new BitcoinBalanceService();
