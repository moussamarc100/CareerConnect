import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginPage from "./LoginPage";
import RegistrationPage from "./RegistrationPage";
import RecruiterLoginPage from "./RecruiterLoginPage";
import RecruiterRegistration from "./RecruiterRegistration";

import ProfileManagement from "./ProfileManagement";
import RecruiterProfileManagement from "./RecruiterProfileManagement";
import JobSearchPage from "./JobSearchPage";
import SavedJobsPage from "./SavedJobsPage";
import ApplicationsDashboard from "./ApplicationsDashboard";
import JobForm from "./JobForm";
import RecruiterJobsList from "./RecruiterJobsList";
import JobApplicants from "./JobApplicants";
import CandidateDetail from "./CandidateDetail";
import JobDetails from "./JobDetails";
import RecommendedJobs from "./RecommendedJobs";


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<RegistrationPage />} />
        <Route path="/recruiter/login" element={<RecruiterLoginPage />} />
        <Route path="/recruiter/register" element={<RecruiterRegistration />} />

        <Route path="/profile" element={<ProfileManagement />} />
        <Route path="/recruiter/profile" element={<RecruiterProfileManagement />} />
        <Route path="/jobs" element={<JobSearchPage />} />
        <Route path="/recommended" element={<RecommendedJobs />} />
        <Route path="/saved-jobs" element={<SavedJobsPage />} />
        <Route path="/applications" element={<ApplicationsDashboard />} />
        <Route path="/jobs/:id" element={<JobDetails />} />


        <Route path="/recruiter/jobs" element={<RecruiterJobsList />} />
        <Route path="/recruiter/jobs/new" element={<JobForm />} />
        <Route path="/recruiter/jobs/:id/edit" element={<JobForm />} />
        <Route path="/recruiter/jobs/:id/applicants" element={<JobApplicants />} />
        <Route path="/recruiter/jobs/:id/applicants/:applicationId" element={<CandidateDetail />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;