import { useState } from "react";
import Toast from "../feedback/Toast";
import Header from "../navigation/Header";
import Sidebar from "../navigation/Sidebar";

export default function DashboardLayout({
  activeTab,
  setActiveTab,
  navItems,
  userProfile,
  cart,
  onLogout,
  role,
  notifications = [],
  notification,
  onDismissNotification,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="dashboard-shell flex min-h-screen overflow-hidden">
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        navItems={navItems}
        userProfile={userProfile}
        cart={cart}
        onLogout={onLogout}
        role={role}
      />

      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          setSidebarOpen={setSidebarOpen}
          activeTab={activeTab}
          navItems={navItems}
          userProfile={userProfile}
          cart={cart}
          setActiveTab={setActiveTab}
          role={role}
          notifications={notifications}
        />

        <main className="dashboard-surface mobile-safe-bottom flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-6 lg:p-8">
          <Toast notification={notification} onClose={onDismissNotification} />
          <div className="mx-auto max-w-7xl space-y-5 animate-fade-in-up sm:space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
