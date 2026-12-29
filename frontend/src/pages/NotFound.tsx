import { Link } from "react-router";
import { usePageTitle } from "../lib/pageTitle";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <main className="page">
      <h1>Page not found</h1>
      <p className="tagline">
        There is no page at this address. <Link to="/">Back to the start page</Link>
      </p>
    </main>
  );
}
