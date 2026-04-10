import { Navigate, Route, Routes } from "react-router-dom";
import MemorialPage from "./pages/MemorialPage";

export default function App() {
  return (
    <Routes>
      <Route path="/sadaqa/:id" element={<MemorialPage />} />
      <Route path="*" element={<Navigate to="/sadaqa/mohammad-alajami" replace />} />
    </Routes>
  );
}
