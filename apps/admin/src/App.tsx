import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminHeader } from "./components/AdminHeader";
import {
  APP_BACKGROUND_COLOR,
  APP_TEXT_COLOR,
  PAGE_PADDING_X,
} from "./constants/layout";
import { CreateApp } from "./pages/CreateApp";
import { Dashboard } from "./pages/Dashboard";

export function App() {
  return (
    <BrowserRouter>
      <div
        className="flex min-h-screen flex-col"
        style={{ backgroundColor: APP_BACKGROUND_COLOR, color: APP_TEXT_COLOR }}
      >
        <AdminHeader horizontalPadding={PAGE_PADDING_X} />

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/create-app" element={<CreateApp />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
