import { FaBriefcase, FaChartPie, FaLayerGroup, FaPalette, FaUsers } from "react-icons/fa";
import { PERMISSIONS } from "../../utils/roles";

/**
 * Navigation is data, filtered by permission: a new admin screen is one entry
 * here plus one route in App.jsx.
 */
export const ADMIN_NAV = [
  { to: "/admin", end: true, label: "Overview", icon: FaChartPie, permission: PERMISSIONS.ADMIN_CONSOLE },
  { to: "/admin/templates", label: "Templates", icon: FaPalette, permission: PERMISSIONS.MANAGE_TEMPLATES },
  { to: "/admin/domains", label: "Domains & skills", icon: FaLayerGroup, permission: PERMISSIONS.MANAGE_DOMAINS },
  { to: "/admin/jobs", label: "Job circulars", icon: FaBriefcase, permission: PERMISSIONS.MANAGE_JOBS },
  { to: "/admin/users", label: "Users", icon: FaUsers, permission: PERMISSIONS.MANAGE_USERS },
];

