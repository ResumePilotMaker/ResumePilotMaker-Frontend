import "./App.css";
import {
  BrowserRouter,
  HashRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import HotToast from "./components/common/HotToast";
import Navbar from "./components/Navbar";
import Home from "./components/Home";
import Login from "./components/Login";
import Register from "./components/Register";
import Templates from "./components/Templates";
import Editor from "./components/Editor";
import MyResumes from "./components/MyResumes";
import NotFound from "./components/common/NotFound";
import PrintResume from "./components/PrintResume";
import { ResumeProvider } from "./contex/ResumeContex";
import Footer from "./components/Footer";
import Dashboard from "./components/Dashboard";
import CareerAssistant from "./components/CareerAssistant";

// The packaged desktop app is served from file://, where the History API
// resolves app paths against the drive root ("file:///C:/editor/new"). A
// reload or a deep link then lands outside index.html and the app never
// mounts. Hash routing keeps every route inside the page for that case only;
// the web build keeps real, shareable URLs.
const Router = window.location.protocol === "file:" ? HashRouter : BrowserRouter;

// Everything a person navigates: navbar, toasts and the auth bootstrap. The
// print route is deliberately outside this layout - it is captured into a PDF
// by a hidden window and must contain nothing but the resume.
const MainLayout = () => (
  <ResumeProvider>
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <HotToast />
      <Outlet />
    </div>
    <Footer />
  </ResumeProvider>
);

function App() {
  return (
    <Router>
      <Routes>
        {/* Rendered alone: no navbar, no provider, no auth round trip. */}
        <Route path="/print/:id" element={<PrintResume />} />
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/career-assistant" element={<CareerAssistant />} />
          {/* /editor/new?template=<id> starts a fresh resume, /editor/:id
              reopens a saved one. Both render the same component. */}
          <Route path="/editor" element={<Navigate to="/editor/new" replace />} />
          <Route path="/editor/:id" element={<Editor />} />
          <Route path="/my-resumes" element={<MyResumes />} />
          <Route path="/not-found" element={<NotFound />} />
          {/* Must stay last: a leading "/*" would shadow every route above
              it and send all navigation to the not-found page. */}
          <Route path="/*" element={<Navigate to="/not-found" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
