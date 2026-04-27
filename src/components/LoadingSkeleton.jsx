import React from 'react';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

export const StatsSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="bg-white dark:bg-[#111827] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800/60">
        <div className="flex items-center gap-4">
          <Skeleton circle width={40} height={40} />
          <div className="flex-1">
            <Skeleton width="60%" height={10} />
            <Skeleton width="80%" height={24} />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800/60 overflow-hidden">
    <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800/60">
      <Skeleton width={200} height={20} />
    </div>
    <div className="p-0">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="px-6 py-4 flex items-center justify-between border-b border-gray-50 dark:border-slate-800/40 last:border-0">
          <div className="flex gap-4 items-center">
            <Skeleton circle width={32} height={32} />
            <div className="space-y-1">
              <Skeleton width={120} height={14} />
              <Skeleton width={80} height={10} />
            </div>
          </div>
          <Skeleton width={100} height={20} />
        </div>
      ))}
    </div>
  </div>
);

export const SidebarSkeleton = () => (
  <div className="space-y-2">
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="px-4 py-3">
        <Skeleton height={40} borderRadius={12} />
      </div>
    ))}
  </div>
);
