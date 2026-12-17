import type { Metadata } from "next";
import ImagePlaceholder from "@/components/site/ImagePlaceholder";
import PageShell from "@/components/site/PageShell";

export const metadata: Metadata = { title: "Our Story" };

export default function OurStory() {
  return (
    <PageShell title="Our Story" intro="Heritage, patience and a hammer.">
      <ImagePlaceholder ratio="16 / 9" variant="charcoal" label="The forge" />
      <h2>Where it begins</h2>
      <p>Every blade starts as a plain bar of steel. It is heated until it glows, folded and hammered into shape, then cooled and tempered so it holds its edge. None of this can be hurried.</p>
      <h2>Why by hand</h2>
      <p>Hand work lets the maker feel the steel and correct it as it goes. The result is a blade with its own balance and character, never an exact copy of another.</p>
      <h2>What we make</h2>
      <p>Wedding swords for the procession, talwars and dhals for tradition, katana-style blades, small kirpans and kataars, and display pieces for the wall.</p>
    </PageShell>
  );
}
