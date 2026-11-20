import { Navigate, useSearchParams } from "react-router-dom";
import { ROUTES } from "../../constants";
import AdminOverviewPage from "./AdminOverviewPage";
import AdminOperationsContent from "./AdminOperationsContent";

type Section = "overview" | "audit" | "mail";

export default function AdminOperationsPage({ section = "overview" }: { section?: Section }) {
  const [params] = useSearchParams();
  if (section === "overview") {
    if (params.get("tab") === "audit") return <Navigate to={ROUTES.ADMIN_AUDIT} replace />;
    if (params.get("tab") === "mail") return <Navigate to={ROUTES.ADMIN_MAIL_JOBS} replace />;
    return <AdminOverviewPage />;
  }
  return <AdminOperationsContent key={section} section={section} />;
}
