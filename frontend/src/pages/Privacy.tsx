import { LEGAL_EMAIL, LEGAL_OWNER, LEGAL_UPDATED } from "../lib/legal";
import { usePageTitle } from "../lib/pageTitle";

// Describes what the code really does with visitor data. Before adding
// accounts, cookies, analytics or a new outside service, update this page.
export default function Privacy() {
  usePageTitle("Privacy Policy");
  return (
    <main className="page legal-page">
      <h1>Privacy Policy</h1>
      <p className="tagline">Last updated: {LEGAL_UPDATED}</p>

      <p>This policy covers when/where at travel.iesepulveda.com (the &quot;site&quot;), owned and run by IES Classics LLC (&quot;we&quot;, &quot;us&quot;).</p>

      <h2>The short version</h2>
      <p>The site has no accounts or ads, and its code sets no cookies. We don&apos;t sell your data. We may use cookie-free analytics to count visits. The companies that deliver the site receive some technical data, such as your IP address.</p>

      <h2>What is processed when you visit</h2>
      <p><strong>Technical data.</strong> Your browser sends your IP address, browser type and the address of each page or file it requests to the services listed below. They need this to deliver the site and may log it. We may see those logs and use them only to run, fix and protect the site.</p>
      <p><strong>Analytics.</strong> We may use Vercel Web Analytics to see how the site is used. It can record the time, the page address and search options in it, the page that linked you here, your approximate location (country, region and city), and your device type, operating system and browser. Vercel says it uses no third-party cookies, doesn&apos;t tie this data to your IP address, and recognizes a visit by a code that is discarded after 24 hours.</p>
      <p><strong>Your country.</strong> When the site loads, your browser contacts country.is, which uses your IP address to work out your country. The site uses the answer as your departure country. You can change it in the menu. We don&apos;t store it as a record about you.</p>
      <p><strong>Your searches.</strong> Travel dates, interest and filters may appear in the page address, so they can show up in your browser history and in links you share. Travel dates, departure country and the pages you open may be sent to the site&apos;s data service to get results. We don&apos;t ask for your name.</p>
      <p><strong>The airline route tool.</strong> Your edits are kept in your browser&apos;s session storage. They aren&apos;t sent to us and are cleared when you close the tab.</p>
      <p><strong>Messages.</strong> If you contact us, we get your address and what you write. We use them only to reply and handle your request.</p>

      <h2>Services that receive data</h2>
      <ul>
        <li>Vercel hosts the website and provides any analytics.</li>
        <li>Render hosts the data service.</li>
        <li>GitHub serves some data files.</li>
        <li>country.is looks up your country. Its website says it doesn&apos;t log requests.</li>
        <li>Google (Gmail) handles email you send us.</li>
      </ul>
      <p>Each has its own privacy practices and may process data in the United States or other countries. Links to other websites are covered by those sites&apos; policies.</p>
      <p>We may also disclose data if the law requires it.</p>

      <h2>How long data is kept</h2>
      <p>The services above set how long they keep their logs and analytics. We keep messages only as long as we need them to deal with your request.</p>

      <h2>People shown in traveler profiles</h2>
      <p>Some profiles are about real people. They use published information, such as TV episode locations and concert dates, or a flight log supplied for the project, and may add details we assumed. If a profile is about you, contact us to have it corrected or removed.</p>

      <h2>Your rights</h2>
      <p>Depending on where you live, you may have the right to see, correct, delete or object to the use of your personal data, and to complain to your data protection authority. Contact us to make a request. Because there are no accounts, we may not be able to tell which records are yours.</p>
      <p>Where the law requires a legal basis, ours is our legitimate interest in running, securing and improving the site and answering messages.</p>

      <h2>Do Not Track</h2>
      <p>The site doesn&apos;t track you across other websites, so it doesn&apos;t respond differently to Do Not Track signals.</p>

      <h2>Children</h2>
      <p>The site isn&apos;t directed at children under 13, and we don&apos;t knowingly collect their personal data.</p>

      <h2>Changes</h2>
      <p>We may update this policy. The date above shows the latest version.</p>

      <h2>Contact</h2>
      <p>{LEGAL_OWNER}, <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a></p>
    </main>
  );
}
