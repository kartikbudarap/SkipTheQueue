import { useMemo, useState } from "react";
import { ShoppingBag, Users } from "lucide-react";
import useDashboard from "../../app/providers/useDashboard";
import DashboardLayout from "../../shared/components/layout/DashboardLayout";
import useToast from "../../shared/hooks/useToast";
import { getCurrentUser } from "../../shared/lib/authStorage";
import SellerDashboardContent from "./components/SellerDashboardContent";

function readSellerProfile() {
  const user = getCurrentUser() || {};

  return {
    name: user.fullname || user.name || user.email?.split("@")[0] || "Seller",
    email: user.email || "seller@restaurant.com",
    phone: user.phone || "",
    address: user.address || "",
    shiftTiming: user.shiftTiming || "",
    experience: user.experience || "",
    specialization: user.specialization || "",
  };
}

export default function SellerDashboard({ onLogout }) {
  const dashboard = useDashboard();
  const [activeTab, setActiveTab] = useState("orders");
  const [sellerProfile, setSellerProfile] = useState(readSellerProfile);
  const toast = useToast();

  const updateOrderStatus = async (orderId, status) => {
    try {
      await dashboard.updateOrderStatus(orderId, status);
      toast.showToast(`Order marked as ${status}`);
    } catch (error) {
      toast.showToast(
        `Failed to update order status: ${error.message}`,
        "error",
      );
    }
  };

  const verifyPickup = async (orderId, credential) => {
    try {
      const order = await dashboard.verifyPickup(orderId, credential);
      toast.showToast("Pickup verified. Order completed.");
      return order;
    } catch (error) {
      toast.showToast(error.message || "Pickup verification failed", "error");
      throw error;
    }
  };

  const reissuePickupPass = async (orderId) => {
    const result = await dashboard.reissuePickupPass(orderId);
    toast.showToast("A fresh pickup pass has been issued.");
    return result;
  };

  const refreshData = async () => {
    try {
      await dashboard.loadOrders();
      toast.showToast("Orders refreshed successfully!");
    } catch {
      toast.showToast("Failed to refresh orders", "error");
    }
  };

  const navItems = useMemo(() => {
    const pendingOrders = dashboard.orders.filter(
      (order) => order.status === "pending",
    ).length;

    return [
      {
        id: "orders",
        label: "Order Management",
        icon: ShoppingBag,
        notification: pendingOrders,
      },
      { id: "profile", label: "My Profile", icon: Users },
    ];
  }, [dashboard.orders]);

  const headerNotifications = useMemo(() => {
    const pending = dashboard.orders.filter(
      (order) => order.status === "pending",
    ).length;
    const ready = dashboard.orders.filter(
      (order) => order.status === "ready",
    ).length;
    return [
      pending > 0 && {
        id: "new-orders",
        title: "New kitchen orders",
        message: `${pending} orders are waiting to be accepted.`,
        tab: "orders",
      },
      ready > 0 && {
        id: "pickup-ready",
        title: "Pickup queue",
        message: `${ready} ready orders are waiting for verification.`,
        tab: "orders",
      },
    ].filter(Boolean);
  }, [dashboard.orders]);

  return (
    <DashboardLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      navItems={navItems}
      userProfile={sellerProfile}
      onLogout={onLogout}
      role="seller"
      notifications={headerNotifications}
      notification={toast.notification}
      onDismissNotification={toast.clearToast}
    >
      <SellerDashboardContent
        activeTab={activeTab}
        orders={dashboard.orders}
        profile={{ value: sellerProfile, setValue: setSellerProfile }}
        realtimeConnected={dashboard.realtimeConnected}
        actions={{
          updateOrderStatus,
          verifyPickup,
          reissuePickupPass,
          refreshData,
        }}
      />
    </DashboardLayout>
  );
}
