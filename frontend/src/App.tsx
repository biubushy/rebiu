// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 路由、鉴权守卫与 React Query。 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { isAuthenticated } from "./api/client";
import { DemoModeProvider } from "./contexts/DemoModeContext";
import AdminShell from "./components/glass/AdminShell";
import { GlassToastProvider } from "./components/glass/GlassToast";
import AuthenticatedLayout from "./layouts/AuthenticatedLayout";
import DashboardPage from "./pages/Dashboard";
import DocumentsPage from "./pages/Documents";
import ApiGuidePage from "./pages/ApiGuide";
import ApiKeysPage from "./pages/ApiKeys";
import KnowledgeBasesPage from "./pages/KnowledgeBases";
import LoginPage from "./pages/Login";
import SettingsPage from "./pages/Settings";
import McpGatewayPage from "./pages/McpGateway";

const queryClient = new QueryClient();

function RequireAuth({ children }: { children: ReactNode }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <GlassToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <DemoModeProvider>
                    <AuthenticatedLayout />
                  </DemoModeProvider>
                </RequireAuth>
              }
            >
              <Route element={<AdminShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="knowledge-bases" element={<KnowledgeBasesPage />} />
                <Route path="knowledge-bases/:kbId/documents" element={<DocumentsPage />} />
                <Route path="knowledge-bases/:kbId/api-keys" element={<ApiKeysPage />} />
                <Route path="knowledge-bases/:kbId/api-guide" element={<ApiGuidePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="mcp-gateway" element={<McpGatewayPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </GlassToastProvider>
    </QueryClientProvider>
  );
}
