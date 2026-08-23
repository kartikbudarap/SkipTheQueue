import { useCallback, useEffect, useRef, useState } from "react";

export default function useToast(defaultDuration = 3000) {
  const [notification, setNotification] = useState(null);
  const timeoutRef = useRef(null);

  const clearToast = useCallback(() => {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
    setNotification(null);
  }, []);

  const showToast = useCallback(
    (message, type = "success", duration = defaultDuration) => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      setNotification({ message, type });
      timeoutRef.current = window.setTimeout(() => {
        timeoutRef.current = null;
        setNotification(null);
      }, duration);
    },
    [defaultDuration],
  );

  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  return { notification, showToast, clearToast };
}
