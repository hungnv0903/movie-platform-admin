import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import ErrorBoundary from '@components/common/ErrorBoundary';
import AdminLayout from '@components/layout/AdminLayout';

const LoginPage = lazy(() => import('@pages/auth/login'));
const Dashboard = lazy(() => import('@pages/auth/Dashboard'));
const FilmsPage = lazy(() => import('@pages/films'));
const FilmFormPage = lazy(() => import('@pages/films/form'));
const ActorsPage = lazy(() => import('@pages/metadata/actors'));
const CategoriesPage = lazy(() => import('@pages/metadata/categories'));
const CountriesPage = lazy(() => import('@pages/metadata/countries'));
const CrawlPage = lazy(() => import('@pages/crawler'));
const ReportsPage = lazy(() => import('@pages/reports'));
const RedisPage = lazy(() => import('@pages/system/redis'));
const UsersPage = lazy(() => import('@pages/users'));
const NotFound = lazy(() => import('@pages/not-found'));

function PageFallback() {
  return (
    <div className="flex h-[50vh] w-full items-center justify-center">
      <Spin size="large" />
    </div>
  );
}

function AuthRedirect() {
  const user = localStorage.getItem('user');
  const { pathname } = useLocation();
  if (pathname === '/login' && user) return <Navigate to="/" replace />;
  if (pathname !== '/login' && !user) return <Navigate to="/login" replace />;
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthRedirect />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="films" element={<FilmsPage />} />
            <Route path="films/new" element={<FilmFormPage />} />
            <Route path="films/edit/:id" element={<FilmFormPage />} />
            <Route path="actors" element={<ActorsPage />} />
            <Route path="metadata/categories" element={<CategoriesPage />} />
            <Route path="metadata/countries" element={<CountriesPage />} />
            <Route path="crawler" element={<CrawlPage />} />
            <Route path="film-reports" element={<ReportsPage />} />
            <Route path="redis" element={<RedisPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

