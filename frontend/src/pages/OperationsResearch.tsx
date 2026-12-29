import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import {
  EMPTY_EDITS,
  airportLabel,
  applyEdits,
  buildRoute,
  editCount,
  loadSession,
  routeKey,
  saveSession,
  useOperationsAirlines,
  useOperationsNetwork,
  type OperationsAirport,
  type OperationsNetwork,
  type OperationsRoute,
  type OperationsSession,
  type OperationsView,
  type RouteEdits,
} from "../lib/operations";
import { API_BASE_URL } from "../lib/apiBaseUrl";
import { usePageTitle } from "../lib/pageTitle";

// Operations Research: pick one of the three busiest airlines in the routes
// data, then explore or edit its route network.
//
// Step 1 -- pick an airline (top 3 by route count; the backend decides).
// Step 2 -- choose Explore current routes or Edit current routes.
//
// Nothing is saved anywhere but this tab's sessionStorage (see
// lib/operations.ts). Like /rec-sys, this isn't linked from NavBar yet.
export default function OperationsResearch() {
  usePageTitle("Operations Research");
  const [session, setSession] = useState<OperationsSession>(loadSession);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const airlines = useOperationsAirlines();
  const network = useOperationsNetwork(session.airlineCode);

  const edits = (session.airlineCode && session.edits[session.airlineCode]) || EMPTY_EDITS;

  // True once the user has moved between steps. Each move removes the button
  // that was pressed, so the new step's heading takes focus (see StepHeading);
  // on first load nothing should steal it.
  const hasMoved = useRef(false);
  const setView = (view: OperationsView) => {
    hasMoved.current = true;
    setSession((s) => ({ ...s, view }));
  };
  const pickAirline = (code: string | null) => {
    hasMoved.current = true;
    setSession((s) => ({ ...s, airlineCode: code, view: "menu" }));
  };
  const setEdits = (next: RouteEdits) =>
    setSession((s) =>
      s.airlineCode ? { ...s, edits: { ...s.edits, [s.airlineCode]: next } } : s,
    );

  const selected =
    airlines.status === "ready"
      ? airlines.data.airlines.find((a) => a.code === session.airlineCode)
      : undefined;

  return (
    <main className="page ops-page">
      <h1>Operations Research</h1>
      <p className="tagline">Explore and reshape the route network of one of the world's busiest airlines.</p>

      <ol className="ops-steps" aria-label="Progress">
        <li
          className={session.airlineCode ? "ops-step-done" : "ops-step-current"}
          aria-current={session.airlineCode ? undefined : "step"}
        >
          {session.airlineCode ? (
            <button type="button" className="ops-link-button" onClick={() => pickAirline(null)}>
              1. {selected?.name ?? session.airlineCode}
            </button>
          ) : (
            "1. Pick an airline"
          )}
        </li>
        <li
          className={
            !session.airlineCode ? "" : session.view === "menu" ? "ops-step-current" : "ops-step-done"
          }
          aria-current={session.airlineCode ? "step" : undefined}
        >
          {session.airlineCode && session.view !== "menu" ? (
            <button type="button" className="ops-link-button" onClick={() => setView("menu")}>
              2. {session.view === "explore" ? "Explore routes" : "Edit routes"}
            </button>
          ) : (
            "2. Choose what to do"
          )}
        </li>
      </ol>

      {airlines.status === "loading" && <p className="ops-muted" role="status">Loading airlines…</p>}
      {airlines.status === "error" && (
        <p className="ops-muted" role="alert">
          Couldn't load airlines ({airlines.message}). Is the API running at {API_BASE_URL}?
        </p>
      )}
      {airlines.status === "ready" && !airlines.data.available && (
        <p className="ops-muted">The airline routes dataset isn't available on this server.</p>
      )}

      {airlines.status === "ready" && airlines.data.available && !session.airlineCode && (
        <section>
          <StepHeading takeFocus={hasMoved.current}>Step 1 · Pick an airline</StepHeading>
          <p className="ops-muted">The three airlines with the most routes in our data.</p>
          <ul className="ops-card-grid">
            {airlines.data.airlines.map((a) => (
              <li key={a.code}>
                <button type="button" className="ops-card" onClick={() => pickAirline(a.code)}>
                  <span className="ops-card-rank">#{a.rank}</span>
                  <span className="ops-card-title">{a.name}</span>
                  <span className="ops-card-meta">
                    {a.route_count.toLocaleString()} routes · {a.airport_count.toLocaleString()} airports
                  </span>
                  {editCount(session.edits[a.code]) > 0 && (
                    <span className="ops-card-badge">
                      {editCount(session.edits[a.code])} unsaved edit
                      {editCount(session.edits[a.code]) === 1 ? "" : "s"} this session
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {session.airlineCode && network?.status === "loading" && (
        <p className="ops-muted" role="status">Loading routes…</p>
      )}
      {session.airlineCode && network?.status === "error" && (
        <p className="ops-muted" role="alert">
          Couldn't load routes for {session.airlineCode} ({network.message}).{" "}
          <button type="button" className="ops-link-button" onClick={() => pickAirline(null)}>
            Pick another airline
          </button>
        </p>
      )}

      {session.airlineCode && network?.status === "ready" && (
        <>
          {session.view === "menu" && (
            <ModeMenu
              network={network.data}
              edits={edits}
              onChoose={setView}
              takeFocus={hasMoved.current}
            />
          )}
          {session.view === "explore" && (
            <ExploreRoutes network={network.data} edits={edits} takeFocus={hasMoved.current} />
          )}
          {session.view === "edit" && (
            <EditRoutes
              network={network.data}
              edits={edits}
              onChange={setEdits}
              takeFocus={hasMoved.current}
            />
          )}
        </>
      )}

      <p className="ops-footer ops-muted">
        Also in this section: <Link to="/operations-research/disruptions">Disruptions</Link> ·{" "}
        <Link to="/operations-research/staffing">Staffing</Link>
      </p>
    </main>
  );
}

// A step's heading. Takes focus when the step replaces another one, which both
// announces the step and lets Tab continue from it.
function StepHeading({ takeFocus, children }: { takeFocus: boolean; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (takeFocus) ref.current?.focus();
    // Only when the step appears, not whenever the flag changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <h2 ref={ref} tabIndex={-1}>
      {children}
    </h2>
  );
}

// --- Step 2 -------------------------------------------------------------------

function ModeMenu({
  network,
  edits,
  onChoose,
  takeFocus,
}: {
  network: OperationsNetwork;
  edits: RouteEdits;
  onChoose: (view: OperationsView) => void;
  takeFocus: boolean;
}) {
  const n = editCount(edits);
  return (
    <section>
      <StepHeading takeFocus={takeFocus}>
        Step 2 · What would you like to do with {network.airline.name}?
      </StepHeading>
      <ul className="ops-card-grid">
        <li>
          <button type="button" className="ops-card" onClick={() => onChoose("explore")}>
            <span className="ops-card-title">Explore current routes</span>
            <span className="ops-card-meta">
              Browse the network: busiest airports, longest routes, search by city or code.
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="ops-card" onClick={() => onChoose("edit")}>
            <span className="ops-card-title">Edit current routes</span>
            <span className="ops-card-meta">
              Add or cut routes. Changes stay in this browser tab only.
            </span>
            {n > 0 && <span className="ops-card-badge">{n} edit{n === 1 ? "" : "s"} so far</span>}
          </button>
        </li>
      </ul>
    </section>
  );
}

// --- Shared pieces ------------------------------------------------------------

function useAirportIndex(network: OperationsNetwork) {
  return useMemo(() => new Map(network.airports.map((a) => [a.iata, a])), [network]);
}

function matchesQuery(
  route: OperationsRoute,
  query: string,
  airports: Map<string, OperationsAirport>,
): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return [route.departure, route.destination].some((iata) => {
    const a = airports.get(iata);
    return (
      iata.toLowerCase().includes(q) ||
      (a?.city ?? "").toLowerCase().includes(q) ||
      (a?.country ?? "").toLowerCase().includes(q)
    );
  });
}

type SortKey = "az" | "longest" | "shortest";

function sortRoutes(routes: OperationsRoute[], sort: SortKey): OperationsRoute[] {
  const copy = [...routes];
  if (sort === "az") copy.sort((a, b) => routeKey(a).localeCompare(routeKey(b)));
  // Unknown distances sink to the bottom either way.
  if (sort === "longest") copy.sort((a, b) => (b.distance_km ?? -1) - (a.distance_km ?? -1));
  if (sort === "shortest")
    copy.sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));
  return copy;
}

const PAGE_SIZE = 50;

function RouteTable({
  routes,
  airports,
  addedKeys,
  action,
  labelledBy,
  resetKey,
}: {
  routes: OperationsRoute[];
  airports: Map<string, OperationsAirport>;
  addedKeys?: Set<string>;
  action?: { label: string; onClick: (route: OperationsRoute) => void };
  labelledBy: string;
  // The filter and sort in use. Changing them goes back to the first page;
  // removing one route doesn't, or it would throw the user up the list.
  resetKey: string;
}) {
  const [shown, setShown] = useState(PAGE_SIZE);
  useEffect(() => setShown(PAGE_SIZE), [resetKey]);

  // Pressing a row's button can remove the row. Moving focus to the next
  // row's button first keeps a keyboard user's place in the table.
  function runAction(button: HTMLButtonElement, route: OperationsRoute) {
    const row = button.closest("tr");
    const neighbour = row?.nextElementSibling ?? row?.previousElementSibling;
    neighbour?.querySelector("button")?.focus();
    action?.onClick(route);
  }

  if (routes.length === 0)
    return (
      <p className="ops-muted" role="status">
        No routes match.
      </p>
    );

  return (
    <>
      {/* Focusable so that the arrow keys can scroll it on a narrow screen. */}
      <div className="ops-table-wrap" role="region" aria-labelledby={labelledBy} tabIndex={0}>
        <table className="ops-table" aria-labelledby={labelledBy}>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col" className="ops-num">
                Distance
              </th>
              <th scope="col">Type</th>
              {action && (
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {routes.slice(0, shown).map((r) => (
              <tr key={routeKey(r)}>
                <td title={airports.get(r.departure)?.name ?? undefined}>
                  {airportLabel(airports.get(r.departure), r.departure)}
                </td>
                <td title={airports.get(r.destination)?.name ?? undefined}>
                  {airportLabel(airports.get(r.destination), r.destination)}
                </td>
                <td className="ops-num">
                  {r.distance_km != null ? `${Math.round(r.distance_km).toLocaleString()} km` : "—"}
                </td>
                <td>
                  {r.is_domestic ? "Domestic" : "International"}
                  {addedKeys?.has(routeKey(r)) && <span className="ops-tag-new">new</span>}
                </td>
                {action && (
                  <td>
                    <button
                      type="button"
                      className="ops-small-button"
                      onClick={(e) => runAction(e.currentTarget, r)}
                    >
                      {action.label}
                      <span className="visually-hidden">
                        {" "}
                        {r.departure} to {r.destination}
                      </span>
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ops-muted">
        <span role="status">
          Showing {Math.min(shown, routes.length).toLocaleString()} of {routes.length.toLocaleString()}
        </span>
        {shown < routes.length && (
          <>
            {" "}
            ·{" "}
            <button type="button" className="ops-link-button" onClick={() => setShown(shown + PAGE_SIZE)}>
              Show {Math.min(PAGE_SIZE, routes.length - shown)} more
            </button>
          </>
        )}
      </p>
    </>
  );
}

// --- Explore ------------------------------------------------------------------

function ExploreRoutes({
  network,
  edits,
  takeFocus,
}: {
  network: OperationsNetwork;
  edits: RouteEdits;
  takeFocus: boolean;
}) {
  const airports = useAirportIndex(network);
  const routes = useMemo(() => applyEdits(network.routes, edits), [network, edits]);
  const addedKeys = useMemo(() => new Set(edits.added.map(routeKey)), [edits]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("longest");

  const stats = useMemo(() => {
    const counts = new Map<string, number>();
    let domestic = 0;
    let distSum = 0;
    let distN = 0;
    for (const r of routes) {
      counts.set(r.departure, (counts.get(r.departure) ?? 0) + 1);
      counts.set(r.destination, (counts.get(r.destination) ?? 0) + 1);
      if (r.is_domestic) domestic += 1;
      if (r.distance_km != null) {
        distSum += r.distance_km;
        distN += 1;
      }
    }
    const hubs = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
    return {
      airportCount: counts.size,
      domesticShare: routes.length ? domestic / routes.length : 0,
      avgKm: distN ? distSum / distN : null,
      hubs,
    };
  }, [routes]);

  const visible = useMemo(
    () => sortRoutes(routes.filter((r) => matchesQuery(r, query, airports)), sort),
    [routes, query, sort, airports],
  );

  return (
    <section>
      <StepHeading takeFocus={takeFocus}>Explore routes · {network.airline.name}</StepHeading>
      {editCount(edits) > 0 && (
        <p className="ops-note">
          Includes your {editCount(edits)} edit{editCount(edits) === 1 ? "" : "s"} from this session.
        </p>
      )}

      <div className="ops-stats">
        <Stat label="Routes" value={routes.length.toLocaleString()} />
        <Stat label="Airports" value={stats.airportCount.toLocaleString()} />
        <Stat label="Domestic" value={`${Math.round(stats.domesticShare * 100)}%`} />
        <Stat
          label="Avg distance"
          value={stats.avgKm != null ? `${Math.round(stats.avgKm).toLocaleString()} km` : "—"}
        />
      </div>

      <h3>Busiest airports</h3>
      <ol className="ops-hub-list">
        {stats.hubs.map(([iata, n]) => (
          <li key={iata}>
            <button type="button" className="ops-link-button" onClick={() => setQuery(iata)}>
              {airportLabel(airports.get(iata), iata)}
            </button>{" "}
            <span className="ops-muted">{n} routes</span>
          </li>
        ))}
      </ol>

      <h3 id="ops-all-routes">All routes</h3>
      <RouteControls query={query} onQuery={setQuery} sort={sort} onSort={setSort} />
      <RouteTable
        routes={visible}
        airports={airports}
        addedKeys={addedKeys}
        labelledBy="ops-all-routes"
        resetKey={`${sort}|${query}`}
      />
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="ops-stat">
      <span className="ops-stat-value">{value}</span>
      <span className="ops-stat-label">{label}</span>
    </div>
  );
}

function RouteControls({
  query,
  onQuery,
  sort,
  onSort,
}: {
  query: string;
  onQuery: (q: string) => void;
  sort: SortKey;
  onSort: (s: SortKey) => void;
}) {
  return (
    <div className="ops-controls">
      <input
        type="search"
        placeholder="Filter by airport code, city or country"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        aria-label="Filter routes"
      />
      <select value={sort} onChange={(e) => onSort(e.target.value as SortKey)} aria-label="Sort routes">
        <option value="longest">Longest first</option>
        <option value="shortest">Shortest first</option>
        <option value="az">A–Z</option>
      </select>
    </div>
  );
}

// --- Edit ---------------------------------------------------------------------

function EditRoutes({
  network,
  edits,
  onChange,
  takeFocus,
}: {
  network: OperationsNetwork;
  edits: RouteEdits;
  onChange: (next: RouteEdits) => void;
  takeFocus: boolean;
}) {
  const airports = useAirportIndex(network);
  const routes = useMemo(() => applyEdits(network.routes, edits), [network, edits]);
  const routeKeys = useMemo(() => new Set(routes.map(routeKey)), [routes]);
  const addedKeys = useMemo(() => new Set(edits.added.map(routeKey)), [edits]);
  const publishedByKey = useMemo(
    () => new Map(network.routes.map((r) => [routeKey(r), r])),
    [network],
  );

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("az");
  // What the last edit did, for the live region below: the visible result is
  // a row appearing or vanishing somewhere else on the page.
  const [message, setMessage] = useState("");
  const changesHeading = useRef<HTMLHeadingElement>(null);

  const visible = useMemo(
    () => sortRoutes(routes.filter((r) => matchesQuery(r, query, airports)), sort),
    [routes, query, sort, airports],
  );

  function addRoute(e: FormEvent) {
    e.preventDefault();
    const dep = airports.get(from.trim().toUpperCase());
    const dst = airports.get(to.trim().toUpperCase());
    if (!dep || !dst) {
      setError(`Both ends must be airports ${network.airline.name} already serves.`);
      return;
    }
    if (dep.iata === dst.iata) {
      setError("A route needs two different airports.");
      return;
    }
    const key = routeKey({ departure: dep.iata, destination: dst.iata });
    if (routeKeys.has(key)) {
      setError(`${dep.iata} → ${dst.iata} is already in the network.`);
      return;
    }
    setError(null);
    // Re-adding a route the user removed restores the published one.
    if (edits.removed.includes(key)) {
      onChange({ ...edits, removed: edits.removed.filter((k) => k !== key) });
    } else {
      onChange({ ...edits, added: [...edits.added, buildRoute(dep, dst)] });
    }
    setMessage(`Added ${dep.iata} to ${dst.iata}.`);
    setFrom("");
    setTo("");
  }

  function removeRoute(route: OperationsRoute) {
    const key = routeKey(route);
    if (addedKeys.has(key)) {
      onChange({ ...edits, added: edits.added.filter((r) => routeKey(r) !== key) });
    } else {
      onChange({ ...edits, removed: [...edits.removed, key] });
    }
    setMessage(`Removed ${route.departure} to ${route.destination}.`);
  }

  function restoreRoute(key: string) {
    onChange({ ...edits, removed: edits.removed.filter((k) => k !== key) });
    setMessage(`Restored ${key.replace("-", " to ")}.`);
    // The pressed button is about to disappear with its line.
    changesHeading.current?.focus();
  }

  const n = editCount(edits);

  return (
    <section>
      <StepHeading takeFocus={takeFocus}>Edit routes · {network.airline.name}</StepHeading>
      <p className="ops-muted">
        Edits live in this browser tab only. They survive a reload, and disappear when you close the tab.
      </p>

      <form className="ops-add-form" onSubmit={addRoute}>
        <h3>Add a route</h3>
        <datalist id="ops-airports">
          {network.airports.map((a) => (
            <option key={a.iata} value={a.iata}>
              {airportLabel(a, a.iata)}
            </option>
          ))}
        </datalist>
        <div className="ops-controls">
          <input
            list="ops-airports"
            placeholder="From (e.g. ORD)"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="Departure airport"
            aria-invalid={error !== null}
            aria-describedby={error ? "ops-add-error" : undefined}
          />
          <input
            list="ops-airports"
            placeholder="To (e.g. DEN)"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="Destination airport"
            aria-invalid={error !== null}
            aria-describedby={error ? "ops-add-error" : undefined}
          />
          <button type="submit" className="ops-small-button">
            Add
          </button>
        </div>
        {error && (
          <p id="ops-add-error" className="ops-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <p className="visually-hidden" role="status">
        {message}
      </p>

      <h3 ref={changesHeading} tabIndex={-1}>
        Your changes {n > 0 && <span className="ops-muted">({n})</span>}
      </h3>
      {n === 0 ? (
        <p className="ops-muted">No changes yet.</p>
      ) : (
        <>
          <ul className="ops-change-list">
            {edits.added.map((r) => (
              <li key={`add-${routeKey(r)}`}>
                <span className="ops-change-add">+ added</span> {r.departure} → {r.destination}
                {r.distance_km != null && (
                  <span className="ops-muted"> · {Math.round(r.distance_km).toLocaleString()} km</span>
                )}{" "}
                <button
                  type="button"
                  className="ops-link-button"
                  onClick={() => {
                    removeRoute(r);
                    changesHeading.current?.focus();
                  }}
                >
                  undo
                  <span className="visually-hidden">
                    {" "}
                    adding {r.departure} to {r.destination}
                  </span>
                </button>
              </li>
            ))}
            {edits.removed.map((key) => {
              const r = publishedByKey.get(key);
              return (
                <li key={`rm-${key}`}>
                  <span className="ops-change-remove">− removed</span>{" "}
                  {r ? `${r.departure} → ${r.destination}` : key}{" "}
                  <button type="button" className="ops-link-button" onClick={() => restoreRoute(key)}>
                    restore<span className="visually-hidden"> {key.replace("-", " to ")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="ops-small-button"
            onClick={() => {
              onChange(EMPTY_EDITS);
              setMessage("Discarded all changes.");
              changesHeading.current?.focus();
            }}
          >
            Discard all changes
          </button>
        </>
      )}

      <h3 id="ops-current-routes">Current routes</h3>
      <RouteControls query={query} onQuery={setQuery} sort={sort} onSort={setSort} />
      <RouteTable
        routes={visible}
        airports={airports}
        addedKeys={addedKeys}
        action={{ label: "Remove", onClick: removeRoute }}
        labelledBy="ops-current-routes"
        resetKey={`${sort}|${query}`}
      />
    </section>
  );
}
