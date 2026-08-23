import { useCallback, useEffect, useState } from "react";

const CART_KEY = "userCart";
const itemId = (item) => item?._id || item?.id;

function readStoredCart() {
  try {
    const saved = localStorage.getItem(CART_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem(CART_KEY);
    return [];
  }
}

export default function useCart(foodItems, showToast) {
  const [cart, setCart] = useState(readStoredCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!foodItems.length || !cart.length) return;
    const validCart = cart.filter((cartItem) => {
      const match = foodItems.find(
        (foodItem) => itemId(foodItem) === itemId(cartItem),
      );
      return match?.isAvailable;
    });
    if (validCart.length !== cart.length) {
      setCart(validCart);
      showToast("Some unavailable items were removed from your cart.", "error");
    }
  }, [cart, foodItems, showToast]);

  const addItem = useCallback(
    (item) => {
      const id = itemId(item);
      if (!item.isAvailable)
        return showToast(`${item.name} is currently unavailable`, "error");
      if (!id)
        return showToast(
          `Cannot add ${item.name} because its data is invalid`,
          "error",
        );

      setCart((current) => {
        const existing = current.find((entry) => itemId(entry) === id);
        if (existing)
          return current.map((entry) =>
            itemId(entry) === id ? { ...entry, qty: entry.qty + 1 } : entry,
          );
        return [
          ...current,
          {
            _id: id,
            id,
            name: item.name,
            price: item.price,
            category: item.category,
            image: item.image,
            isAvailable: item.isAvailable,
            qty: 1,
          },
        ];
      });
      showToast(`${item.name} added to cart`);
    },
    [showToast],
  );

  const removeItem = useCallback(
    (id) => {
      setCart((current) => current.filter((entry) => itemId(entry) !== id));
      showToast("Item removed from cart");
    },
    [showToast],
  );

  const updateQuantity = useCallback(
    (id, quantity) => {
      if (quantity <= 0) return removeItem(id);
      setCart((current) =>
        current.map((entry) =>
          itemId(entry) === id ? { ...entry, qty: quantity } : entry,
        ),
      );
    },
    [removeItem],
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.qty,
    0,
  );
  return { cart, total, addItem, removeItem, updateQuantity, clearCart };
}
