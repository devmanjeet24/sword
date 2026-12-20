"use client";

// Gives client components (navbar, cart, buttons) the store data loaded on the server.
import { createContext, useContext } from "react";
import { emptySite, type SiteData } from "./site";

const SiteContext = createContext<SiteData>(emptySite);

export const SiteProvider = ({ site, children }: { site: SiteData; children: React.ReactNode }) => (
  <SiteContext.Provider value={site}>{children}</SiteContext.Provider>
);

export const useSite = () => useContext(SiteContext);
