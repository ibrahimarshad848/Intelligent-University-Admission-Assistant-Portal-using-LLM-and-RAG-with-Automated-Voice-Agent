import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { getSession, type Role } from "./api";

/** Shows the page only to a logged-in user with this role; everyone else goes to the login page. */
export default function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const session = getSession();
  if (!session || session.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}
