"use client";

import { useEffect, type RefObject } from "react";

/**
 * After a submit with errors, moves focus to the first field marked aria-invalid, so keyboard and
 * screen-reader users land on what needs fixing (UI/UX Pro Max: errors near the field, focus the first one).
 * Pass a value that changes with every failed submit, or null when there is nothing to show.
 */
export function useFocusFirstError(form: RefObject<HTMLFormElement | null>, failed: unknown) {
  useEffect(() => {
    if (!failed) return;
    const el = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [form, failed]);
}
