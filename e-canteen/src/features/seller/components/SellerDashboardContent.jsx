import OrderManagement from "./orders/OrderManagement";
import SellerProfile from "./profile/SellerProfile";

export default function SellerDashboardContent({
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
      <SellerProfile
        sellerProfile={profile.value}
        setSellerProfile={profile.setValue}
        showToast={actions.showToast}
      />
    );
  return null;
}
