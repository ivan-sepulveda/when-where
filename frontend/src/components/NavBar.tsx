import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Link, NavLink } from "react-router";
import { COUNTRIES, getCountryByCode } from "../lib/countries";
import { useDepartureCountry } from "../lib/departureCountry";
import { countryCodeToFlagEmoji } from "../lib/flagEmoji";
import { normalizeForSearch } from "../lib/search";

// No auth/user state yet -- when that lands, this is where a
// signed-in menu (profile, sign out, etc.) would slot in, mirroring
// the pattern in https://github.com/ivan-sepulveda/dft's Navbar.
const BROWSE_LINKS = [{ label: "Destinations", to: "/destinations" }] as const;

// Only one dropdown should be open at a time.
type OpenMenu = "browse" | "country" | null;

export default function NavBar() {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);

  // Shared with DestinationDetail's Shortest Flight card -- see
  // lib/departureCountry.tsx for the geolocation-default/manual-override
  // behavior.
  const { countryCode, setCountryCode } = useDepartureCountry();

  const [countrySearch, setCountrySearch] = useState("");
  const countrySearchRef = useRef<HTMLInputElement>(null);
  const browseToggleRef = useRef<HTMLButtonElement>(null);
  const countryToggleRef = useRef<HTMLButtonElement>(null);

  const trimmedSearch = countrySearch.trim();
  const displayedCountries = trimmedSearch
    ? COUNTRIES.filter((country) => {
        const haystack = normalizeForSearch(`${country.code} ${country.name}`);
        return haystack.includes(normalizeForSearch(trimmedSearch));
      })
    : COUNTRIES;

  // Every time the country dropdown opens, clear any leftover search
  // text from last time and focus the box so typing works immediately
  // -- no need to click into it or scroll to find a country.
  useEffect(() => {
    if (openMenu === "country") {
      setCountrySearch("");
      countrySearchRef.current?.focus();
    }
  }, [openMenu]);

  function toggleMenu(menu: OpenMenu) {
    setOpenMenu((current) => (current === menu ? null : menu));
  }

  // Closes the open menu and puts focus back on the button that opened it.
  // Without that, closing removes the focused element from the page and a
  // keyboard user is sent back to the top.
  function closeAndReturnFocus() {
    (openMenu === "browse" ? browseToggleRef : countryToggleRef).current?.focus();
    setOpenMenu(null);
  }

  // Attached to each menu's wrapper: Escape closes it, and so does moving
  // focus out of it (tabbing past the end, or pressing another control).
  const menuHandlers = {
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Escape" && openMenu !== null) closeAndReturnFocus();
    },
    onBlur: (e: FocusEvent<HTMLDivElement>) => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpenMenu(null);
    },
  };

  return (
    <nav className="navbar" aria-label="Main">
      <Link to="/" className="navbar-brand">
        when/where
      </Link>

      <div className="navbar-links">
        <div className="navbar-menu" {...menuHandlers}>
          <button
            ref={browseToggleRef}
            type="button"
            className="navbar-browse-toggle"
            onClick={() => toggleMenu("browse")}
            aria-expanded={openMenu === "browse"}
          >
            Browse <span aria-hidden="true">▾</span>
          </button>

          {openMenu === "browse" && (
            <div className="navbar-dropdown">
              {BROWSE_LINKS.map((link) => (
                <NavLink
                  key={link.label}
                  to={link.to}
                  className="navbar-dropdown-link"
                  onClick={() => setOpenMenu(null)}
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        <NavLink to="/about" className="navbar-about-link">
          About
        </NavLink>

        <div className="navbar-menu" {...menuHandlers}>
          <button
            ref={countryToggleRef}
            type="button"
            className="navbar-browse-toggle"
            onClick={() => toggleMenu("country")}
            aria-expanded={openMenu === "country"}
          >
            Departing from: {countryCode}{" "}
            <span className="visually-hidden">{getCountryByCode(countryCode)?.name}</span>
            {/* The flag repeats the code beside it, and a screen reader
                announces it as "flag: Japan" -- so it is decoration here,
                not content. Same for the caret, which aria-expanded on the
                button already conveys. */}
            <span aria-hidden="true">{countryCodeToFlagEmoji(countryCode)} ▾</span>
          </button>

          {openMenu === "country" && (
            <div className="navbar-dropdown navbar-dropdown-wide">
              {/* A placeholder is not an accessible name: it disappears the
                  moment someone types, and not every screen reader announces
                  it. The visible placeholder stays for sighted users; the
                  aria-label is what the control is actually called. */}
              <input
                ref={countrySearchRef}
                type="text"
                aria-label="Search countries"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="Search countries..."
                className="navbar-dropdown-search"
              />
              <p className="visually-hidden" role="status">
                {trimmedSearch &&
                  `${displayedCountries.length} ${displayedCountries.length === 1 ? "country matches" : "countries match"}`}
              </p>

              <div className="navbar-dropdown-scroll">
                {displayedCountries.length === 0 && (
                  <p className="navbar-dropdown-empty">No matches</p>
                )}

                {displayedCountries.map((country) => (
                  <button
                    key={country.code}
                    type="button"
                    className="navbar-dropdown-link navbar-dropdown-option"
                    aria-current={country.code === countryCode}
                    onClick={() => {
                      setCountryCode(country.code);
                      closeAndReturnFocus();
                    }}
                  >
                    <span aria-hidden="true">{countryCodeToFlagEmoji(country.code)}</span>{" "}
                    {country.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
