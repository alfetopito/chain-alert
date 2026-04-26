import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import express from "express";
import { WalletModel } from "../../../backend/models/wallet-model";
import walletRoutes from "../../../backend/routes/walletRoutes";

describe("Wallet Routes Integration Tests", () => {
  let mongoServer: MongoMemoryServer;
  let app: express.Application;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    app = express();
    app.use(express.json());
    app.use("/api/wallets", walletRoutes);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await WalletModel.deleteMany({});
  });

  describe("POST /api/wallets/add", () => {
    it("should add and normalize a Gnosis wallet", async () => {
      const walletData = {
        userId: "testUser",
        walletAddress: "0x1234567890123456789012345678901234567890",
        chainType: "gnosis",
      };

      const response = await request(app)
        .post("/api/wallets/add")
        .send(walletData)
        .expect(201);

      expect(response.body.message).toBe("Wallet added successfully");
      expect(response.body.wallet).toMatchObject({
        userId: walletData.userId,
        address: walletData.walletAddress,
        chain: "EVM",
        network: "gnosis",
      });

      const savedWallet = await WalletModel.findOne({
        userId: walletData.userId,
      });
      expect(savedWallet).toMatchObject({
        userId: walletData.userId,
        address: walletData.walletAddress,
        chain: "EVM",
        network: "gnosis",
      });
    });

    it("should add and normalize a Bitcoin wallet", async () => {
      const walletData = {
        userId: "testUser",
        walletAddress: "bc1qexample",
        chainType: "bitcoin",
      };

      const response = await request(app)
        .post("/api/wallets/add")
        .send(walletData)
        .expect(201);

      expect(response.body.wallet).toMatchObject({
        userId: walletData.userId,
        address: walletData.walletAddress,
        chain: "BITCOIN",
        network: "bitcoin",
      });
    });

    it("should return 400 if wallet data is invalid", async () => {
      const response = await request(app)
        .post("/api/wallets/add")
        .send({ userId: "testUser" })
        .expect(400);

      expect(response.body.message).toBe("userId and walletAddress are required");
    });
  });

  describe("DELETE /api/wallets/remove", () => {
    it("should remove an existing wallet for a specific network", async () => {
      await new WalletModel({
        userId: "testUser",
        address: "0x1234567890123456789012345678901234567890",
        chain: "EVM",
        network: "ethereum",
      }).save();

      await new WalletModel({
        userId: "testUser",
        address: "0x1234567890123456789012345678901234567890",
        chain: "EVM",
        network: "base",
      }).save();

      const response = await request(app)
        .delete("/api/wallets/remove")
        .send({
          userId: "testUser",
          walletAddress: "0x1234567890123456789012345678901234567890",
          chainType: "base",
        })
        .expect(200);

      expect(response.body.message).toBe("Wallet removed successfully");

      const remainingWallets = await WalletModel.find({ userId: "testUser" });
      expect(remainingWallets).toHaveLength(1);
      expect(remainingWallets[0]).toMatchObject({ network: "ethereum" });
    });
  });

  describe("GET /api/wallets", () => {
    it("should list all wallets for a user", async () => {
      const testWallets = [
        {
          userId: "testUser",
          address: "0x1234567890123456789012345678901234567890",
          chain: "EVM",
          network: "ethereum",
        },
        {
          userId: "testUser",
          address: "bc1qexample",
          chain: "BITCOIN",
          network: "bitcoin",
        },
      ];

      await WalletModel.insertMany(testWallets);

      const response = await request(app)
        .get("/api/wallets")
        .query({ userId: "testUser" })
        .expect(200);

      expect(response.body.wallets).toHaveLength(2);
      expect(response.body.wallets).toEqual(
        expect.arrayContaining([
          expect.objectContaining(testWallets[0]),
          expect.objectContaining(testWallets[1]),
        ])
      );
    });

    it("should return empty array for user with no wallets", async () => {
      const response = await request(app)
        .get("/api/wallets")
        .query({ userId: "nonexistentUser" })
        .expect(200);

      expect(response.body.wallets).toHaveLength(0);
    });
  });
});
