import type { FC } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { QuestionsListPage } from '@/pages/questions/QuestionsListPage';
import { ExamsListPage } from '@/pages/exams/ExamsListPage';
import { SectionPlaceholder } from '@/pages/SectionPlaceholder';

export const AppRouter: FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="exams" element={<ExamsListPage />} />
          <Route path="questions" element={<QuestionsListPage />} />
          <Route
            path="users"
            element={
              <SectionPlaceholder
                title="User Management Module"
                description="Search, view profiles, track ratings/XP, and manage student accounts."
                phase="Phase 10"
              />
            }
          />
          <Route
            path="battles"
            element={
              <SectionPlaceholder
                title="Live & Historical Battles Module"
                description="Monitor ongoing battles and inspect historical duel outcomes by exam type."
                phase="Phase 10"
              />
            }
          />
          <Route
            path="analytics"
            element={
              <SectionPlaceholder
                title="Analytics & Reporting Module"
                description="Visualize exam participation rates, subject accuracy distributions, and user growth curves."
                phase="Phase 10"
              />
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
