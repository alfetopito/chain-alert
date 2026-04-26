# chain-alert

## 🚀 **Project Overview**

**Chain-Alert** is a backend-only application that allows users to monitor wallet addresses on **EVM-compatible blockchains**, **Bitcoin**, and **Solana**. The system tracks wallet balances, detects wallet activity, and sends notifications via Telegram.

This is ideal for users who need a lightweight and automated way to track on-chain wallet activity.

---

## 📋 **Features**

- **Track Multiple Wallets**: Supports Ethereum, Optimism, Polygon, Arbitrum One, Base, Gnosis Chain, Bitcoin, and Solana wallets.
- **Wallet Activity Alerts**: Detects EVM nonce changes, Bitcoin address activity, and Solana balance changes.
- **Wallet Balance Monitoring**: Periodically fetches wallet balances and checks for changes.
- **Telegram Notifications**: Sends instant alerts to a Telegram bot whenever an event is detected.

---

## 🛠 **Tech Stack**

- **Node.js** - Backend server and logic.
- **Provider-Neutral EVM RPC** - Uses per-chain JSON-RPC URLs for EVM data.
- **mempool.space-compatible API** - Tracks Bitcoin address balances and activity.
- **Solana Web3.js** - Monitor Solana blockchain wallets.
- **Telegram Bot API** - Sends real-time notifications.
- **MongoDB** - Stores wallet addresses and user configurations.
- **Express.js** - Handles API endpoints and webhook listeners.
- **Polling Monitor** - Checks wallet activity at the configured interval.

---

## 📦 **Setup Instructions**

### **1. Clone the Repository**

```bash
git clone https://github.com/Patrick-Ehimen/chain-alert.git
cd Chain-Alert
```

### **2. Configure Environment**

Copy `environment/.env.example` to your runtime environment and set RPC URLs for the chains you want to use:

```bash
ETHEREUM_RPC_URL=https://your-ethereum-rpc
POLYGON_RPC_URL=https://your-polygon-rpc
ARBITRUM_RPC_URL=https://your-arbitrum-rpc
BASE_RPC_URL=https://your-base-rpc
GNOSIS_RPC_URL=https://your-gnosis-rpc
BITCOIN_API_BASE_URL=https://mempool.space/api
SOLANA_MAINNET_RPC_URL=https://api.mainnet-beta.solana.com
```

Each EVM URL can point to any standard JSON-RPC provider.

### **3. Balance API**

```bash
GET /api/balance/:address?chain=ethereum
GET /api/balance/:address?chain=gnosis
GET /api/balance/:address?chain=bitcoin
```

Supported chain values: `ethereum`, `optimism`, `polygon`, `arbitrum`, `base`, `gnosis`, `bitcoin`, `solana`.
