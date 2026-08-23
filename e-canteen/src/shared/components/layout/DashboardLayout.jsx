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
    <div className="dashboard-shell min-h-screen flex overflow-hidden">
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

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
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

        <main className="dashboard-surface flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Toast notification={notification} onClose={onDismissNotification} />
          <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-up">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
