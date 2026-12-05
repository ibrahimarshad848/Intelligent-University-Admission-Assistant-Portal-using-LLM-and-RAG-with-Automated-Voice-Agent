import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import StudentDashboard from "./pages/student/StudentDashboard";
import CheckEligibility from "./pages/student/CheckEligibility";
import ExplorePrograms from "./pages/student/ExplorePrograms";
import FeeStructure from "./pages/student/FeeStructure";
import AdmissionDeadlines from "./pages/student/AdmissionDeadlines";
import Scholarships from "./pages/student/Scholarships";
import RequiredDocuments from "./pages/student/RequiredDocuments";
import AiChat from "./pages/student/AiChat";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Applications from "./pages/admin/Applications";
import CommunicationLogs from "./pages/admin/CommunicationLogs";
import AutomatedCalls from "./pages/admin/AutomatedCalls";
import RAGDataSources from "./pages/admin/RAGDataSources";
import AIManagement from "./pages/admin/AIManagement";
import AdminSettings from "./pages/admin/AdminSettings";
import NatureParallax from "./pages/NatureParallax";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/eligibility" element={<CheckEligibility />} />
        <Route path="/student/programs" element={<ExplorePrograms />} />
        <Route path="/student/fees" element={<FeeStructure />} />
        <Route path="/student/deadlines" element={<AdmissionDeadlines />} />
        <Route path="/student/scholarships" element={<Scholarships />} />
        <Route path="/student/documents" element={<RequiredDocuments />} />
        <Route path="/student/chat" element={<AiChat />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/applications" element={<Applications />} />
        <Route path="/admin/communication" element={<CommunicationLogs />} />
        <Route path="/admin/calls" element={<AutomatedCalls />} />
        <Route path="/admin/rag" element={<RAGDataSources />} />
        <Route path="/admin/ai" element={<AIManagement />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="/nature" element={<NatureParallax />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
