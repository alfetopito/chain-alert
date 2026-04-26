export type EvmNetworkSlug =
  | "ethereum"
  | "optimism"
  | "polygon"
  | "arbitrum"
  | "base"
  | "gnosis";

export type SupportedNetworkSlug = EvmNetworkSlug | "bitcoin" | "solana";

export type WalletChainType = "EVM" | "SOLANA" | "BITCOIN";

export interface ChainConfig {
  slug: SupportedNetworkSlug;
  displayName: string;
  chainType: WalletChainType;
  nativeCurrency: string;
  chainIdHex?: string;
  rpcEnvVar?: string;
  legacyRpcEnvVars?: string[];
}

export const CHAIN_CONFIGS: Record<SupportedNetworkSlug, ChainConfig> = {
  ethereum: {
    slug: "ethereum",
    displayName: "Ethereum Mainnet",
    chainType: "EVM",
    nativeCurrency: "ETH",
    chainIdHex: "0x1",
    rpcEnvVar: "ETHEREUM_RPC_URL",
    legacyRpcEnvVars: ["ETH_MAINNET_RPC_URL"],
  },
  optimism: {
    slug: "optimism",
    displayName: "Optimism Mainnet",
    chainType: "EVM",
    nativeCurrency: "ETH",
    chainIdHex: "0xa",
    rpcEnvVar: "OPTIMISM_RPC_URL",
    legacyRpcEnvVars: ["OPTIMISM_MAINNET_RPC_URL"],
  },
  polygon: {
    slug: "polygon",
    displayName: "Polygon PoS",
    chainType: "EVM",
    nativeCurrency: "MATIC",
    chainIdHex: "0x89",
    rpcEnvVar: "POLYGON_RPC_URL",
    legacyRpcEnvVars: ["POLYGON_POS_MAINNET_RPC_URL", "POLYGON_P0S_MAINNET_RPC_URL"],
  },
  arbitrum: {
    slug: "arbitrum",
    displayName: "Arbitrum One",
    chainType: "EVM",
    nativeCurrency: "ETH",
    chainIdHex: "0xa4b1",
    rpcEnvVar: "ARBITRUM_RPC_URL",
    legacyRpcEnvVars: ["ARBITRUM_MAINNET_RPC_URL", "ARBITRUN_MAINNET_RPC_URL"],
  },
  base: {
    slug: "base",
    displayName: "Base",
    chainType: "EVM",
    nativeCurrency: "ETH",
    chainIdHex: "0x2105",
    rpcEnvVar: "BASE_RPC_URL",
    legacyRpcEnvVars: ["BASE_MAINNET_RPC_URL"],
  },
  gnosis: {
    slug: "gnosis",
    displayName: "Gnosis Chain",
    chainType: "EVM",
    nativeCurrency: "xDAI",
    chainIdHex: "0x64",
    rpcEnvVar: "GNOSIS_RPC_URL",
  },
  bitcoin: {
    slug: "bitcoin",
    displayName: "Bitcoin",
    chainType: "BITCOIN",
    nativeCurrency: "BTC",
  },
  solana: {
    slug: "solana",
    displayName: "Solana",
    chainType: "SOLANA",
    nativeCurrency: "SOL",
    rpcEnvVar: "SOLANA_MAINNET_RPC_URL",
  },
};

export const EVM_NETWORKS: EvmNetworkSlug[] = [
  "ethereum",
  "optimism",
  "polygon",
  "arbitrum",
  "base",
  "gnosis",
];

const CHAIN_ALIASES: { [alias: string]: SupportedNetworkSlug } = {
  eth: "ethereum",
  ethereum: "ethereum",
  "ethereum-mainnet": "ethereum",
  mainnet: "ethereum",
  evm: "ethereum",
  op: "optimism",
  optimism: "optimism",
  "optimism-mainnet": "optimism",
  matic: "polygon",
  polygon: "polygon",
  "polygon-pos": "polygon",
  "polygon-mainnet": "polygon",
  arb: "arbitrum",
  arbitrum: "arbitrum",
  "arbitrum-one": "arbitrum",
  "arbitrum-mainnet": "arbitrum",
  base: "base",
  "base-mainnet": "base",
  gnosis: "gnosis",
  "gnosis-chain": "gnosis",
  xdai: "gnosis",
  btc: "bitcoin",
  bitcoin: "bitcoin",
  "bitcoin-mainnet": "bitcoin",
  sol: "solana",
  solana: "solana",
  "solana-mainnet": "solana",
  "mainnet-beta": "solana",
};

export const getSupportedNetworks = (): SupportedNetworkSlug[] =>
  Object.keys(CHAIN_CONFIGS) as SupportedNetworkSlug[];

export const normalizeNetwork = (
  network: string | undefined,
  fallback?: SupportedNetworkSlug
): SupportedNetworkSlug => {
  if (!network || network.trim() === "") {
    if (fallback) {
      return fallback;
    }
    throw new Error("Chain/network is required");
  }

  const normalized = network.trim().toLowerCase().replace(/[\s_]+/g, "-");
  const alias = CHAIN_ALIASES[normalized];
  if (alias) {
    return alias;
  }

  throw new Error(
    `Unsupported chain/network: ${network}. Supported values: ${getSupportedNetworks().join(
      ", "
    )}`
  );
};

export const inferNetworkFromAddress = (address: string): SupportedNetworkSlug =>
  address.trim().toLowerCase().startsWith("0x") ? "ethereum" : "solana";

export const isEvmNetwork = (
  network: SupportedNetworkSlug
): network is EvmNetworkSlug => CHAIN_CONFIGS[network].chainType === "EVM";

export const getWalletChainType = (
  network: SupportedNetworkSlug
): WalletChainType => CHAIN_CONFIGS[network].chainType;

export const getEvmRpcUrl = (network: EvmNetworkSlug): string => {
  const config = CHAIN_CONFIGS[network];
  const envVar = config.rpcEnvVar;
  const rpcUrl =
    (envVar ? process.env[envVar] : undefined) ||
    (config.legacyRpcEnvVars || [])
      .map((legacyEnvVar) => process.env[legacyEnvVar])
      .find((value) => Boolean(value));

  if (!rpcUrl) {
    throw new Error(
      `Missing RPC URL for ${config.displayName}. Set ${envVar} in the environment.`
    );
  }

  return rpcUrl;
};

export const getSolanaRpcUrl = (): string => {
  const rpcUrl = process.env.SOLANA_MAINNET_RPC_URL;
  if (!rpcUrl) {
    throw new Error(
      "Missing RPC URL for Solana. Set SOLANA_MAINNET_RPC_URL in the environment."
    );
  }

  return rpcUrl;
};

export const getBitcoinApiBaseUrl = (): string =>
  process.env.BITCOIN_API_BASE_URL || "https://mempool.space/api";
