import type { FC } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export const AdminLayout: FC = () => {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background-primary text-text-primary">
      {/* 280px Sidebar */}
      <Sidebar />

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* 64px TopBar */}
        <TopBar />

        {/* Scrollable Main Content Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-background-primary">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
