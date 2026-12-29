// Goes inside a link that opens a new tab, so a screen reader user is told
// before following it.
export default function NewTabHint() {
  return <span className="visually-hidden"> (opens in a new tab)</span>;
}
