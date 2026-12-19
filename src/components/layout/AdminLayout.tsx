import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

function ContentFallback() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-xl bg-violet-500/15" />
          <div className="h-3.5 w-72 rounded bg-violet-500/10" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 rounded-lg bg-violet-500/15" />
          <div className="h-9 w-28 rounded-lg bg-violet-600/25" />
        </div>
      </div>

      <div className="glass-panel p-5 rounded-2xl border-0 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="h-9 rounded-lg bg-violet-500/10" />
          <div className="h-9 rounded-lg bg-violet-500/10" />
          <div className="h-9 rounded-lg bg-violet-500/10" />
          <div className="h-9 rounded-lg bg-violet-500/10" />
        </div>
      </div>

      <div className="glass-panel p-5 rounded-2xl border-0 space-y-3">
        <div className="h-10 w-full rounded-lg bg-violet-500/15" />
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-12 w-full rounded-lg bg-violet-500/10" />
        ))}
      </div>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-[#0c0817] text-slate-200 font-sans">
      <Sidebar />
      <div className="ml-64 min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
          <Suspense fallback={<ContentFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
