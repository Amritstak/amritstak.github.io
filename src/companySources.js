const issuerWebsites = {
  reliance: "https://www.ril.com/",
  tcs: "https://www.tcs.com/",
  hdfcbank: "https://www.hdfcbank.com/",
  infy: "https://www.infosys.com/",
  aapl: "https://www.apple.com/",
  msft: "https://www.microsoft.com/",
  nvda: "https://www.nvidia.com/",
  amzn: "https://www.amazon.com/",
  hsba: "https://www.hsbc.com/",
  azn: "https://www.astrazeneca.com/",
  shel: "https://www.shell.com/",
  "7203": "https://global.toyota/",
  "6758": "https://www.sony.com/",
  "8306": "https://www.mufg.jp/",
  paytm: "https://paytm.com/",
  sofi: "https://www.sofi.com/",
  pypl: "https://www.paypal.com/",
  wise: "https://wise.com/",
  coin: "https://www.coincheckgroup.com/",
  coalindia: "https://www.coalindia.in/",
  hindzinc: "https://www.hzlindia.com/",
  fcx: "https://www.fcx.com/",
  nem: "https://www.newmont.com/",
  anto: "https://www.antofagasta.co.uk/",
  hmm: "https://www.smm.co.jp/E/",
  "tata-steel": "https://www.tatasteel.com/",
  hindalco: "https://www.hindalco.com/",
  clf: "https://www.clevelandcliffs.com/",
  aa: "https://www.alcoa.com/",
  glencore: "https://www.glencore.com/",
  "nippon-steel": "https://www.nipponsteel.com/en/",
};

export function getCompanySources(instrument) {
  if (!instrument || instrument.exchange === "Private") return [];

  const links = [];
  const issuerUrl = issuerWebsites[instrument.id];
  if (issuerUrl) links.push({ label: "Official company website", url: issuerUrl });

  if (instrument.secCik) {
    links.push({
      label: "SEC filings",
      url: `https://www.sec.gov/edgar/browse/?CIK=${instrument.secCik}`,
    });
  } else if (instrument.countries.includes("IN") && instrument.exchange === "NSE") {
    links.push({
      label: "NSE listing and disclosures",
      url: `https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(instrument.symbol)}`,
    });
  } else if (instrument.countries.includes("GB")) {
    links.push({
      label: "Companies House filings",
      url: `https://find-and-update.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(instrument.name)}`,
    });
  } else if (instrument.countries.includes("JP") && instrument.exchange === "TSE") {
    links.push({
      label: "EDINET public disclosures",
      url: "https://disclosure.edinet-fsa.go.jp/",
    });
  }

  return links;
}
