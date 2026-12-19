import { cookies } from "next/headers";
import { LandingPage } from "@/features/landing/landing-page";
import "@/features/landing/landing.css";
import "@/features/auth/auth.css";

export default async function Home() {
  const hasSessionCookie = (await cookies()).has("cfai.sid");
  return <LandingPage hasSessionCookie={hasSessionCookie} />;
}
