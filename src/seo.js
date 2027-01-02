export const siteUrl = "https://amritstak.github.io/";

export function stockPagePath(instrument) {
  if (!instrument || instrument.category !== "Shares") return "/";
  return `/stocks/${encodeURIComponent(instrument.id)}/`;
}

export function getStockIdFromPath(pathname) {
  const match = /^\/stocks\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export function createPageMetadata(instrument) {
  if (!instrument) {
    return {
      title: "TradeX | Global Charts & Markets",
      description: "Explore global markets, company listings, public filings, and verified market data with TradeX.",
      url: siteUrl,
      structuredData: null,
    };
  }

  const title = `${instrument.name} (${instrument.symbol}) | TradeX`;
  const description = `Explore the ${instrument.exchange || "market"} listing for ${instrument.name} (${instrument.symbol}) in TradeX. Directory identifiers are not live prices or investment advice.`;
  const url = new URL(stockPagePath(instrument).slice(1), siteUrl).href;
  return {
    title,
    description,
    url,
    structuredData: instrument.category === "Shares"
      ? {
        "@context": "https://schema.org",
        "@type": "FinancialProduct",
        name: title,
        tickerSymbol: `${instrument.exchange || "Market"}:${instrument.symbol}`,
        description,
        url,
      }
      : null,
  };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function renderStockPage(template, metadata) {
  const replacements = [
    [/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(metadata.title)}</title>`],
    [/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtml(metadata.description)}" />`],
    [/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(metadata.title)}" />`],
    [/<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(metadata.description)}" />`],
    [/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(metadata.url)}" />`],
    [/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(metadata.title)}" />`],
    [/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtml(metadata.description)}" />`],
    [/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(metadata.url)}" />`],
  ];

  let html = template;
  for (const [pattern, replacement] of replacements) {
    if (!pattern.test(html)) throw new Error(`Could not find SEO template tag matching ${pattern}`);
    html = html.replace(pattern, replacement);
  }

  if (metadata.structuredData) {
    const json = JSON.stringify(metadata.structuredData).replaceAll("<", "\\u003c");
    const script = `<script id="ticker-structured-data" type="application/ld+json">${json}</script>`;
    html = html.replace("</head>", `${script}\n  </head>`);
  }
  return html;
}

function setMeta(documentRef, attribute, key, content) {
  let element = documentRef.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = documentRef.createElement("meta");
    element.setAttribute(attribute, key);
    documentRef.head.append(element);
  }
  element.setAttribute("content", content);
}

export function applyPageMetadata(metadata, documentRef = document) {
  documentRef.title = metadata.title;
  setMeta(documentRef, "name", "description", metadata.description);
  setMeta(documentRef, "property", "og:title", metadata.title);
  setMeta(documentRef, "property", "og:description", metadata.description);
  setMeta(documentRef, "property", "og:type", "website");
  setMeta(documentRef, "property", "og:url", metadata.url);
  setMeta(documentRef, "property", "og:site_name", "TradeX");
  setMeta(documentRef, "name", "twitter:card", "summary");
  setMeta(documentRef, "name", "twitter:title", metadata.title);
  setMeta(documentRef, "name", "twitter:description", metadata.description);

  let canonical = documentRef.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = documentRef.createElement("link");
    canonical.setAttribute("rel", "canonical");
    documentRef.head.append(canonical);
  }
  canonical.setAttribute("href", metadata.url);

  let structuredData = documentRef.head.querySelector("#ticker-structured-data");
  if (metadata.structuredData) {
    if (!structuredData) {
      structuredData = documentRef.createElement("script");
      structuredData.id = "ticker-structured-data";
      structuredData.type = "application/ld+json";
      documentRef.head.append(structuredData);
    }
    structuredData.textContent = JSON.stringify(metadata.structuredData);
  } else {
    structuredData?.remove();
  }
}
