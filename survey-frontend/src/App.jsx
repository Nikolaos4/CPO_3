// survey-frontend/src/App.jsx
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout.jsx";
import SurveyLayout from "./components/layout/SurveyLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminRoute from "./components/AdminRoute.jsx";

// Ленивая загрузка страниц (Code Splitting)
const CatalogPage = lazy(() => import("./pages/CatalogPage.jsx"));
const CompletedPage = lazy(() => import("./pages/CompletedPage.jsx"));
const CreatedPage = lazy(() => import("./pages/CreatedPage.jsx"));
const CreateSurveyPage = lazy(() => import("./pages/CreateSurveyPage.jsx"));
const SurveyPage = lazy(() => import("./pages/SurveyPage.jsx"));
const LoginPage = lazy(() => import("./pages/LoginPage.jsx"));
const RegisterPage = lazy(() => import("./pages/RegisterPage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));
const SurveyResultsPage = lazy(() => import("./pages/SurveyResultsPage.jsx"));
const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage.jsx"));
const AdminSurveysPage = lazy(() => import("./pages/AdminSurveysPage.jsx"));

function PageLoader() {
  return (
    <div className="page-sub" style={{ padding: 32, textAlign: "center" }}>
      Загрузка…
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/completed" element={<CompletedPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/created" element={<CreatedPage />} />
            <Route path="/create" element={<CreateSurveyPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/surveys/:id/results" element={<SurveyResultsPage />} />
          </Route>
        </Route>

        <Route element={<AdminRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/surveys" element={<AdminSurveysPage />} />
          </Route>
        </Route>

        <Route element={<SurveyLayout />}>
          <Route path="/surveys/:id" element={<SurveyPage />} />
        </Route>

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
