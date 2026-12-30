import type { ReactNode } from "react";
import { Link } from "react-router";
import NewTabHint from "../components/NewTabHint";
import { usePageTitle } from "../lib/pageTitle";

const CC_BY = "https://creativecommons.org/licenses/by/4.0/";
const CC_BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/";
const ODBL = "https://opendatacommons.org/licenses/odbl/";

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <NewTabHint />
    </a>
  );
}

// Most of these licenses require the credit to stay visible on the site.
// Keep this in step with "Data attributions" in the root README.md.
export default function About() {
  usePageTitle("About");
  return (
    <main className="page">
      <h1>About</h1>
      <p className="tagline">
        This site helps recommend destinations based on your travel dates
        and other preferences.
      </p>

      <h2>Data credits</h2>
      <p>
        We filtered, combined and reworked this data, and turned some of it into our own scores.
        Naming a source doesn&apos;t mean it endorses this site.
      </p>

      <h3>Places and maps</h3>
      <ul className="about-sources">
        <li>
          City data from the{" "}
          <Ext href="https://simplemaps.com/data/world-cities">SimpleMaps World Cities Database</Ext>,
          licensed under <Ext href={CC_BY}>CC BY 4.0</Ext>.
        </li>
        <li>
          Hiking trails, zoos, aquariums and botanical gardens: ©{" "}
          <Ext href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</Ext>,
          available under the <Ext href={ODBL}>Open Database License</Ext>.
        </li>
        <li>
          Beaches from <Ext href="https://www.geonames.org">GeoNames</Ext>, licensed under{" "}
          <Ext href={CC_BY}>CC BY 4.0</Ext>.
        </li>
        <li>
          Airport data from <Ext href="https://openflights.org/data">OpenFlights</Ext>, available
          under the <Ext href={ODBL}>Open Database License</Ext>.
        </li>
        <li>
          Museum lists from Wikipedia contributors (
          <Ext href="https://en.wikipedia.org/wiki/List_of_art_museums">art museums</Ext>,{" "}
          <Ext href="https://en.wikipedia.org/wiki/List_of_museums_in_Spain">Spain</Ext>,{" "}
          <Ext href="https://en.wikipedia.org/wiki/List_of_museums_in_France">France</Ext>), licensed
          under <Ext href={CC_BY_SA}>CC BY-SA 4.0</Ext>, and from the{" "}
          <Ext href="https://www.japan.travel">Japan National Tourism Organization</Ext>.
        </li>
        <li>
          US museums, zoos and gardens from the{" "}
          <Ext href="https://www.imls.gov">Institute of Museum and Library Services</Ext> Museum Data
          Files.
        </li>
        <li>
          World Heritage sites from <Ext href="https://www.wikidata.org">Wikidata</Ext>, released
          under <Ext href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</Ext>.
        </li>
        <li>
          World regions from the{" "}
          <Ext href="https://unstats.un.org/unsd/methodology/m49/overview/">
            UN Statistics Division (M49)
          </Ext>
          .
        </li>
      </ul>

      <h3>Travel</h3>
      <ul className="about-sources">
        <li>
          Travel advisories based on{" "}
          <Ext href="https://www.gov.uk/foreign-travel-advice">UK foreign travel advice</Ext>. Contains
          public sector information licensed under the{" "}
          <Ext href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">
            Open Government Licence v3.0
          </Ext>
          .
        </li>
        <li>
          Visa requirements from <Ext href="https://www.passportindex.org">Passport Index</Ext>.
        </li>
        <li>
          Airline routes from a{" "}
          <Ext href="https://www.kaggle.com/datasets/moonnectar/airline-routes-92k-and-airports-10k-dataset">
            dataset on Kaggle
          </Ext>
          .
        </li>
        <li>
          Sample trips from{" "}
          <Ext href="https://www.kaggle.com/datasets/rkiattisak/traveler-trip-data">
            Traveler Trip Data
          </Ext>
          , licensed under <Ext href={CC_BY}>CC BY 4.0</Ext>. We changed the travelers&apos; names.
        </li>
        <li>
          TV episode details from <Ext href="https://en.wikipedia.org">Wikipedia</Ext> contributors,
          licensed under <Ext href={CC_BY_SA}>CC BY-SA 4.0</Ext>.
        </li>
      </ul>

      <h3>Weather, prices and ratings</h3>
      <ul className="about-sources">
        <li>
          <Ext href="https://open-meteo.com">Weather data by Open-Meteo.com</Ext>, licensed under{" "}
          <Ext href={CC_BY}>CC BY 4.0</Ext>.
        </li>
        <li>
          Economic data from <Ext href="https://data.worldbank.org">The World Bank</Ext>, licensed
          under <Ext href={CC_BY}>CC BY 4.0</Ext>.
        </li>
        <li>
          Restaurant data from the <Ext href="https://guide.michelin.com/en">MICHELIN Guide</Ext>, via{" "}
          <Ext href="https://github.com/ngshiheng/michelin-my-maps">michelin-my-maps</Ext>.
        </li>
        {/* Internal route, not an external source. */}
        <li>
          Tourism statistics: see{" "}
          <Link to="/country-specific-sources">Country Specific sources</Link>.
        </li>
      </ul>

      <h3>Reusing our data files</h3>
      <p>
        The files in{" "}
        <Ext href="https://github.com/ivan-sepulveda/when-where/tree/main/data">
          our data folder
        </Ext>{" "}
        that are derived from OpenStreetMap and OpenFlights are available under the{" "}
        <Ext href={ODBL}>Open Database License</Ext>, and those derived from Wikipedia under{" "}
        <Ext href={CC_BY_SA}>CC BY-SA 4.0</Ext>.
      </p>
    </main>
  );
}
