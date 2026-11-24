import {
  Briefcase,
  Layers,
  LayoutDashboard,
  Palette,
  Users,
} from "lucide-react";
import { PERMISSIONS } from "../../utils/roles";

/**
 * Navigation is data, filtered by permission: a new admin screen is one entry
 * here plus one route in App.jsx.
 */
export const ADMIN_NAV = [
  {
    to: "/admin",
    end: true,
    label: "Overview",
    icon: LayoutDashboard,
    permission: PERMISSIONS.ADMIN_CONSOLE,
  },
  {
    to: "/admin/templates",
    label: "Templates",
    icon: Palette,
    permission: PERMISSIONS.MANAGE_TEMPLATES,
  },
  {
    to: "/admin/domains",
    label: "Domains & skills",
    icon: Layers,
    permission: PERMISSIONS.MANAGE_DOMAINS,
  },
  {
    to: "/admin/jobs",
    label: "Job circulars",
    icon: Briefcase,
    permission: PERMISSIONS.MANAGE_JOBS,
  },
  {
    to: "/admin/users",
    label: "Users",
    icon: Users,
    permission: PERMISSIONS.MANAGE_USERS,
  },
];
