import { Outlet } from "@tanstack/react-router";
import Footer from "./Footer";
import Header from "./Header";
import MobileNav from "./MobileNav";
import ProfileSetupModal from "./ProfileSetupModal";

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-background pb-16 lg:pb-0">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
      <ProfileSetupModal />
    </div>
  );
}
