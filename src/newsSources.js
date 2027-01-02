export const recognizedNewsSources = [
  { id: "ap", name: "Associated Press", domains: ["apnews.com"] },
  { id: "bbc", name: "BBC News", domains: ["bbc.com", "bbc.co.uk"] },
  { id: "bloomberg", name: "Bloomberg", domains: ["bloomberg.com"] },
  { id: "business-insider", name: "Business Insider", domains: ["businessinsider.com"] },
  { id: "business-standard", name: "Business Standard", domains: ["business-standard.com"] },
  { id: "cnbc", name: "CNBC", domains: ["cnbc.com"] },
  { id: "economist", name: "The Economist", domains: ["economist.com"] },
  { id: "economic-times", name: "The Economic Times", domains: ["economictimes.indiatimes.com"] },
  { id: "financial-times", name: "Financial Times", domains: ["ft.com"] },
  { id: "forbes", name: "Forbes", domains: ["forbes.com"] },
  { id: "guardian", name: "The Guardian", domains: ["theguardian.com"] },
  { id: "investing", name: "Investing.com", domains: ["investing.com"] },
  { id: "marketwatch", name: "MarketWatch", domains: ["marketwatch.com"] },
  { id: "mint", name: "Mint", domains: ["livemint.com"] },
  { id: "moneycontrol", name: "Moneycontrol", domains: ["moneycontrol.com"] },
  { id: "nikkei", name: "Nikkei", domains: ["nikkei.com"] },
  { id: "reuters", name: "Reuters", domains: ["reuters.com"] },
  { id: "wall-street-journal", name: "The Wall Street Journal", domains: ["wsj.com"] },
  { id: "yahoo-finance", name: "Yahoo Finance", domains: ["finance.yahoo.com"] },
];

export function getRecognizedNewsSource(hostname) {
  const host = typeof hostname === "string" ? hostname.toLowerCase().replace(/^www\./, "") : "";
  return recognizedNewsSources.find((source) =>
    source.domains.some((domain) => host === domain || host.endsWith(`.${domain}`))) || null;
}
