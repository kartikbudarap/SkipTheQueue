import OrderManagement from "./orders/OrderManagement";
import StaffProfile from "./profile/StaffProfile";

export default function StaffDashboardContent({
  activeTab,
  orders,
  profile,
  actions,
  realtimeConnected,
}) {
  if (activeTab === "orders") {
    return (
      <OrderManagement
        orders={orders}
        updateOrderStatus={actions.updateOrderStatus}
        verifyPickup={actions.verifyPickup}
        reissuePickupPass={actions.reissuePickupPass}
        refreshData={actions.refreshData}
        realtimeConnected={realtimeConnected}
      />
    );
  }
  if (activeTab === "profile")
    return (
      <StaffProfile
        staffProfile={profile.value}
        setStaffProfile={profile.setValue}
        showToast={actions.showToast}
      />
    );
  return null;
}
