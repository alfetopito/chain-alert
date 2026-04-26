import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import dotenv from "dotenv";
import { getSolanaRpcUrl } from "../../config/chains";

dotenv.config();

interface SolanaBalanceResponse {
  balance: number;
}

class SolanaBalanceService {
  private connection?: Connection;

  private getConnection(): Connection {
    if (!this.connection) {
      this.connection = new Connection(getSolanaRpcUrl());
    }

    return this.connection;
  }

  /**
   * Get SOL balance for a wallet address
   * @param walletAddress - The Solana wallet address to check
   * @returns Promise with balance information
   * @throws Error if wallet address is invalid or network error occurs
   */
  async getWalletBalance(
    walletAddress: string
  ): Promise<SolanaBalanceResponse> {
    try {
      const publicKey = new PublicKey(walletAddress);
      const balance = await this.getConnection().getBalance(publicKey);

      return {
        balance: parseFloat((balance / LAMPORTS_PER_SOL).toFixed(3)), // Convert lamports to SOL
      };
    } catch (error) {
      console.error("Error fetching Solana balance:", error);
      throw error;
    }
  }
}

export default new SolanaBalanceService();
