import express from "express";
import request from "supertest";
import walletBalanceRoutes from "../../../backend/routes/wallet-balance-routes";
import { getWalletBalance } from "../../../backend/controllers/get-wallet-balance-controller";

jest.mock("../../../backend/controllers/get-wallet-balance-controller", () => ({
  getWalletBalance: jest.fn(),
}));

describe("Wallet Balance Routes", () => {
  const app = express();

  beforeAll(() => {
    app.use("/api", walletBalanceRoutes);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should request a Gnosis wallet balance", async () => {
    (getWalletBalance as jest.Mock).mockResolvedValue({
      chainType: "evm",
      chain: "gnosis",
      balance: "1.000",
    });

    const response = await request(app)
      .get("/api/balance/0x1234567890123456789012345678901234567890")
      .query({ chain: "gnosis" })
      .expect(200);

    expect(response.body).toEqual({
      chainType: "evm",
      chain: "gnosis",
      balance: "1.000",
    });
    expect(getWalletBalance).toHaveBeenCalledWith(
      "0x1234567890123456789012345678901234567890",
      "gnosis"
    );
  });

  it("should request a Bitcoin wallet balance", async () => {
    (getWalletBalance as jest.Mock).mockResolvedValue({
      chainType: "bitcoin",
      chain: "bitcoin",
      balance: "0.10000000",
      confirmedBalanceSats: 10000000,
      unconfirmedBalanceSats: 0,
      totalBalanceSats: 10000000,
      transactionCount: 1,
    });

    const response = await request(app)
      .get("/api/balance/bc1qexample")
      .query({ chain: "bitcoin" })
      .expect(200);

    expect(response.body).toEqual({
      chainType: "bitcoin",
      chain: "bitcoin",
      balance: "0.10000000",
      confirmedBalanceSats: 10000000,
      unconfirmedBalanceSats: 0,
      totalBalanceSats: 10000000,
      transactionCount: 1,
    });
    expect(getWalletBalance).toHaveBeenCalledWith("bc1qexample", "bitcoin");
  });
});
