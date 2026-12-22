import React from 'react';
import { useLocation } from 'react-router-dom';

function HeaderBarSkeleton({ actionCount = 2 }: { actionCount?: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-xl bg-violet-500/15" />
        <div className="h-3.5 w-72 max-w-full rounded bg-violet-500/10" />
      </div>
      <div className="flex items-center gap-2">
        {Array.from({ length: actionCount }).map((_, i) => (
          <div
            key={i}
            className={`h-9 rounded-lg ${
              i === actionCount - 1 ? 'w-32 bg-violet-600/25' : 'w-24 bg-violet-500/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Control Center Banner */}
      <div className="glass-panel p-6 rounded-2xl border-0 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="h-8 w-64 rounded-xl bg-violet-500/15" />
            <div className="h-6 w-20 rounded-md bg-violet-600/25" />
            <div className="h-6 w-24 rounded-md bg-emerald-500/15" />
          </div>
          <div className="h-4 w-80 max-w-full rounded bg-violet-500/10" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="h-9 w-24 rounded-lg bg-violet-500/15" />
          <div className="h-9 w-32 rounded-lg bg-cyan-500/15" />
          <div className="h-9 w-36 rounded-lg bg-violet-600/25" />
          <div className="h-9 w-32 rounded-lg bg-violet-500/15" />
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="glass-panel p-5 rounded-2xl border-0 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded bg-violet-500/15" />
              <div className="w-9 h-9 rounded-xl bg-violet-500/15" />
            </div>
            <div className="h-9 w-20 rounded-lg bg-violet-500/20" />
            <div className="h-3 w-28 rounded bg-violet-500/10" />
          </div>
        ))}
      </div>

      {/* Compact 7-day View Summary */}
      <div className="glass-panel p-5 rounded-2xl border-0 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 shrink-0" />
          <div className="space-y-2">
            <div className="h-3.5 w-44 rounded bg-violet-500/15" />
            <div className="h-8 w-32 rounded-lg bg-violet-500/20" />
          </div>
        </div>
        <div className="h-9 w-32 rounded-lg bg-cyan-500/20" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-2xl border-0 xl:col-span-2 space-y-4">
          <div className="h-5 w-56 rounded bg-violet-500/15" />
          <div className="h-72 w-full rounded-xl bg-violet-500/10" />
        </div>
        <div className="glass-panel p-6 rounded-2xl border-0 space-y-4">
          <div className="h-5 w-44 rounded bg-violet-500/15" />
          <div className="h-56 w-full flex items-center justify-center">
            <div className="h-40 w-40 rounded-full border-[14px] border-violet-500/15" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-8 rounded-lg bg-violet-500/10" />
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="glass-panel p-6 rounded-2xl border-0 space-y-4">
            <div className="h-5 w-48 rounded bg-violet-500/15" />
            <div className="h-52 w-full rounded-xl bg-violet-500/10" />
          </div>
        ))}
      </div>

      {/* Live Feeds 2x2 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-panel p-6 rounded-2xl border-0 space-y-3">
            <div className="h-5 w-48 rounded bg-violet-500/15" />
            {Array.from({ length: 4 }).map((__, j) => (
              <div key={j} className="h-14 w-full rounded-xl bg-violet-500/10" />
            ))}
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="glass-panel p-5 rounded-2xl border-0 space-y-2">
            <div className="h-5 w-44 rounded bg-violet-500/15" />
            <div className="h-3.5 w-56 rounded bg-violet-500/10" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SlidersSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <HeaderBarSkeleton actionCount={2} />

      {/* Mode & Limit Card */}
      <div className="glass-panel p-6 rounded-2xl border-0 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2.5 flex-1">
          <div className="h-3.5 w-40 rounded bg-violet-500/15" />
          <div className="flex gap-2">
            <div className="h-9 w-44 rounded-lg bg-violet-600/25" />
            <div className="h-9 w-36 rounded-lg bg-violet-500/10" />
          </div>
          <div className="h-3 w-96 max-w-full rounded bg-violet-500/10" />
        </div>
        <div className="space-y-2 shrink-0">
          <div className="h-3.5 w-32 rounded bg-violet-500/15" />
          <div className="h-9 w-28 rounded-lg bg-violet-500/15" />
        </div>
      </div>

      {/* Preview 6 Cards Grid */}
      <div className="glass-panel p-6 rounded-2xl border-0 space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-5 w-52 rounded bg-violet-500/15" />
          <div className="h-5 w-24 rounded-md bg-violet-500/10" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl overflow-hidden border border-violet-500/15 bg-violet-950/20">
              <div className="aspect-video bg-violet-500/15" />
              <div className="p-2 space-y-1.5">
                <div className="h-3.5 w-4/5 rounded bg-violet-500/15" />
                <div className="h-2.5 w-1/2 rounded bg-violet-500/10" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CrawlerSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <HeaderBarSkeleton actionCount={1} />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-panel p-5 rounded-2xl border-0 space-y-2.5">
            <div className="h-3.5 w-32 rounded bg-violet-500/15" />
            <div className="h-8 w-16 rounded-lg bg-violet-500/20" />
          </div>
        ))}
      </div>

      {/* 3 Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="glass-panel p-5 rounded-2xl border-0 space-y-3">
            <div className="h-5 w-48 rounded bg-violet-500/15" />
            <div className="h-3.5 w-full rounded bg-violet-500/10" />
            <div className="h-9 w-full rounded-lg bg-violet-500/15" />
            <div className="h-9 w-full rounded-lg bg-violet-600/25" />
          </div>
        ))}
      </div>

      {/* History Table */}
      <div className="glass-panel p-5 rounded-2xl border-0 space-y-3">
        <div className="h-10 w-full rounded-lg bg-violet-500/15" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 w-full rounded-lg bg-violet-500/10" />
        ))}
      </div>
    </div>
  );
}

export function RedisSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <HeaderBarSkeleton actionCount={2} />

      {/* 4 Redis Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-panel p-5 rounded-2xl border-0 space-y-2.5">
            <div className="h-3.5 w-28 rounded bg-violet-500/15" />
            <div className="h-8 w-24 rounded-lg bg-violet-500/20" />
            <div className="h-3 w-32 rounded bg-violet-500/10" />
          </div>
        ))}
      </div>

      {/* Pattern Search & Keys Table */}
      <div className="glass-panel p-5 rounded-2xl border-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-9 w-full max-w-md rounded-lg bg-violet-500/15" />
          <div className="h-9 w-36 rounded-lg bg-violet-500/10" />
        </div>
        <div className="h-10 w-full rounded-lg bg-violet-500/15" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-11 w-full rounded-lg bg-violet-500/10" />
        ))}
      </div>
    </div>
  );
}

export function FormPageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center gap-4">
        <div className="h-9 w-40 rounded-lg bg-violet-500/15" />
        <div className="h-8 w-64 rounded-xl bg-violet-500/15" />
      </div>

      <div className="glass-panel p-6 rounded-2xl border-0 space-y-5">
        <div className="flex gap-4 border-b border-violet-500/15 pb-3">
          <div className="h-6 w-28 rounded bg-violet-600/25" />
          <div className="h-6 w-28 rounded bg-violet-500/10" />
          <div className="h-6 w-28 rounded bg-violet-500/10" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3.5 w-28 rounded bg-violet-500/15" />
              <div className="h-10 w-full rounded-lg bg-violet-500/10" />
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <div className="h-3.5 w-24 rounded bg-violet-500/15" />
          <div className="h-28 w-full rounded-lg bg-violet-500/10" />
        </div>
      </div>
    </div>
  );
}

interface TablePageSkeletonProps {
  showTabs?: boolean;
  filterCount?: number;
  rows?: number;
  hasThumbnail?: boolean;
  actionCount?: number;
}

export function TablePageSkeleton({
  showTabs = false,
  filterCount = 1,
  rows = 7,
  hasThumbnail = false,
  actionCount = 2,
}: TablePageSkeletonProps) {
  return (
    <div className="space-y-6 animate-pulse">
      <HeaderBarSkeleton actionCount={actionCount} />

      {showTabs && (
        <div className="flex items-center gap-3 border-b border-violet-500/15 pb-2.5">
          <div className="h-8 w-32 rounded-lg bg-violet-600/25" />
          <div className="h-8 w-32 rounded-lg bg-violet-500/10" />
        </div>
      )}

      {/* Filter Bar */}
      <div className="glass-panel p-4 rounded-2xl border-0">
        <div
          className={`grid gap-3 ${
            filterCount <= 1
              ? 'grid-cols-1 max-w-md'
              : filterCount <= 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
          }`}
        >
          {Array.from({ length: filterCount }).map((_, i) => (
            <div key={i} className="h-9 rounded-lg bg-violet-500/10" />
          ))}
        </div>
      </div>

      {/* Table Card */}
      <div className="glass-panel p-5 rounded-2xl border-0 space-y-3">
        <div className="h-10 w-full rounded-lg bg-violet-500/15" />
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className={`flex items-center gap-3 px-3 rounded-lg bg-violet-500/10 ${
              hasThumbnail ? 'h-16' : 'h-12'
            }`}
          >
            {hasThumbnail && (
              <div className="w-10 h-12 rounded-md bg-violet-500/20 shrink-0" />
            )}
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-2/5 rounded bg-violet-500/20" />
              {hasThumbnail && <div className="h-2.5 w-1/4 rounded bg-violet-500/10" />}
            </div>
            <div className="hidden sm:block h-5 w-20 rounded-md bg-violet-500/15" />
            <div className="hidden md:block h-5 w-24 rounded-md bg-violet-500/15" />
            <div className="h-7 w-16 rounded-md bg-violet-500/15" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsViewsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="glass-panel p-6 rounded-2xl border-0 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-3.5 w-32 rounded bg-violet-500/15" />
          <div className="h-8 w-56 rounded-xl bg-violet-500/20" />
          <div className="h-3 w-72 rounded bg-violet-500/10" />
        </div>
        <div className="h-9 w-28 rounded-lg bg-violet-500/15" />
      </div>
      <div className="glass-panel p-5 rounded-2xl border-0 flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 w-24 rounded-lg bg-violet-500/15" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-panel p-5 rounded-2xl border-0 space-y-3">
            <div className="h-3.5 w-28 rounded bg-violet-500/15" />
            <div className="h-9 w-20 rounded-lg bg-violet-500/20" />
            <div className="h-3 w-32 rounded bg-violet-500/10" />
          </div>
        ))}
      </div>
      <div className="glass-panel p-6 rounded-2xl border-0 space-y-4">
        <div className="h-5 w-52 rounded bg-violet-500/15" />
        <div className="h-80 w-full rounded-xl bg-violet-500/10" />
      </div>
    </div>
  );
}

export function RouteSkeleton() {
  const { pathname } = useLocation();

  if (pathname === '/') return <DashboardSkeleton />;
  if (pathname === '/analytics/views' || pathname.startsWith('/analytics/views/')) {
    return <AnalyticsViewsSkeleton />;
  }
  if (pathname === '/sliders' || pathname.startsWith('/sliders/')) return <SlidersSkeleton />;
  if (pathname === '/films/new' || pathname.startsWith('/films/edit/')) {
    return <FormPageSkeleton />;
  }
  if (pathname === '/films' || pathname.startsWith('/films/')) {
    return <TablePageSkeleton filterCount={6} rows={7} hasThumbnail actionCount={4} />;
  }
  if (pathname === '/actors' || pathname.startsWith('/actors/')) {
    return <TablePageSkeleton filterCount={2} rows={7} hasThumbnail actionCount={4} />;
  }
  if (pathname === '/avatars' || pathname.startsWith('/avatars/')) {
    return <TablePageSkeleton showTabs filterCount={2} rows={6} hasThumbnail actionCount={2} />;
  }
  if (pathname === '/comments' || pathname.startsWith('/comments/')) {
    return <TablePageSkeleton showTabs filterCount={3} rows={7} hasThumbnail actionCount={1} />;
  }
  if (pathname === '/film-reports' || pathname.startsWith('/film-reports/')) {
    return <TablePageSkeleton filterCount={2} rows={7} hasThumbnail actionCount={2} />;
  }
  if (pathname === '/crawler' || pathname.startsWith('/crawler/')) return <CrawlerSkeleton />;
  if (pathname === '/redis' || pathname.startsWith('/redis/')) return <RedisSkeleton />;
  if (pathname === '/users' || pathname.startsWith('/users/')) {
    return <TablePageSkeleton filterCount={1} rows={7} actionCount={3} />;
  }
  if (pathname === '/roles' || pathname.startsWith('/roles/')) {
    return <TablePageSkeleton filterCount={1} rows={5} actionCount={2} />;
  }
  if (pathname.startsWith('/metadata/')) {
    return <TablePageSkeleton filterCount={1} rows={8} actionCount={2} />;
  }

  return <TablePageSkeleton filterCount={1} rows={6} actionCount={2} />;
}
