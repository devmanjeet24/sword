import { cacheLife } from "next/cache";

// The year is computed once and cached (refreshed daily), which keeps pages
// prerenderable while the copyright line still rolls over every January.
export default async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
