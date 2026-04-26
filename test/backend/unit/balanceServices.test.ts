import {
  EVMBalanceService,
  formatUnits,
  hexToDecimalString,
} from "../../../backend/services/evmBalanceService";
import {
  BitcoinBalanceService,
  formatSatsToBtc,
} from "../../../backend/services/bitcoinBalanceService";
import { normalizeNetwork } from "../../../config/chains";

describe("Balance services", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    (global as any).fetch = jest.fn();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("should normalize supported chain aliases", () => {
    expect(normalizeNetwork("arbitrum-one")).toBe("arbitrum");
    expect(normalizeNetwork("xdai")).toBe("gnosis");
    expect(normalizeNetwork("btc")).toBe("bitcoin");
  });

  it("should convert hex wei balances to fixed native-token balances", async () => {
    process.env.GNOSIS_RPC_URL = "https://gnosis.example/rpc";
    (global as any).fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        jsonrpc: "2.0",
        id: 1,
        result: "0xde0b6b3a7640000",
      }),
    });

    const service = new EVMBalanceService();
    const balance = await service.getWalletBalance(
      "0x1234567890123456789012345678901234567890",
      "gnosis"
    );

    expect(balance).toEqual({ chain: "gnosis", balance: "1.000" });
    expect((global as any).fetch).toHaveBeenCalledWith(
      "https://gnosis.example/rpc",
      expect.objectContaining({
        method: "POST",
      })
    );
  });

  it("should expose decimal conversion helpers", () => {
    expect(hexToDecimalString("0xde0b6b3a7640000")).toBe(
      "1000000000000000000"
    );
    expect(formatUnits("1500000000000000000", 18, 3)).toBe("1.500");
  });

  it("should reject missing EVM RPC configuration", async () => {
    delete process.env.BASE_RPC_URL;

    const service = new EVMBalanceService();
    await expect(
      service.getWalletBalance(
        "0x1234567890123456789012345678901234567890",
        "base"
      )
    ).rejects.toThrow("Missing RPC URL for Base");
  });

  it("should compute Bitcoin balance from mempool address stats", async () => {
    process.env.BITCOIN_API_BASE_URL = "https://bitcoin.example/api";
    (global as any).fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        address: "bc1qexample",
        chain_stats: {
          funded_txo_count: 2,
          funded_txo_sum: 100000000,
          spent_txo_count: 1,
          spent_txo_sum: 25000000,
          tx_count: 3,
        },
        mempool_stats: {
          funded_txo_count: 1,
          funded_txo_sum: 1000,
          spent_txo_count: 1,
          spent_txo_sum: 500,
          tx_count: 1,
        },
      }),
    });

    const service = new BitcoinBalanceService();
    const balance = await service.getWalletBalance("bc1qexample");

    expect(balance).toEqual({
      chain: "bitcoin",
      balance: "0.75000000",
      confirmedBalanceSats: 75000000,
      unconfirmedBalanceSats: 500,
      totalBalanceSats: 75000500,
      transactionCount: 4,
    });
    expect(formatSatsToBtc(123456789)).toBe("1.23456789");
    expect((global as any).fetch).toHaveBeenCalledWith(
      "https://bitcoin.example/api/address/bc1qexample"
    );
  });
});
