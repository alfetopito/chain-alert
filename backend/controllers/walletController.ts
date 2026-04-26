import {
  getWalletChainType,
  inferNetworkFromAddress,
  normalizeNetwork,
  SupportedNetworkSlug,
} from "../../config/chains";
import { WalletModel } from "../models/wallet-model";

const resolveNetwork = (
  address: string,
  networkInput?: string
): SupportedNetworkSlug => {
  if (networkInput && networkInput.trim() !== "") {
    return normalizeNetwork(networkInput);
  }

  return inferNetworkFromAddress(address);
};

/**
 * Adds a new wallet to the database.
 * @param userId - The ID of the user.
 * @param address - The wallet address.
 * @param chainOrNetwork - The network slug or broad chain type.
 * @returns The newly created wallet document.
 */
export const addWallet = async (
  userId: string,
  address: string,
  chainOrNetwork?: string
) => {
  const network = resolveNetwork(address, chainOrNetwork);
  const chain = getWalletChainType(network);

  const newWallet = new WalletModel({
    userId,
    address,
    chain,
    network,
    tokens: [],
  });

  return await newWallet.save();
};

/**
 * Removes a wallet from the database.
 * @param userId - The ID of the user.
 * @param address - The wallet address.
 * @param chainOrNetwork - Optional network slug or broad chain type.
 * @returns The result of the delete operation.
 */
export const removeWallet = async (
  userId: string,
  address: string,
  chainOrNetwork?: string
) => {
  const query: { userId: string; address: string; network?: SupportedNetworkSlug } = {
    userId,
    address,
  };

  if (chainOrNetwork && chainOrNetwork.trim() !== "") {
    query.network = normalizeNetwork(chainOrNetwork);
  }

  return await WalletModel.deleteOne(query);
};

/**
 * Lists all wallets for a specific user.
 * @param userId - The ID of the user.
 * @returns An array of wallet documents for the user.
 */
export const listWallets = async (userId: string) => {
  return await WalletModel.find({ userId });
};
