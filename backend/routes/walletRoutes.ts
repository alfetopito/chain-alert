import express from "express";
import {
  addWallet,
  removeWallet,
  listWallets,
} from "../controllers/walletController";

const router = express.Router();

/**
 * @route POST /api/wallets/add
 * @description Add a new wallet to track
 * @access Public
 */
router.post("/add", async (req, res) => {
  try {
    const { userId, walletAddress, address, chainType, network } = req.body;
    const walletAddressToAdd = walletAddress || address;
    if (!userId || !walletAddressToAdd) {
      res.status(400).json({
        message: "userId and walletAddress are required",
      });
      return;
    }

    const wallet = await addWallet(
      userId,
      walletAddressToAdd,
      network || chainType
    );
    res.status(201).json({ message: "Wallet added successfully", wallet });
  } catch (error) {
    console.error("Error adding wallet:", error);
    res.status(500).json({ message: "Failed to add wallet", error });
  }
});

/**
 * @route GET /api/wallets/add/:userId/:walletAddress/:chainType
 * @description Add a new wallet to track via URL
 * @access Public
 */
router.get("/add/:userId/:walletAddress/:chainType", async (req, res) => {
  try {
    const { userId, walletAddress, chainType } = req.params;
    const wallet = await addWallet(userId, walletAddress, chainType);
    res.status(201).json({ message: "Wallet added successfully", wallet });
  } catch (error) {
    console.error("Error adding wallet:", error);
    res.status(500).json({ message: "Failed to add wallet", error });
  }
});

/**
 * @route DELETE /api/wallets/remove
 * @description Remove a wallet from tracking
 * @access Public
 */
router.delete("/remove", async (req, res) => {
  try {
    const { userId, walletAddress, address, chainType, network } = req.body;
    const walletAddressToRemove = walletAddress || address;
    if (!userId || !walletAddressToRemove) {
      res.status(400).json({
        message: "userId and walletAddress are required",
      });
      return;
    }

    const result = await removeWallet(
      userId,
      walletAddressToRemove,
      network || chainType
    );
    res.status(200).json({ message: "Wallet removed successfully", result });
  } catch (error) {
    console.error("Error removing wallet:", error);
    res.status(500).json({ message: "Failed to remove wallet", error });
  }
});

/**
 * @route GET /api/wallets/remove/:userId/:walletAddress
 * @description Remove a wallet from tracking via URL
 * @access Public
 */
router.get("/remove/:userId/:walletAddress", async (req, res) => {
  try {
    const { userId, walletAddress } = req.params;
    const { chainType, network } = req.query;
    const chainOrNetwork =
      typeof network === "string"
        ? network
        : typeof chainType === "string"
        ? chainType
        : undefined;
    const result = await removeWallet(
      userId,
      walletAddress,
      chainOrNetwork
    );
    res.status(200).json({ message: "Wallet removed successfully", result });
  } catch (error) {
    console.error("Error removing wallet:", error);
    res.status(500).json({ message: "Failed to remove wallet", error });
  }
});

/**
 * @route GET /api/wallets/remove/:userId/:walletAddress/:chainType
 * @description Remove a wallet from tracking via URL for a specific chain/network
 * @access Public
 */
router.get("/remove/:userId/:walletAddress/:chainType", async (req, res) => {
  try {
    const { userId, walletAddress, chainType } = req.params;
    const result = await removeWallet(userId, walletAddress, chainType);
    res.status(200).json({ message: "Wallet removed successfully", result });
  } catch (error) {
    console.error("Error removing wallet:", error);
    res.status(500).json({ message: "Failed to remove wallet", error });
  }
});

/**
 * @route GET /api/wallets
 * @description List all wallets for a user
 * @access Public
 */
router.get("/", async (req, res) => {
  try {
    const { userId } = req.query;
    const wallets = await listWallets(userId as string);
    res.status(200).json({ userId, wallets });
  } catch (error) {
    console.error("Error listing wallets:", error);
    res.status(500).json({ message: "Failed to list wallets", error });
  }
});

/**
 * @route GET /api/wallets/list/:userId
 * @description List all wallets for a user via URL
 * @access Public
 */
router.get("/list/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const wallets = await listWallets(userId);
    res.status(200).json({ userId, wallets });
  } catch (error) {
    console.error("Error listing wallets:", error);
    res.status(500).json({ message: "Failed to list wallets", error });
  }
});

export default router;
