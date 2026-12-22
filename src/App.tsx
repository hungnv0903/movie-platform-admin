import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import ErrorBoundary from '@components/common/ErrorBoundary';
import AdminLayout from '@components/layout/AdminLayout';

const LoginPage = lazy(() => import('@pages/auth/login'));
const Dashboard = lazy(() => import('@pages/auth/Dashboard'));
const ViewAnalyticsPage = lazy(() => import('@pages/analytics/views'));
const FilmsPage = lazy(() => import('@pages/films'));
const SlidersPage = lazy(() => import('@pages/sliders'));
const FilmFormPage = lazy(() => import('@pages/films/form'));
const ActorsPage = lazy(() => import('@pages/metadata/actors'));
const CategoriesPage = lazy(() => import('@pages/metadata/categories'));
const CountriesPage = lazy(() => import('@pages/metadata/countries'));
const CrawlPage = lazy(() => import('@pages/crawler'));
const ReportsPage = lazy(() => import('@pages/reports'));
const CommentsPage = lazy(() => import('@pages/comments'));
const AvatarsPage = lazy(() => import('@pages/avatars'));
const RedisPage = lazy(() => import('@pages/system/redis'));
const UsersPage = lazy(() => import('@pages/users'));
const RolesPage = lazy(() => import('@pages/roles'));
const NotFound = lazy(() => import('@pages/not-found'));

function LoginFallback() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#0c0817]">
      <Spin size="large" />
    </div>
  );
}

function hasValidAdminSession(): boolean {
  const token = localStorage.getItem('access_token');
  const rawUser = localStorage.getItem('user');
  if (!token || !rawUser) return false;
  try {
    const parsed = JSON.parse(rawUser);
    return parsed?.role === 'admin';
  } catch {
    localStorage.removeItem('user');
    return false;
  }
}

function AuthRedirect() {
  const isAdmin = hasValidAdminSession();
  const { pathname } = useLocation();
  if (pathname === '/login' && isAdmin) return <Navigate to="/" replace />;
  if (pathname !== '/login' && !isAdmin) return <Navigate to="/login" replace />;
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthRedirect />
      <Routes>
        <Route
          path="/login"
          element={
            <Suspense fallback={<LoginFallback />}>
              <LoginPage />
            </Suspense>
          }
        />
        <Route element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="analytics/views" element={<ViewAnalyticsPage />} />
          <Route path="films" element={<FilmsPage />} />
          <Route path="sliders" element={<SlidersPage />} />
          <Route path="films/new" element={<FilmFormPage />} />
          <Route path="films/edit/:id" element={<FilmFormPage />} />
          <Route path="actors" element={<ActorsPage />} />
          <Route path="metadata/categories" element={<CategoriesPage />} />
          <Route path="metadata/countries" element={<CountriesPage />} />
          <Route path="crawler" element={<CrawlPage />} />
          <Route path="film-reports" element={<ReportsPage />} />
          <Route path="comments" element={<CommentsPage />} />
          <Route path="avatars" element={<AvatarsPage />} />
          <Route path="redis" element={<RedisPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

