import type { AnchorHTMLAttributes } from "react";
// Full document navigation uses the versioned offline HTML shell. It avoids
// caching Next RSC requests or mixing responses from different app builds.
export function AppLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} />;
}
