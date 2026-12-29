import { useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigationType } from "react-router";
import { PAGE_ANNOUNCER_ID } from "../lib/pageTitle";

export const CONTENT_ID = "content";

// Wraps the routed page. When the path changes, keyboard focus moves here, so
// the next Tab press starts at the new page instead of wherever the clicked
// link used to be. Changing only the query string (a filter or a sort) leaves
// focus on the control being used.
//
// Following a link also starts the new page at its top. Without that, the links
// in the footer open a page already scrolled to its end. Back and forward are
// left alone, because the browser restores their scroll position itself.
export default function RouteFocus({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const contentRef = useRef<HTMLDivElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    contentRef.current?.focus({ preventScroll: true });
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return (
    <>
      <p id={PAGE_ANNOUNCER_ID} className="visually-hidden" aria-live="polite" />
      <div id={CONTENT_ID} ref={contentRef} tabIndex={-1} className="route-content">
        {children}
      </div>
    </>
  );
}
