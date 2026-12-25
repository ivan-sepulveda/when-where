// Data + session state for /operations-research (OperationsResearch.tsx).
//
// NOTHING HERE IS PERSISTED SERVER-SIDE. The backend only serves the
// read-only route network (/api/operations/...). Everything the user does --
// which airline they picked, which view they're on, the routes they've added
// or removed -- lives in sessionStorage: it survives a reload or a trip to
// another page in the same tab, and disappears when the tab closes. That is
// the "working cache" the page is meant to have, not a save feature.
import { useEffect, useState } from "react";
import { API_BASE_URL } from "./apiBaseUrl";

export interface OperationsAirline {
  code: string;
  name: string;
  rank: number;
  route_count: number;
  airport_count: number;
  domestic_route_count: number;
}

export interface OperationsAirport {
  iata: string;
  name: string | null;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  route_count: number;
}

export interface OperationsRoute {
  departure: string;
  destination: string;
  distance_km: number | null;
  is_domestic: boolean;
}

export interface OperationsNetwork {
  airline: OperationsAirline;
  airports: OperationsAirport[];
  routes: OperationsRoute[];
}

// --- Session state ----------------------------------------------------------

export type OperationsView = "menu" | "explore" | "edit";

// Edits are stored as a diff against the published network rather than as a
// full copy of it: a few hundred bytes instead of ~250KB per airline, and the
// published data can change underneath without the session going stale.
export interface RouteEdits {
  removed: string[]; // routeKey()s
  added: OperationsRoute[];
}

export interface OperationsSession {
  airlineCode: string | null;
  view: OperationsView;
  edits: Record<string, RouteEdits>;
}

// Bump the version suffix if the shape above changes; an old session is then
// ignored instead of half-parsed.
const SESSION_KEY = "when-where:operations-session:v1";

export const EMPTY_SESSION: OperationsSession = { airlineCode: null, view: "menu", edits: {} };
export const EMPTY_EDITS: RouteEdits = { removed: [], added: [] };

export function loadSession(): OperationsSession {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return EMPTY_SESSION;
    const parsed = JSON.parse(raw) as Partial<OperationsSession>;
    return {
      airlineCode: typeof parsed.airlineCode === "string" ? parsed.airlineCode : null,
      view: parsed.view === "explore" || parsed.view === "edit" ? parsed.view : "menu",
      edits: parsed.edits && typeof parsed.edits === "object" ? parsed.edits : {},
    };
  } catch {
    // Private mode, blocked storage, or a corrupt value: start fresh.
    return EMPTY_SESSION;
  }
}

export function saveSession(session: OperationsSession): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Storage unavailable -- the page still works, it just won't survive a reload.
  }
}

// --- Route helpers ----------------------------------------------------------

export function routeKey(route: Pick<OperationsRoute, "departure" | "destination">): string {
  return `${route.departure}-${route.destination}`;
}

// The network the user is currently working with: published routes, minus
// the ones they removed, plus the ones they added. Explore and Edit both read
// this, so exploring after editing shows the edited network.
export function applyEdits(routes: OperationsRoute[], edits: RouteEdits): OperationsRoute[] {
  const removed = new Set(edits.removed);
  const kept = routes.filter((r) => !removed.has(routeKey(r)));
  return [...kept, ...edits.added];
}

export function editCount(edits: RouteEdits | undefined): number {
  return edits ? edits.removed.length + edits.added.length : 0;
}

// Great-circle distance, for routes the user adds (published routes already
// carry distance_km from the data pipeline).
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export function buildRoute(dep: OperationsAirport, dst: OperationsAirport): OperationsRoute {
  const distance =
    dep.lat != null && dep.lng != null && dst.lat != null && dst.lng != null
      ? haversineKm(dep.lat, dep.lng, dst.lat, dst.lng)
      : null;
  return {
    departure: dep.iata,
    destination: dst.iata,
    distance_km: distance,
    // Unknown country on either end -> not domestic, rather than guessing.
    is_domestic: dep.country != null && dep.country === dst.country,
  };
}

export function airportLabel(a: OperationsAirport | undefined, iata: string): string {
  if (!a || !a.city) return iata;
  return `${iata} · ${a.city}${a.country ? `, ${a.country}` : ""}`;
}

// --- Fetching ---------------------------------------------------------------

type Loadable<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

let airlinesCache: Promise<{ available: boolean; airlines: OperationsAirline[] }> | null = null;
// One fetch per airline per page load: flipping between Explore and Edit, or
// between airlines, never refetches.
const networkCache = new Map<string, Promise<OperationsNetwork>>();

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

export function useOperationsAirlines(): Loadable<{ available: boolean; airlines: OperationsAirline[] }> {
  const [state, setState] = useState<Loadable<{ available: boolean; airlines: OperationsAirline[] }>>({
    status: "loading",
  });
  useEffect(() => {
    let cancelled = false;
    airlinesCache ??= getJson(`${API_BASE_URL}/api/operations/airlines`);
    airlinesCache
      .then((data) => !cancelled && setState({ status: "ready", data }))
      .catch((e: Error) => {
        airlinesCache = null; // let a remount retry
        if (!cancelled) setState({ status: "error", message: e.message });
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

export function useOperationsNetwork(code: string | null): Loadable<OperationsNetwork> | null {
  const [state, setState] = useState<Loadable<OperationsNetwork>>({ status: "loading" });
  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    setState({ status: "loading" });
    let promise = networkCache.get(code);
    if (!promise) {
      promise = getJson<OperationsNetwork>(`${API_BASE_URL}/api/operations/airlines/${code}/routes`);
      networkCache.set(code, promise);
    }
    promise
      .then((data) => !cancelled && setState({ status: "ready", data }))
      .catch((e: Error) => {
        networkCache.delete(code);
        if (!cancelled) setState({ status: "error", message: e.message });
      });
    return () => {
      cancelled = true;
    };
  }, [code]);
  return code ? state : null;
}
