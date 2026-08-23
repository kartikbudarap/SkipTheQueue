import { useCallback, useMemo, useState } from "react";
import { BarChart3, Home, PieChart, Settings, Utensils } from "lucide-react";
import useDashboard from "../../app/providers/useDashboard";
import DashboardLayout from "../../shared/components/layout/DashboardLayout";
import useToast from "../../shared/hooks/useToast";
import AdminDashboardContent from "./components/AdminDashboardContent";

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "menu", label: "Menu Items", icon: Utensils },
  { id: "reports", label: "Reports", icon: PieChart },
  { id: "settings", label: "Settings", icon: Settings },
];

const initialRestaurantInfo = {
  name: "Tasty Bites Restaurant",
  phone: "+91 9876543210",
  email: "info@tastybites.com",
  address: "123 Food Street, Mumbai, Maharashtra 400001",
  openingHours: "9:00 AM - 11:00 PM",
  description: "Serving delicious food since 2010",
};

export default function AdminDashboard({ onLogout }) {
  const {
    foodItems,
    orders,
    totalRevenue,
    analytics,
    loading,
    error,
    addFoodItem,
    updateFoodItem,
    deleteFoodItem,
    refreshDashboard,
    loadAnalytics,
  } = useDashboard();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [restaurantInfo, setRestaurantInfo] = useState(initialRestaurantInfo);
  const { notification, showToast, clearToast } = useToast();

  const refreshData = useCallback(async () => {
    try {
      await refreshDashboard();
      showToast("Data refreshed successfully");
    } catch {
      showToast("Failed to refresh data", "error");
    }
  }, [refreshDashboard, showToast]);

  const headerNotifications = useMemo(() => {
    const pending = orders.filter((order) => order.status === "pending").length;
    const ready = orders.filter((order) => order.status === "ready").length;
    const hidden = foodItems.filter((item) => !item.isAvailable).length;
    return [
      pending > 0 && {
        id: "pending-orders",
        title: "New orders waiting",
        message: `${pending} orders need kitchen attention.`,
        tab: "dashboard",
      },
      ready > 0 && {
        id: "ready-orders",
        title: "Orders ready for pickup",
        message: `${ready} customers can now collect their food.`,
        tab: "dashboard",
      },
      hidden > 0 && {
        id: "hidden-items",
        title: "Menu availability",
        message: `${hidden} menu items are currently hidden.`,
        tab: "menu",
      },
    ].filter(Boolean);
  }, [foodItems, orders]);

  return (
    <DashboardLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      navItems={navItems}
      userProfile={restaurantInfo}
      onLogout={onLogout}
      role="admin"
      notifications={headerNotifications}
      notification={error ? { message: error, type: "error" } : notification}
      onDismissNotification={clearToast}
    >
      <AdminDashboardContent
        activeTab={activeTab}
        data={{ foodItems, orders, totalRevenue, analytics, loading }}
        actions={{
          addFoodItem,
          updateFoodItem,
          deleteFoodItem,
          loadAnalytics,
          refreshData,
          showToast,
        }}
        restaurant={{ info: restaurantInfo, setInfo: setRestaurantInfo }}
      />
    </DashboardLayout>
  );
}
