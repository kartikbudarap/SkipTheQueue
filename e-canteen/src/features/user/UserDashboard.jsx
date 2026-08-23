import { useMemo, useState } from "react";
import { Menu as MenuIcon, Package, User } from "lucide-react";
import useDashboard from "../../app/providers/useDashboard";
import DashboardLayout from "../../shared/components/layout/DashboardLayout";
import useToast from "../../shared/hooks/useToast";
import RazorpayDemoPayment from "../checkout/components/RazorpayDemoPayment";
import UserDashboardContent from "./components/UserDashboardContent";
import useCart from "./hooks/useCart";
import useUserProfile from "./hooks/useUserProfile";

const navItems = [
  { id: "menu", label: "Menu", icon: MenuIcon },
  { id: "orders", label: "My Orders", icon: Package },
  { id: "profile", label: "Profile", icon: User },
];

export default function UserDashboard({ onLogout }) {
  const {
    foodItems,
    orders,
    loadOrders,
    refreshDashboard,
    getPickupPass,
    loading,
    error,
  } = useDashboard();
  const [activeTab, setActiveTab] = useState("menu");
  const [checkout, setCheckout] = useState(null);
  const toast = useToast(2500);
  const cartState = useCart(foodItems, toast.showToast);
  const profileState = useUserProfile(toast.showToast);

  const refreshData = async () => {
    try {
      await refreshDashboard();
      toast.showToast("Data refreshed successfully");
    } catch {
      toast.showToast("Failed to refresh data", "error");
    }
  };

  const placeOrder = () => {
    if (!cartState.cart.length)
      return toast.showToast("Your cart is empty", "error");
    if (cartState.total < 50)
      return toast.showToast("Minimum order amount is ₹50", "error");
    if (!profileState.profile.phone || !profileState.profile.address) {
      toast.showToast(
        "Complete your phone and address before ordering",
        "error",
      );
      setActiveTab("profile");
      return;
    }
    if (cartState.cart.some((item) => !item._id && !item.id)) {
      return toast.showToast(
        "Some cart items are invalid. Please add them again.",
        "error",
      );
    }

    setCheckout({
      items: cartState.cart.map((item) => ({
        foodItem: item._id || item.id,
        quantity: item.qty || 1,
      })),
      total: cartState.total,
      customerName:
        profileState.profile.fullname ||
        profileState.profile.fullName ||
        "Customer",
      customerPhone: profileState.profile.phone,
      deliveryAddress: profileState.profile.address,
      specialInstructions: "",
    });
  };

  const handlePaymentSuccess = () => {
    setCheckout(null);
    cartState.clearCart();
    setActiveTab("orders");
    toast.showToast("Order placed successfully! Payment completed.");
    loadOrders();
  };

  const headerNotifications = useMemo(
    () =>
      [
        orders.some((order) => order.status === "ready") && {
          id: "order-ready",
          title: "Your order is ready",
          message: "Open My Orders to show your QR pickup pass.",
          tab: "orders",
        },
        orders.some((order) => order.status === "preparing") && {
          id: "order-preparing",
          title: "Food is being prepared",
          message: "The kitchen has started preparing your order.",
          tab: "orders",
        },
      ].filter(Boolean),
    [orders],
  );

  return (
    <>
      <DashboardLayout
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        navItems={navItems}
        userProfile={profileState.profile}
        cart={cartState.cart}
        onLogout={onLogout}
        role="user"
        notifications={headerNotifications}
        notification={toast.notification}
        onDismissNotification={toast.clearToast}
      >
        <UserDashboardContent
          activeTab={activeTab}
          data={{ foodItems, orders, cart: cartState.cart, loading, error }}
          actions={{
            addToCart: cartState.addItem,
            updateQty: cartState.updateQuantity,
            removeItem: cartState.removeItem,
            placeOrder,
            refreshData,
            setActiveTab,
            getPickupPass,
          }}
          profile={profileState}
        />
      </DashboardLayout>

      <RazorpayDemoPayment
        isOpen={Boolean(checkout)}
        onClose={() => setCheckout(null)}
        amount={checkout?.total || 0}
        orderData={checkout}
        onSuccess={handlePaymentSuccess}
      />
    </>
  );
}
