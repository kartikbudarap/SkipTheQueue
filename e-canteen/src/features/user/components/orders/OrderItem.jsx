import { Clock } from "lucide-react";
import PickupPass from "./PickupPass";

export default function OrderItem({ order, getPickupPass }) {
  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "ready":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "preparing":
        return "bg-orange-100 text-orange-800 border-orange-200";
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "completed":
        return "Delivered";
      case "ready":
        return "Ready for Pickup";
      case "preparing":
        return "Being Prepared";
      default:
        return "Order Placed";
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-300 hover:shadow-md sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="break-words text-base font-bold text-gray-900 sm:text-lg">
            Order #{order.orderNumber || order._id?.slice(-8).toUpperCase()}
          </p>
          <p className="text-gray-600 text-sm">
            {order.createdAt
              ? new Date(order.createdAt).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Recent order"}
          </p>
        </div>
        <span
          className={`w-fit shrink-0 rounded-full border px-3 py-1 text-xs font-medium sm:text-sm ${getStatusColor(order.status)}`}
        >
          {order.status ? order.status.toUpperCase() : "PENDING"}
        </span>
      </div>

      <div className="mb-4">
        <p className="font-semibold text-gray-900 mb-3">Items Ordered:</p>
        <div className="space-y-3">
          {order.items &&
            order.items.map((item, index) => (
              <div
                key={index}
                className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-lg bg-gray-50 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {item.foodItem?.image && (
                    <img
                      src={item.foodItem.image}
                      alt={item.foodItem.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">
                      {item.foodItem?.name || item.name}
                    </p>
                    <p className="text-gray-600 text-sm">
                      ₹{item.price || item.foodItem?.price} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-gray-900">
                  ₹
                  {(
                    (item.price || item.foodItem?.price) * item.quantity
                  ).toFixed(2)}
                </span>
              </div>
            ))}
        </div>
      </div>

      {order.status === "ready" && getPickupPass && (
        <PickupPass
          orderId={order._id || order.id}
          orderNumber={order.orderNumber || order._id?.slice(-8).toUpperCase()}
          getPickupPass={getPickupPass}
        />
      )}
      <div className="flex flex-col gap-2 border-t border-gray-100 pt-4 min-[390px]:flex-row min-[390px]:items-center min-[390px]:justify-between">
        <span className="text-base font-bold text-orange-500 sm:text-lg">
          Total: ₹{order.total}
        </span>
        <div className="flex items-center gap-2 text-gray-500">
          <Clock className="w-4 h-4" />
          <span className="text-sm">{getStatusText(order.status)}</span>
        </div>
      </div>
    </div>
  );
}
