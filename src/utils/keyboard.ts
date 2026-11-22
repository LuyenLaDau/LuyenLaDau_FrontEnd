import type { KeyboardEvent } from "react";

/** Give non-native controls the same activation keys as a button. */
export function activateOnKeyboard(event: KeyboardEvent<HTMLElement>, activate: () => void) {
  if (event.target !== event.currentTarget || event.defaultPrevented || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  event.stopPropagation();
  activate();
}
