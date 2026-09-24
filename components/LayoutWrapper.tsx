"use client";
import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import TruePilotDrawer from "./TruePilotDrawer";

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMarketing = pathname === "/" || pathname === "/login" || pathname === "/signup" || pathname === "/onboarding" || pathname === "/verify-email" || pathname === "/recruiter/onboarding";

  if (isMarketing) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow pt-16">
          {children}
        </main>
        <Footer />
        <TruePilotDrawer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 lg:ml-[80px] w-full min-w-0">
          {children}
        </main>
      </div>
      <div className="lg:ml-[80px]">
        <Footer />
      </div>
      <TruePilotDrawer />
    </div>
  );
}
