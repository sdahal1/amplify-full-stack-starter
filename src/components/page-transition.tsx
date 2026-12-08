import { ViewTransition } from "react";

// How a whole page enters and leaves, based on the link that was followed:
// - nav-lateral: switching tabs (Overview and Transactions). A quick crossfade.
// - nav-forward / nav-back: going deeper or coming back. A short slide.
// Anything else (a refresh, data loading) doesn't animate the page.
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ "nav-lateral": "fade-in", "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      exit={{ "nav-lateral": "fade-out", "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
