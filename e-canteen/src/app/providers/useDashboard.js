import { useContext } from "react";
import DashboardContext from "./DashboardContext";

export default function useDashboard() {
  const dashboard = useContext(DashboardContext);

  if (!dashboard) {
    throw new Error("useDashboard must be used inside DashboardProvider");
  }

  return dashboard;
}
