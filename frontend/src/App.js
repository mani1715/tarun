import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SymptomChecker } from "@/components/SymptomChecker";
import { DiseaseResults } from "@/components/DiseaseResults";
import { Toaster } from "sonner";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SymptomChecker />} />
          <Route path="/results" element={<DiseaseResults />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
