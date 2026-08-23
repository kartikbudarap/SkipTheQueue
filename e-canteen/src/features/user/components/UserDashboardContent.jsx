import Menu from "./menu/Menu";
import Cart from "./cart/Cart";
import Orders from "./orders/Orders";
import Profile from "./profile/Profile";

export default function UserDashboardContent({
  activeTab,
  data,
  actions,
  profile,
}) {
  if (activeTab === "menu")
    return (
      <Menu
        foodItems={data.foodItems}
        loading={data.loading}
        error={data.error}
        addToCart={actions.addToCart}
        refreshData={actions.refreshData}
        setActiveTab={actions.setActiveTab}
      />
    );
  if (activeTab === "cart")
    return (
      <Cart
        cart={data.cart}
        foodItems={data.foodItems}
        updateQty={actions.updateQty}
        removeItem={actions.removeItem}
        placeOrder={actions.placeOrder}
        loading={data.loading}
        setActiveTab={actions.setActiveTab}
      />
    );
  if (activeTab === "orders")
    return (
      <Orders
        orders={data.orders}
        loading={data.loading}
        error={data.error}
        refreshData={actions.refreshData}
        setActiveTab={actions.setActiveTab}
        getPickupPass={actions.getPickupPass}
      />
    );
  if (activeTab === "profile")
    return (
      <Profile
        userProfile={profile.profile}
        isEditingProfile={profile.isEditing}
        setIsEditingProfile={profile.setIsEditing}
        handleProfileChange={profile.updateField}
        handleSaveProfile={profile.saveProfile}
        handleAvatarUpload={profile.uploadAvatar}
        loading={profile.saving}
      />
    );
  return null;
}
