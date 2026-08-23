import Analytics from "./analytics/Analytics";
import MenuManagement from "./menu/MenuManagement";
import Reports from "./reports/Reports";
import RestaurantSettings from "./settings/RestaurantSettings";

export default function AdminDashboardContent({
  activeTab,
  data,
  actions,
  restaurant,
}) {
  if (activeTab === "dashboard" || activeTab === "analytics") {
    return (
      <Analytics
        orders={data.orders}
        totalRevenue={data.totalRevenue}
        refreshData={actions.refreshData}
        loading={data.loading}
        analytics={data.analytics}
        loadAnalytics={actions.loadAnalytics}
        detailed={activeTab === "analytics"}
      />
    );
  }
  if (activeTab === "menu") {
    return (
      <MenuManagement
        foodItems={data.foodItems}
        addFoodItem={actions.addFoodItem}
        updateFoodItem={actions.updateFoodItem}
        deleteFoodItem={actions.deleteFoodItem}
        refreshData={actions.refreshData}
        loading={data.loading}
        showToast={actions.showToast}
      />
    );
  }
  if (activeTab === "reports") return <Reports orders={data.orders} />;
  if (activeTab === "settings")
    return (
      <RestaurantSettings
        restaurantInfo={restaurant.info}
        setRestaurantInfo={restaurant.setInfo}
        showToast={actions.showToast}
      />
    );
  return null;
}
