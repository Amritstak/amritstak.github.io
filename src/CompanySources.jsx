import { getCompanySources } from "./companySources.js";

export default function CompanySources({ instrument }) {
  const sources = getCompanySources(instrument);
  if (!sources.length) return null;

  return (
    <section className="company-sources">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PRIMARY PUBLIC SOURCES</p>
          <h3>Company information and filings</h3>
        </div>
      </div>
      <p className="company-sources-note">
        Official issuer and regulator pages. Their reports and market data are not copied into this site unless shown with a verified source and update time.
      </p>
      <div className="company-source-links">
        {sources.map((source) => (
          <a key={source.label} href={source.url} target="_blank" rel="noreferrer">
            {source.label} ↗
          </a>
        ))}
      </div>
    </section>
  );
}
