import { addWallet, listWallets, removeWallet } from "../../../backend/controllers/walletController";
import { WalletModel } from "../../../backend/models/wallet-model";

jest.mock("../../../backend/models/wallet-model", () => {
  const WalletModelMock: any = jest.fn();
  WalletModelMock.deleteOne = jest.fn();
  WalletModelMock.find = jest.fn();

  return {
    WalletModel: WalletModelMock,
  };
});

const WalletModelMock = WalletModel as unknown as jest.Mock;

describe("Wallet Controller Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("addWallet", () => {
    it("should normalize an EVM network and save a wallet", async () => {
      const savedWallet = {
        userId: "testUser",
        address: "0x123",
        chain: "EVM",
        network: "gnosis",
        tokens: [],
      };
      const saveMock = jest.fn().mockResolvedValue(savedWallet);
      WalletModelMock.mockImplementationOnce((wallet: any) => ({
        ...wallet,
        save: saveMock,
      }));

      const result = await addWallet("testUser", "0x123", "gnosis");

      expect(result).toEqual(savedWallet);
      expect(WalletModelMock).toHaveBeenCalledWith({
        userId: "testUser",
        address: "0x123",
        chain: "EVM",
        network: "gnosis",
        tokens: [],
      });
      expect(saveMock).toHaveBeenCalledTimes(1);
    });

    it("should normalize Bitcoin wallets", async () => {
      const savedWallet = {
        userId: "testUser",
        address: "bc1qexample",
        chain: "BITCOIN",
        network: "bitcoin",
        tokens: [],
      };
      const saveMock = jest.fn().mockResolvedValue(savedWallet);
      WalletModelMock.mockImplementationOnce((wallet: any) => ({
        ...wallet,
        save: saveMock,
      }));

      const result = await addWallet("testUser", "bc1qexample", "bitcoin");

      expect(result).toEqual(savedWallet);
      expect(WalletModelMock).toHaveBeenCalledWith({
        userId: "testUser",
        address: "bc1qexample",
        chain: "BITCOIN",
        network: "bitcoin",
        tokens: [],
      });
    });

    it("should throw an error if save fails", async () => {
      const error = new Error("Save failed");
      WalletModelMock.mockImplementationOnce((wallet: any) => ({
        ...wallet,
        save: jest.fn().mockRejectedValue(error),
      }));

      await expect(addWallet("user1", "0x123", "ethereum")).rejects.toThrow(
        "Save failed"
      );
    });
  });

  describe("removeWallet", () => {
    it("should remove a wallet by user, address, and network", async () => {
      const mockResult = { deletedCount: 1 };
      (WalletModel.deleteOne as jest.Mock).mockResolvedValue(mockResult);

      const result = await removeWallet("testUser", "0x123", "base");

      expect(result).toEqual(mockResult);
      expect(WalletModel.deleteOne).toHaveBeenCalledWith({
        userId: "testUser",
        address: "0x123",
        network: "base",
      });
    });

    it("should preserve address-only removal compatibility", async () => {
      const mockResult = { deletedCount: 0 };
      (WalletModel.deleteOne as jest.Mock).mockResolvedValue(mockResult);

      const result = await removeWallet("testUser", "0x123");

      expect(result).toEqual(mockResult);
      expect(WalletModel.deleteOne).toHaveBeenCalledWith({
        userId: "testUser",
        address: "0x123",
      });
    });
  });

  describe("listWallets", () => {
    it("should return list of wallets for a user", async () => {
      const mockWallets = [
        { userId: "testUser", address: "0x123", chain: "EVM", network: "ethereum" },
        { userId: "testUser", address: "bc1qexample", chain: "BITCOIN", network: "bitcoin" },
      ];
      (WalletModel.find as jest.Mock).mockResolvedValue(mockWallets);

      const result = await listWallets("testUser");

      expect(result).toEqual(mockWallets);
      expect(WalletModel.find).toHaveBeenCalledWith({ userId: "testUser" });
    });
  });
});
