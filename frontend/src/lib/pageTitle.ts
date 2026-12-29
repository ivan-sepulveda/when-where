import { useEffect } from "react";

const SITE_NAME = "when/where";

// The visually hidden live region rendered by components/RouteFocus.tsx.
export const PAGE_ANNOUNCER_ID = "page-announcer";

let lastTitle: string | null = null;

// Sets the browser tab's title, and reads it out to screen reader users.
//
// This is a single-page app, so following a link never loads a new document
// and a screen reader says nothing about it by itself. Writing the new title
// into a live region is the standard replacement for that announcement.
//
// Pass undefined while the page's real name is still loading: the title falls
// back to the site name, and nothing is announced until the name is known.
export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;

    const isFirstPage = lastTitle === null;
    const changed = lastTitle !== (title ?? "");
    lastTitle = title ?? "";
    // The browser announces the first page itself.
    if (!title || isFirstPage || !changed) return;

    const announcer = document.getElementById(PAGE_ANNOUNCER_ID);
    if (announcer) announcer.textContent = title;
  }, [title]);
}
