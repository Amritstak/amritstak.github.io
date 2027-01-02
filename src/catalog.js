export const countries = [
  { id: "IN", name: "India", currency: "INR", flag: "IN" },
  { id: "US", name: "USA", currency: "USD", flag: "US" },
  { id: "GB", name: "UK", currency: "GBP", flag: "GB" },
  { id: "JP", name: "Japan", currency: "JPY", flag: "JP" },
];

export const categories = [
  "Shares",
  "Crypto",
  "Digital Wallets & Fintech",
  "Mining Companies",
  "Metals & Minerals",
  "Precious Metals",
  "Forex",
  "Indices",
];

const globalMarkets = ["IN", "US", "GB", "JP"];

export const instruments = [
  { id: "reliance", name: "Reliance Industries", symbol: "RELIANCE", category: "Shares", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "tcs", name: "Tata Consultancy Services", symbol: "TCS", category: "Shares", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "hdfcbank", name: "HDFC Bank", symbol: "HDFCBANK", category: "Shares", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "infy", name: "Infosys", symbol: "INFY", category: "Shares", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "aapl", name: "Apple", symbol: "AAPL", secCik: "0000320193", category: "Shares", countries: ["US"], exchange: "NASDAQ", currency: "USD" },
  { id: "msft", name: "Microsoft", symbol: "MSFT", secCik: "0000789019", category: "Shares", countries: ["US"], exchange: "NASDAQ", currency: "USD" },
  { id: "nvda", name: "NVIDIA", symbol: "NVDA", secCik: "0001045810", category: "Shares", countries: ["US"], exchange: "NASDAQ", currency: "USD" },
  { id: "amzn", name: "Amazon", symbol: "AMZN", secCik: "0001018724", category: "Shares", countries: ["US"], exchange: "NASDAQ", currency: "USD" },
  { id: "hsba", name: "HSBC Holdings", symbol: "HSBA", category: "Shares", countries: ["GB"], exchange: "LSE", currency: "GBP" },
  { id: "azn", name: "AstraZeneca", symbol: "AZN", category: "Shares", countries: ["GB"], exchange: "LSE", currency: "GBP" },
  { id: "shel", name: "Shell", symbol: "SHEL", category: "Shares", countries: ["GB"], exchange: "LSE", currency: "GBP" },
  { id: "7203", name: "Toyota Motor", symbol: "7203", category: "Shares", countries: ["JP"], exchange: "TSE", currency: "JPY" },
  { id: "6758", name: "Sony Group", symbol: "6758", category: "Shares", countries: ["JP"], exchange: "TSE", currency: "JPY" },
  { id: "8306", name: "Mitsubishi UFJ Financial", symbol: "8306", category: "Shares", countries: ["JP"], exchange: "TSE", currency: "JPY" },

  { id: "btc", name: "Bitcoin", symbol: "BTCUSDT", displaySymbol: "BTC / USDT", category: "Crypto", countries: globalMarkets, exchange: "Binance", currency: "USDT", newsTerm: "Bitcoin", marketsByCountry: { JP: { symbol: "BTCJPY", displaySymbol: "BTC / JPY", currency: "JPY" } }, global: true },
  { id: "eth", name: "Ethereum", symbol: "ETHUSDT", displaySymbol: "ETH / USDT", category: "Crypto", countries: globalMarkets, exchange: "Binance", currency: "USDT", newsTerm: "Ethereum", marketsByCountry: { JP: { symbol: "ETHJPY", displaySymbol: "ETH / JPY", currency: "JPY" } }, global: true },
  { id: "bnb", name: "BNB", symbol: "BNBUSDT", displaySymbol: "BNB / USDT", category: "Crypto", countries: globalMarkets, exchange: "Binance", currency: "USDT", newsTerm: "BNB", marketsByCountry: { JP: { symbol: "BNBJPY", displaySymbol: "BNB / JPY", currency: "JPY" } }, global: true },
  { id: "sol", name: "Solana", symbol: "SOLUSDT", displaySymbol: "SOL / USDT", category: "Crypto", countries: globalMarkets, exchange: "Binance", currency: "USDT", newsTerm: "Solana", marketsByCountry: { JP: { symbol: "SOLJPY", displaySymbol: "SOL / JPY", currency: "JPY" } }, global: true },
  { id: "usdt", name: "Tether USDt", symbol: "USDCUSDT", displaySymbol: "USDT / USDC", category: "Crypto", countries: globalMarkets, exchange: "Binance", currency: "USDC", inverse: true, newsTerm: "Tether USDt", global: true },

  { id: "paytm", name: "One 97 Communications", symbol: "PAYTM", category: "Digital Wallets & Fintech", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "phonepe", name: "PhonePe", symbol: "PRIVATE", category: "Digital Wallets & Fintech", countries: ["IN"], exchange: "Private", currency: "INR" },
  { id: "sofi", name: "SoFi Technologies", symbol: "SOFI", secCik: "0001818874", category: "Digital Wallets & Fintech", countries: ["US"], exchange: "NASDAQ", currency: "USD" },
  { id: "pypl", name: "PayPal", symbol: "PYPL", secCik: "0001633917", category: "Digital Wallets & Fintech", countries: ["US"], exchange: "NASDAQ", currency: "USD" },
  { id: "wise", name: "Wise", symbol: "WISE", category: "Digital Wallets & Fintech", countries: ["GB"], exchange: "LSE", currency: "GBP" },
  { id: "coin", name: "Coincheck Group", symbol: "CNCK", secCik: "0001628280", category: "Digital Wallets & Fintech", countries: ["JP"], exchange: "NASDAQ", currency: "USD" },

  { id: "coalindia", name: "Coal India", symbol: "COALINDIA", category: "Mining Companies", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "hindzinc", name: "Hindustan Zinc", symbol: "HINDZINC", category: "Mining Companies", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "fcx", name: "Freeport-McMoRan", symbol: "FCX", secCik: "0000831259", category: "Mining Companies", countries: ["US"], exchange: "NYSE", currency: "USD" },
  { id: "nem", name: "Newmont", symbol: "NEM", secCik: "0001164727", category: "Mining Companies", countries: ["US"], exchange: "NYSE", currency: "USD" },
  { id: "anto", name: "Antofagasta", symbol: "ANTO", category: "Mining Companies", countries: ["GB"], exchange: "LSE", currency: "GBP" },
  { id: "hmm", name: "Sumitomo Metal Mining", symbol: "5713", category: "Mining Companies", countries: ["JP"], exchange: "TSE", currency: "JPY" },

  { id: "tata-steel", name: "Tata Steel", symbol: "TATASTEEL", category: "Metals & Minerals", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "hindalco", name: "Hindalco Industries", symbol: "HINDALCO", category: "Metals & Minerals", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "clf", name: "Cleveland-Cliffs", symbol: "CLF", secCik: "0000764065", category: "Metals & Minerals", countries: ["US"], exchange: "NYSE", currency: "USD" },
  { id: "aa", name: "Alcoa", symbol: "AA", secCik: "0001675149", category: "Metals & Minerals", countries: ["US"], exchange: "NYSE", currency: "USD" },
  { id: "glencore", name: "Glencore", symbol: "GLEN", category: "Metals & Minerals", countries: ["GB"], exchange: "LSE", currency: "GBP" },
  { id: "nippon-steel", name: "Nippon Steel", symbol: "5401", category: "Metals & Minerals", countries: ["JP"], exchange: "TSE", currency: "JPY" },

  { id: "gold", name: "Gold", symbol: "XAU", displaySymbol: "XAU / USD", category: "Precious Metals", countries: globalMarkets, exchange: "Gold API", currency: "USD", global: true },
  { id: "silver", name: "Silver", symbol: "XAG", displaySymbol: "XAG / USD", category: "Precious Metals", countries: globalMarkets, exchange: "Gold API", currency: "USD", global: true },

  { id: "usdinr", name: "US Dollar / Indian Rupee", symbol: "USD/INR", category: "Forex", countries: globalMarkets, currency: "INR", global: true },
  { id: "eurusd", name: "Euro / US Dollar", symbol: "EUR/USD", category: "Forex", countries: globalMarkets, currency: "USD", global: true },
  { id: "gbpusd", name: "British Pound / US Dollar", symbol: "GBP/USD", category: "Forex", countries: globalMarkets, currency: "USD", global: true },
  { id: "usdjpy", name: "US Dollar / Japanese Yen", symbol: "USD/JPY", category: "Forex", countries: globalMarkets, currency: "JPY", global: true },

  { id: "nifty50", name: "NIFTY 50", symbol: "NIFTY 50", category: "Indices", countries: ["IN"], exchange: "NSE", currency: "INR" },
  { id: "sensex", name: "BSE SENSEX", symbol: "SENSEX", category: "Indices", countries: ["IN"], exchange: "BSE", currency: "INR" },
  { id: "sp500", name: "S&P 500", symbol: "S&P 500", category: "Indices", countries: ["US"], exchange: "Cboe", currency: "USD" },
  { id: "nasdaq100", name: "NASDAQ 100", symbol: "NDX", category: "Indices", countries: ["US"], exchange: "NASDAQ", currency: "USD" },
  { id: "ftse100", name: "FTSE 100", symbol: "UKX", category: "Indices", countries: ["GB"], exchange: "LSE", currency: "GBP" },
  { id: "nikkei225", name: "Nikkei 225", symbol: "NI225", category: "Indices", countries: ["JP"], exchange: "TSE", currency: "JPY" },
];

export function getInstruments(countryId, category) {
  return instruments.filter((instrument) =>
    instrument.countries.includes(countryId) &&
    (!category || instrument.category === category));
}

export function getMarketPair(instrument, countryId) {
  if (!instrument) return null;
  const pair = instrument.marketsByCountry?.[countryId];
  if (pair) return pair;
  const defaultPair = {
    symbol: instrument.symbol,
    displaySymbol: instrument.displaySymbol || instrument.symbol,
    currency: instrument.currency,
  };
  if (instrument.inverse) defaultPair.inverse = true;
  return defaultPair;
}

export function searchInstruments(query) {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [];
  return instruments.filter((instrument) =>
    `${instrument.name} ${instrument.symbol} ${instrument.category} ${instrument.exchange || ""}`
      .toLocaleLowerCase()
      .includes(normalized));
}
