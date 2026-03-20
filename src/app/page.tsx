import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import ThemeProvider from "@/components/landing/ThemeProvider";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import SocialProof from "@/components/landing/SocialProof";
import Features from "@/components/landing/Features";
import HowItWorks from "@/components/landing/HowItWorks";
import Pricing from "@/components/landing/Pricing";
import Comparison from "@/components/landing/Comparison";
import FAQ from "@/components/landing/FAQ";
import CTAFinal from "@/components/landing/CTAFinal";
import Footer from "@/components/landing/Footer";

export default async function Home() {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <ThemeProvider>
      <Navbar />
      <main>
        <Hero />
        <SocialProof />
        <Features />
        <HowItWorks />
        <Pricing />
        <Comparison />
        <FAQ />
        <CTAFinal />
      </main>
      <Footer />
    </ThemeProvider>
  );
}
