import type { Metadata } from "next";

// Server wrapper sets the title; the client body holds the sign-in form.
export const metadata: Metadata = { title: "Sign in" };

export { default } from "./login-client";
