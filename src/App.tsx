import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./features/auth/AuthContext";
import { EffectsProvider } from "./components/effects/EffectsContext";
import { LandingPage } from "./features/auth/LandingPage";
import { PendingApprovalPage } from "./features/auth/PendingApprovalPage";
import { SuspendedPage } from "./features/auth/SuspendedPage";
import { AppShell } from "./layouts/AppShell";
import { FindingsFeedPage } from "./features/findings/FindingsFeedPage";
import { SubmitFindingPage } from "./features/findings/SubmitFindingPage";
import { FindingDetailPage } from "./features/findings/FindingDetailPage";
import { ChatPage } from "./features/chat/ChatPage";
import { OwnerDashboardPage } from "./features/owner/OwnerDashboardPage";
import { ProfilePage } from "./features/profile/ProfilePage";
import { NotificationsPage } from "./features/notifications/NotificationsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30s
      retry: 1,
    },
  },
});

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 font-mono">
          <div className="max-w-lg border border-white/15 bg-neutral-950 rounded-xl p-6 space-y-3">
            <h1 className="text-sm uppercase tracking-widest text-red-400">Runtime Error</h1>
            <p className="text-xs text-neutral-300 break-words">{this.state.error.message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
      <EffectsProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/pending" element={<PendingApprovalPage />} />
              <Route path="/suspended" element={<SuspendedPage />} />

              {/* Authenticated Application Shell (Sidebar visible ONLY after login §4) */}
              <Route element={<AppShell />}>
                <Route path="/findings" element={<FindingsFeedPage />} />
                <Route path="/findings/new" element={<SubmitFindingPage />} />
                <Route path="/findings/:idOrRef" element={<FindingDetailPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/owner" element={<OwnerDashboardPage />} />
                <Route path="/u/:username" element={<ProfilePage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
              </Route>

              {/* Catch-all 404 */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </EffectsProvider>
    </QueryClientProvider>
    </AppErrorBoundary>
  );
};

export default App;
