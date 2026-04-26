import dotenv from "dotenv";
import {
  EVM_NETWORKS,
  EvmNetworkSlug,
  getEvmRpcUrl,
  normalizeNetwork,
  isEvmNetwork,
} from "../../config/chains";

dotenv.config();

interface JsonRpcSuccess<T> {
  jsonrpc: string;
  id: number;
  result: T;
}

interface JsonRpcFailure {
  jsonrpc: string;
  id: number;
  error: {
    code: number;
    message: string;
  };
}

type JsonRpcResponse<T> = JsonRpcSuccess<T> | JsonRpcFailure;

export interface BalanceResponse {
  chain: EvmNetworkSlug;
  balance: string;
}

const isValidEvmAddress = (address: string): boolean =>
  /^0x[a-fA-F0-9]{40}$/.test(address);

const trimLeadingZeros = (value: string): string => {
  const trimmed = value.replace(/^0+/, "");
  return trimmed === "" ? "0" : trimmed;
};

const addSmallDecimal = (decimal: string, addend: number): string => {
  let carry = addend;
  let result = "";

  for (let index = decimal.length - 1; index >= 0; index -= 1) {
    const sum = parseInt(decimal[index], 10) + carry;
    result = String(sum % 10) + result;
    carry = Math.floor(sum / 10);
  }

  while (carry > 0) {
    result = String(carry % 10) + result;
    carry = Math.floor(carry / 10);
  }

  return trimLeadingZeros(result);
};

const multiplyDecimalBySmall = (decimal: string, multiplier: number): string => {
  let carry = 0;
  let result = "";

  for (let index = decimal.length - 1; index >= 0; index -= 1) {
    const product = parseInt(decimal[index], 10) * multiplier + carry;
    result = String(product % 10) + result;
    carry = Math.floor(product / 10);
  }

  while (carry > 0) {
    result = String(carry % 10) + result;
    carry = Math.floor(carry / 10);
  }

  return trimLeadingZeros(result);
};

const padLeft = (value: string, length: number, character: string): string => {
  let padded = value;
  while (padded.length < length) {
    padded = character + padded;
  }
  return padded;
};

export const hexToDecimalString = (hexValue: string): string => {
  const hex = hexValue.replace(/^0x/i, "").toLowerCase();
  if (hex === "") {
    return "0";
  }

  let decimal = "0";
  for (const char of hex) {
    const digit = parseInt(char, 16);
    if (Number.isNaN(digit)) {
      throw new Error(`Invalid hexadecimal value: ${hexValue}`);
    }
    decimal = addSmallDecimal(multiplyDecimalBySmall(decimal, 16), digit);
  }

  return decimal;
};

const incrementDecimalString = (value: string): string => addSmallDecimal(value, 1);

export const formatUnits = (
  value: string,
  decimals: number,
  precision = 3
): string => {
  const normalizedValue = trimLeadingZeros(value);
  const requiredLength = decimals + 1;
  const padded = padLeft(normalizedValue, requiredLength, "0");
  const integerPart = padded.slice(0, padded.length - decimals);
  const fractionalPart = padded.slice(padded.length - decimals);

  if (precision === 0) {
    const roundedInteger =
      fractionalPart[0] && parseInt(fractionalPart[0], 10) >= 5
        ? incrementDecimalString(integerPart)
        : integerPart;
    return trimLeadingZeros(roundedInteger);
  }

  let keptFraction = fractionalPart.slice(0, precision);
  keptFraction = padLeft(keptFraction, precision, "0");

  const nextDigit = fractionalPart[precision];
  let scaledValue = trimLeadingZeros(integerPart + keptFraction);
  if (nextDigit && parseInt(nextDigit, 10) >= 5) {
    scaledValue = incrementDecimalString(scaledValue);
  }

  const scaledPadded = padLeft(scaledValue, precision + 1, "0");
  const roundedInteger = trimLeadingZeros(
    scaledPadded.slice(0, scaledPadded.length - precision)
  );
  const roundedFraction = scaledPadded.slice(scaledPadded.length - precision);

  return `${roundedInteger}.${roundedFraction}`;
};

class EVMBalanceService {
  private requestId = 1;

  private async requestRpc<T>(
    network: EvmNetworkSlug,
    method: string,
    params: unknown[]
  ): Promise<T> {
    const response = await fetch(getEvmRpcUrl(network), {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: this.requestId,
        method,
        params,
      }),
    });

    this.requestId += 1;

    if (!response.ok) {
      throw new Error(
        `RPC request failed for ${network}: ${response.status} ${response.statusText}`
      );
    }

    const body = (await response.json()) as JsonRpcResponse<T>;
    if ("error" in body) {
      throw new Error(
        `RPC error for ${network} ${method}: ${body.error.message}`
      );
    }

    return body.result;
  }

  async getWalletBalance(
    walletAddress: string,
    chain: EvmNetworkSlug | string
  ): Promise<BalanceResponse> {
    const normalized = normalizeNetwork(chain);
    if (!isEvmNetwork(normalized)) {
      throw new Error(`Unsupported EVM chain: ${chain}`);
    }

    if (!isValidEvmAddress(walletAddress)) {
      throw new Error(`Invalid EVM wallet address: ${walletAddress}`);
    }

    const balanceHex = await this.requestRpc<string>(normalized, "eth_getBalance", [
      walletAddress,
      "latest",
    ]);
    const wei = hexToDecimalString(balanceHex);

    return {
      chain: normalized,
      balance: formatUnits(wei, 18, 3),
    };
  }

  async getTransactionCount(
    walletAddress: string,
    chain: EvmNetworkSlug | string
  ): Promise<number> {
    const normalized = normalizeNetwork(chain);
    if (!isEvmNetwork(normalized)) {
      throw new Error(`Unsupported EVM chain: ${chain}`);
    }

    if (!isValidEvmAddress(walletAddress)) {
      throw new Error(`Invalid EVM wallet address: ${walletAddress}`);
    }

    const nonceHex = await this.requestRpc<string>(
      normalized,
      "eth_getTransactionCount",
      [walletAddress, "latest"]
    );

    return parseInt(nonceHex, 16);
  }

  async getAllChainBalances(
    walletAddress: string
  ): Promise<BalanceResponse[]> {
    const balancePromises = EVM_NETWORKS.map((network) =>
      this.getWalletBalance(walletAddress, network)
    );

    return Promise.all(balancePromises);
  }
}

export { EVMBalanceService };
export default new EVMBalanceService();
