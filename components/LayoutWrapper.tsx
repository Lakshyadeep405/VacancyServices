"use client";
import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import TruePilotDrawer from "./TruePilotDrawer";
import FreePromoModal from "./FreePromoModal";

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMarketing = 
    pathname === "/" || 
    pathname === "/login" || 
    pathname === "/signup" || 
    pathname === "/onboarding" || 
    pathname === "/verify-email" || 
    pathname === "/recruiter/onboarding" ||
    pathname === "/pricing" ||
    pathname === "/terms" ||
    pathname === "/privacy" ||
    pathname === "/refund-policy";

  if (isMarketing) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow pt-16">
          {children}
        </main>
        <Footer />
        <TruePilotDrawer />
        <FreePromoModal />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 lg:ml-[80px] w-full min-w-0 pt-14 lg:pt-0 pb-16 lg:pb-0">
          {children}
        </main>
      </div>
      <div className="lg:ml-[80px] pb-16 lg:pb-0">
        <Footer />
      </div>
      <TruePilotDrawer />
      <FreePromoModal />
    </div>
  );
}
