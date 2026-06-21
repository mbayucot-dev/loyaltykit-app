import type { Metadata } from "next";

// Server wrapper sets the title; the client body holds the interactive UI.
export const metadata: Metadata = { title: "Campaigns" };

export { default } from "./campaigns-client";
