import { Connection, PublicKey } from "@solana/web3.js";
import {
  CHAIN_CONFIGS,
  getSolanaRpcUrl,
  isEvmNetwork,
  normalizeNetwork,
  SupportedNetworkSlug,
} from "../../config/chains";
import { WalletModel, IWallet } from "../../backend/models/wallet-model";
import bitcoinService from "../../backend/services/bitcoinBalanceService";
import evmService from "../../backend/services/evmBalanceService";
import { TelegramService } from "./TelegramService";
import { redisClient } from "../../config/database";
import winston from "winston";

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: "logs/blockchain.log" }),
  ],
});

interface BitcoinMonitorState {
  txCount: number;
  totalBalanceSats: number;
}

export class BlockchainMonitor {
  private solanaConnection?: Connection;
  private telegramService: TelegramService;
  private pollingInterval: number;

  constructor(telegramService: TelegramService, pollingInterval = 30000) {
    this.telegramService = telegramService;
    this.pollingInterval = pollingInterval;
  }

  private getSolanaConnection(): Connection {
    if (!this.solanaConnection) {
      this.solanaConnection = new Connection(getSolanaRpcUrl());
    }

    return this.solanaConnection;
  }

  public async startMonitoring() {
    setInterval(async () => {
      try {
        const wallets = await WalletModel.find({ isActive: true });
        for (const wallet of wallets) {
          await this.checkWallet(wallet);
        }
      } catch (error) {
        logger.error("Error in monitoring loop:", error);
      }
    }, this.pollingInterval);
  }

  private async checkWallet(wallet: IWallet) {
    try {
      const network = this.resolveWalletNetwork(wallet);

      if (isEvmNetwork(network)) {
        await this.checkEVMWallet(wallet, network);
      } else if (network === "bitcoin") {
        await this.checkBitcoinWallet(wallet);
      } else {
        await this.checkSolanaWallet(wallet);
      }
    } catch (error) {
      logger.error(`Error checking wallet ${wallet.address}:`, error);
    }
  }

  private resolveWalletNetwork(wallet: IWallet): SupportedNetworkSlug {
    if (wallet.network) {
      return normalizeNetwork(wallet.network);
    }

    return normalizeNetwork(wallet.chain, undefined);
  }

  private async checkEVMWallet(wallet: IWallet, network: SupportedNetworkSlug) {
    if (!isEvmNetwork(network)) {
      throw new Error(`Unsupported EVM network: ${network}`);
    }

    const redisKey = `nonce:${network}:${wallet.address}`;
    const lastNonce = await redisClient.get(redisKey);
    const currentNonce = await evmService.getTransactionCount(
      wallet.address,
      network
    );

    if (lastNonce && currentNonce > parseInt(lastNonce, 10)) {
      const config = CHAIN_CONFIGS[network];
      await this.telegramService.sendNotification(
        wallet.userId,
        `Transaction activity detected for ${wallet.address} on ${config.displayName}.\n` +
          `Previous nonce: ${lastNonce}\n` +
          `Current nonce: ${currentNonce}`
      );
    }

    await redisClient.set(redisKey, currentNonce.toString());
  }

  private async checkBitcoinWallet(wallet: IWallet) {
    const redisKey = `bitcoin:${wallet.address}`;
    const lastStateValue = await redisClient.get(redisKey);
    const balance = await bitcoinService.getWalletBalance(wallet.address);
    const currentState: BitcoinMonitorState = {
      txCount: balance.transactionCount,
      totalBalanceSats: balance.totalBalanceSats,
    };

    if (lastStateValue) {
      const lastState = JSON.parse(lastStateValue) as BitcoinMonitorState;
      if (
        lastState.txCount !== currentState.txCount ||
        lastState.totalBalanceSats !== currentState.totalBalanceSats
      ) {
        const transactions = await bitcoinService.getAddressTransactions(
          wallet.address,
          1
        );
        const latestTransaction = transactions[0];
        const latestLine = latestTransaction
          ? `Latest tx: ${latestTransaction.txid}\n`
          : "";

        await this.telegramService.sendNotification(
          wallet.userId,
          `Bitcoin activity detected for ${wallet.address}.\n` +
            latestLine +
            `Confirmed balance: ${balance.balance} BTC\n` +
            `Total balance sats: ${balance.totalBalanceSats}`
        );
      }
    }

    await redisClient.set(redisKey, JSON.stringify(currentState));
  }

  private async checkSolanaWallet(wallet: IWallet) {
    const pubkey = new PublicKey(wallet.address);
    const balance = await this.getSolanaConnection().getBalance(pubkey);
    const lastBalance = await redisClient.get(`balance:solana:${wallet.address}`);

    if (lastBalance && balance !== parseInt(lastBalance, 10)) {
      await this.telegramService.sendNotification(
        wallet.userId,
        `Balance change detected for ${wallet.address}:\n` +
          `New balance: ${balance / 1e9} SOL`
      );
    }

    await redisClient.set(`balance:solana:${wallet.address}`, balance.toString());
  }
}
