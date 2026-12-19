import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { RouteSkeleton } from '@components/common/PageSkeleton';

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-[#0c0817] text-slate-200 font-sans">
      <Sidebar />
      <div className="ml-64 min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
          <Suspense fallback={<RouteSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
