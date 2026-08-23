import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiClient, responseData } from "../../shared/lib/apiClient";
import DashboardContext from "./DashboardContext";
import useOrderRealtime from "./useOrderRealtime";

function calculateRevenue(orders) {
  return orders
    .filter((order) => order.status === "completed")
    .reduce((total, order) => total + Number(order.total || 0), 0);
}

function orderId(order) {
  return order?._id || order?.id;
}

export function DashboardProvider({ children, authToken }) {
  const [foodItems, setFoodItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const loadedToken = useRef(null);

  const applyRealtimeOrder = useCallback((incomingOrder) => {
    const incomingId = orderId(incomingOrder);
    if (!incomingId) return;

    setOrders((currentOrders) => {
      const orderAlreadyExists = currentOrders.some(
        (order) => orderId(order) === incomingId,
      );

      return orderAlreadyExists
        ? currentOrders.map((order) =>
            orderId(order) === incomingId ? incomingOrder : order,
          )
        : [incomingOrder, ...currentOrders];
    });
  }, []);

  const replaceRealtimeOrders = useCallback((incomingOrders) => {
    if (Array.isArray(incomingOrders)) {
      setOrders(incomingOrders);
    }
  }, []);

  const loadFoodItems = useCallback(async () => {
    const response = await apiClient.get("/food-items");
    const items = responseData(response);
    const safeItems = Array.isArray(items) ? items : [];

    setFoodItems(safeItems);
    return safeItems;
  }, []);

  const loadOrders = useCallback(async () => {
    const response = await apiClient.get("/orders");
    const loadedOrders = responseData(response);
    const safeOrders = Array.isArray(loadedOrders) ? loadedOrders : [];

    setOrders(safeOrders);
    return safeOrders;
  }, []);

  const refreshDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      await Promise.all([loadFoodItems(), loadOrders()]);
    } catch (requestError) {
      setError(requestError.message);
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [loadFoodItems, loadOrders]);

  const addFoodItem = useCallback(async (formData) => {
    const response = await apiClient.post("/food-items", formData);
    const newItem = responseData(response);

    setFoodItems((currentItems) => [...currentItems, newItem]);
    return newItem;
  }, []);

  const updateFoodItem = useCallback(async (id, formData) => {
    const response = await apiClient.put(`/food-items/${id}`, formData);
    const updatedItem = responseData(response);

    setFoodItems((currentItems) =>
      currentItems.map((item) => (orderId(item) === id ? updatedItem : item)),
    );
    return updatedItem;
  }, []);

  const deleteFoodItem = useCallback(async (id) => {
    await apiClient.delete(`/food-items/${id}`);
    setFoodItems((currentItems) =>
      currentItems.filter((item) => orderId(item) !== id),
    );
  }, []);

  const updateOrderStatus = useCallback(
    async (id, status) => {
      const response = await apiClient.patch(`/orders/${id}/status`, {
        status,
      });
      const updatedOrder = responseData(response);

      applyRealtimeOrder(updatedOrder);
      return updatedOrder;
    },
    [applyRealtimeOrder],
  );

  const getPickupPass = useCallback(async (id) => {
    const response = await apiClient.get(`/orders/${id}/pickup-pass`);
    return responseData(response);
  }, []);

  const verifyPickup = useCallback(
    async (id, credential) => {
      const value = credential.trim();
      const body = /^\d{6}$/.test(value) ? { pin: value } : { token: value };
      const response = await apiClient.post(
        `/orders/${id}/verify-pickup`,
        body,
      );
      const updatedOrder = responseData(response);

      applyRealtimeOrder(updatedOrder);
      return updatedOrder;
    },
    [applyRealtimeOrder],
  );

  const reissuePickupPass = useCallback(async (id) => {
    const response = await apiClient.post(
      `/orders/${id}/pickup-pass/reissue`,
      {},
    );
    return responseData(response);
  }, []);

  const loadAnalytics = useCallback(async (days = 30) => {
    const response = await apiClient.get(
      `/orders/analytics/overview?days=${days}`,
    );
    const loadedAnalytics = responseData(response);

    setAnalytics(loadedAnalytics);
    return loadedAnalytics;
  }, []);

  const realtimeConnected = useOrderRealtime({
    authToken,
    onSnapshot: replaceRealtimeOrders,
    onOrder: applyRealtimeOrder,
    refreshOrders: loadOrders,
  });

  useEffect(() => {
    if (!authToken) {
      loadedToken.current = null;
      setFoodItems([]);
      setOrders([]);
      setAnalytics(null);
      return;
    }

    if (loadedToken.current === authToken) return;
    loadedToken.current = authToken;

    refreshDashboard().catch(() => {
      loadedToken.current = null;
    });
  }, [authToken, refreshDashboard]);

  const contextValue = useMemo(
    () => ({
      foodItems,
      orders,
      totalRevenue: calculateRevenue(orders),
      analytics,
      loading,
      error,
      realtimeConnected,
      loadFoodItems,
      loadOrders,
      refreshDashboard,
      addFoodItem,
      updateFoodItem,
      deleteFoodItem,
      updateOrderStatus,
      getPickupPass,
      verifyPickup,
      reissuePickupPass,
      loadAnalytics,
    }),
    [
      foodItems,
      orders,
      analytics,
      loading,
      error,
      realtimeConnected,
      loadFoodItems,
      loadOrders,
      refreshDashboard,
      addFoodItem,
      updateFoodItem,
      deleteFoodItem,
      updateOrderStatus,
      getPickupPass,
      verifyPickup,
      reissuePickupPass,
      loadAnalytics,
    ],
  );

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
}
