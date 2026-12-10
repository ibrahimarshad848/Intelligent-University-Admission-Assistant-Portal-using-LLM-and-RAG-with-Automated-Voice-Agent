import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
const StudentDashboard = lazy(() => import("./pages/student/StudentDashboard"));
const CheckEligibility = lazy(() => import("./pages/student/CheckEligibility"));
const ExplorePrograms = lazy(() => import("./pages/student/ExplorePrograms"));
const FeeStructure = lazy(() => import("./pages/student/FeeStructure"));
const AdmissionDeadlines = lazy(() => import("./pages/student/AdmissionDeadlines"));
const Scholarships = lazy(() => import("./pages/student/Scholarships"));
const RequiredDocuments = lazy(() => import("./pages/student/RequiredDocuments"));
const AiChat = lazy(() => import("./pages/student/AiChat"));
const MyProfile = lazy(() => import("./pages/student/MyProfile"));
const MyApplications = lazy(() => import("./pages/student/MyApplications"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const Applications = lazy(() => import("./pages/admin/Applications"));
const CommunicationLogs = lazy(() => import("./pages/admin/CommunicationLogs"));
const AutomatedCalls = lazy(() => import("./pages/admin/AutomatedCalls"));
const RAGDataSources = lazy(() => import("./pages/admin/RAGDataSources"));
const AIManagement = lazy(() => import("./pages/admin/AIManagement"));
const UniversityData = lazy(() => import("./pages/admin/UniversityData"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const NatureParallax = lazy(() => import("./pages/NatureParallax"));
const AdminMagicLink = lazy(() => import("./pages/AdminMagicLink"));
const SetPassword = lazy(() => import("./pages/SetPassword"));
import RequireRole from "./lib/RequireRole";
import { Loading } from "./components/ui";

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}><Loading /></div>}>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/student/dashboard" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
        <Route path="/student/eligibility" element={<RequireRole role="student"><CheckEligibility /></RequireRole>} />
        <Route path="/student/programs" element={<ExplorePrograms />} />
        <Route path="/student/fees" element={<FeeStructure />} />
        <Route path="/student/deadlines" element={<AdmissionDeadlines />} />
        <Route path="/student/scholarships" element={<Scholarships />} />
        <Route path="/student/documents" element={<RequiredDocuments />} />
        <Route path="/student/profile" element={<RequireRole role="student"><MyProfile /></RequireRole>} />
        <Route path="/student/applications" element={<RequireRole role="student"><MyApplications /></RequireRole>} />
        <Route path="/student/chat" element={<RequireRole role="student"><AiChat /></RequireRole>} />
        <Route path="/admin/magic" element={<AdminMagicLink />} />
        <Route path="/set-password" element={<SetPassword />} />
        <Route path="/admin/dashboard" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
        <Route path="/admin/applications" element={<RequireRole role="admin"><Applications /></RequireRole>} />
        <Route path="/admin/communication" element={<RequireRole role="admin"><CommunicationLogs /></RequireRole>} />
        <Route path="/admin/calls" element={<RequireRole role="admin"><AutomatedCalls /></RequireRole>} />
        <Route path="/admin/rag" element={<RequireRole role="admin"><RAGDataSources /></RequireRole>} />
        <Route path="/admin/ai" element={<RequireRole role="admin"><AIManagement /></RequireRole>} />
        <Route path="/admin/data" element={<RequireRole role="admin"><UniversityData /></RequireRole>} />
        <Route path="/admin/settings" element={<RequireRole role="admin"><AdminSettings /></RequireRole>} />
        <Route path="/nature" element={<NatureParallax />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
