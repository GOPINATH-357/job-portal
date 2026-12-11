import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Jobs from "./pages/Jobs";
import JobDetail from "./pages/JobDetail";
import CompanyPage from "./pages/CompanyPage";
import NotFound from "./pages/NotFound";

import MyApplications from "./pages/candidate/MyApplications";
import CandidateProfile from "./pages/candidate/CandidateProfile";

import RecruiterDashboard from "./pages/recruiter/RecruiterDashboard";
import RecruiterJobs from "./pages/recruiter/RecruiterJobs";
import JobForm from "./pages/recruiter/JobForm";
import JobApplicants from "./pages/recruiter/JobApplicants";
import CompanyProfile from "./pages/recruiter/CompanyProfile";

const Candidate = ({ children }) => <ProtectedRoute role="CANDIDATE">{children}</ProtectedRoute>;
const Recruiter = ({ children }) => <ProtectedRoute role="RECRUITER">{children}</ProtectedRoute>;

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/companies/:id" element={<CompanyPage />} />

          {/* Candidate workflow */}
          <Route path="/candidate/applications" element={<Candidate><MyApplications /></Candidate>} />
          <Route path="/candidate/profile" element={<Candidate><CandidateProfile /></Candidate>} />

          {/* Recruiter workflow */}
          <Route path="/recruiter" element={<Navigate to="/recruiter/dashboard" replace />} />
          <Route path="/recruiter/dashboard" element={<Recruiter><RecruiterDashboard /></Recruiter>} />
          <Route path="/recruiter/jobs" element={<Recruiter><RecruiterJobs /></Recruiter>} />
          <Route path="/recruiter/jobs/new" element={<Recruiter><JobForm /></Recruiter>} />
          <Route path="/recruiter/jobs/:id/edit" element={<Recruiter><JobForm /></Recruiter>} />
          <Route path="/recruiter/jobs/:id/applicants" element={<Recruiter><JobApplicants /></Recruiter>} />
          <Route path="/recruiter/company" element={<Recruiter><CompanyProfile /></Recruiter>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">Hirebase. Built with FastAPI, MySQL and React.</div>
      </footer>
    </>
  );
}
