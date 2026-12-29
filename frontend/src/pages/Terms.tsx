import { Link } from "react-router";
import { LEGAL_EMAIL, LEGAL_OWNER, LEGAL_UPDATED } from "../lib/legal";
import { usePageTitle } from "../lib/pageTitle";

export default function Terms() {
  usePageTitle("Terms of Service");
  return (
    <main className="page legal-page">
      <h1>Terms of Service</h1>
      <p className="tagline">Last updated: {LEGAL_UPDATED}</p>

      <p>These terms cover when/where at travel.iesepulveda.com and the data service behind it (the &quot;site&quot;). The site is owned and run by IES Classics LLC (&quot;we&quot;, &quot;us&quot;). By using the site, you agree to these terms. If you don&apos;t agree, please don&apos;t use it.</p>

      <h2>What the site is</h2>
      <p>when/where is a free portfolio project. It suggests destinations using dates, weather history, prices and other public data. It has no accounts, sells nothing and doesn&apos;t book travel.</p>

      <h2>Not travel advice</h2>
      <p>Scores and rankings are estimates based on our own formulas. Weather figures come from past data and are not forecasts. Data on visas, travel advisories, flights, prices, restaurants, beaches and trails may be wrong, incomplete or out of date. Some options may not affect your results yet.</p>
      <p>Before you book or travel, check with official sources: your government&apos;s travel advice, the embassy or border authority of your destination, and the airline. Don&apos;t rely on this site for safety, health, legal or entry decisions.</p>

      <h2>Traveler profiles</h2>
      <p>The traveler pages demonstrate a recommendation system. Many travelers and trips are invented, including some that use the names of authors, historical figures or fictional characters. Profiles of real public figures combine published information, such as episode locations or tour dates, with details we assumed, such as airlines, home airports and trip lengths. Don&apos;t treat any profile as a record of someone&apos;s actual travel. The public figures named have no connection with this site and don&apos;t endorse it.</p>
      <p>If a profile concerns you and you want it corrected or removed, contact us.</p>

      <h2>The airline route tool</h2>
      <p>The tool is a demonstration using public route data. It isn&apos;t connected to any airline and must not be used for real operations. Your edits stay in your browser tab and are lost when you close it.</p>

      <h2>Acceptable use</h2>
      <p>Please don&apos;t:</p>
      <ul>
        <li>break the law using the site;</li>
        <li>try to break into, disrupt or overload it, including with heavy automated requests;</li>
        <li>present its results as official advice, or its invented trips as real.</li>
      </ul>
      <p>We may block access for anyone who does.</p>

      <h2>Other people&apos;s data and services</h2>
      <p>Data, names and trademarks from third parties belong to their owners and have their own licenses. These terms don&apos;t give you rights to them. Naming a source doesn&apos;t mean it endorses this site. We don&apos;t control the sites we link to or the outside services the site relies on. Our <Link to="/privacy">Privacy Policy</Link> lists the services that receive visitor data.</p>

      <h2>Our content</h2>
      <p>Unless marked otherwise, the site&apos;s own text, design and code belong to IES Classics LLC.</p>

      <h2>No warranty</h2>
      <p>The site is provided &quot;as is&quot; and &quot;as available&quot;, without warranties of any kind, express or implied, as far as the law allows. We don&apos;t promise that it will be accurate, available or free of errors.</p>

      <h2>Limit of liability</h2>
      <p>You use the site at your own risk. To the fullest extent the law allows, IES Classics LLC and its owners, members and contributors are not liable to you for any loss or damage of any kind, direct or indirect, arising from the site, its content or your reliance on it. This includes travel costs, missed trips, refused entry, injury and lost data. It applies whatever the legal basis, including negligence, and even if we knew the loss was possible.</p>
      <p>To the fullest extent the law allows, our and their total liability to you is zero US dollars ($0).</p>
      <p>Nothing here excludes liability or consumer rights that the law doesn&apos;t let us exclude. If part of this section can&apos;t be enforced, the rest still applies.</p>

      <h2>Changes</h2>
      <p>We may change or shut down the site at any time. We may also update these terms; the date above shows the latest version, which applies from the day it&apos;s posted.</p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of the State of Texas, USA, except where the law where you live gives you protections that can&apos;t be waived.</p>

      <h2>Contact</h2>
      <p>{LEGAL_OWNER}, <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a></p>
    </main>
  );
}
