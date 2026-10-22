import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginPage from "./LoginPage";
import RegistrationPage from "./RegistrationPage";
import RecruiterLoginPage from "./RecruiterLoginPage";
import RecruiterRegistration from "./RecruiterRegistration";

import ProfileManagement from "./ProfileManagement";
import RecruiterProfileManagement from "./RecruiterProfileManagement";
import JobSearchPage from "./JobSearchPage";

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
      </Routes>
    </BrowserRouter>
  );
}

export default App;