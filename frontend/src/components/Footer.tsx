import { Link } from "react-router";

export default function Footer() {
  return (
    <footer className="footer">
      <span>© 2026 IES Classics LLC</span>
      <nav aria-label="Legal">
        <ul className="footer-links">
          <li>
            <Link to="/terms">Terms of Service</Link>
          </li>
          <li>
            <Link to="/privacy">Privacy Policy</Link>
          </li>
          <li>
            <Link to="/about">Data credits</Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
