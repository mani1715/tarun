import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X, Plus, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const COMMON_SYMPTOMS = [
  "Headache",
  "Fever",
  "Cough",
  "Fatigue",
  "Sore throat",
  "Shortness of breath",
  "Nausea",
  "Vomiting",
  "Diarrhea",
  "Abdominal pain",
  "Chest pain",
  "Dizziness",
  "Body aches",
  "Chills",
  "Loss of appetite",
  "Runny nose",
  "Congestion",
  "Skin rash",
  "Joint pain",
  "Muscle pain",
];

export const SymptomChecker = () => {
  const navigate = useNavigate();
  const [symptoms, setSymptoms] = useState([]);
  const [currentSymptom, setCurrentSymptom] = useState("");
  const [currentSeverity, setCurrentSeverity] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (currentSymptom.trim().length > 0) {
      const filtered = COMMON_SYMPTOMS.filter((symptom) =>
        symptom.toLowerCase().includes(currentSymptom.toLowerCase())
      );
      setFilteredSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  }, [currentSymptom]);

  const handleAddSymptom = () => {
    setError("");
    
    if (!currentSymptom.trim()) {
      setError("Please enter a symptom");
      return;
    }

    if (!currentSeverity) {
      setError("Please select a severity level");
      return;
    }

    const newSymptom = {
      name: currentSymptom.trim(),
      severity: currentSeverity,
    };

    if (editingIndex !== null) {
      const updatedSymptoms = [...symptoms];
      updatedSymptoms[editingIndex] = newSymptom;
      setSymptoms(updatedSymptoms);
      setEditingIndex(null);
      toast.success("Symptom updated");
    } else {
      setSymptoms([...symptoms, newSymptom]);
      toast.success("Symptom added");
    }

    setCurrentSymptom("");
    setCurrentSeverity(null);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleRemoveSymptom = (index) => {
    const updatedSymptoms = symptoms.filter((_, i) => i !== index);
    setSymptoms(updatedSymptoms);
    toast.success("Symptom removed");
  };

  const handleEditSymptom = (index) => {
    const symptom = symptoms[index];
    setCurrentSymptom(symptom.name);
    setCurrentSeverity(symptom.severity);
    setEditingIndex(index);
    inputRef.current?.focus();
  };

  const handleSelectSuggestion = (suggestion) => {
    setCurrentSymptom(suggestion);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleSubmit = async () => {
    setError("");

    if (symptoms.length === 0) {
      setError("Please add at least one symptom before submitting");
      return;
    }

    setIsSubmitting(true);

    try {
      // Submit symptoms to backend
      await axios.post(`${API}/symptoms`, {
        symptoms: symptoms,
      });

      toast.success("Analyzing your symptoms...");
      
      // Navigate to results page with symptoms data
      navigate("/results", { state: { symptoms: symptoms } });
      
    } catch (error) {
      console.error("Error submitting symptoms:", error);
      setError(
        error.response?.data?.detail ||
          "Failed to submit symptoms. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "mild":
        return "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]";
      case "medium":
        return "bg-[#FFF8E1] text-[#F57F17] border-[#FFE082]";
      case "severe":
        return "bg-[#FFEBEE] text-[#C62828] border-[#FFCDD2]";
      default:
        return "";
    }
  };

  return (
    <div className="min-h-screen bg-medical-background py-8 px-4 md:py-16">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 md:mb-12">
          <div className="mb-4">
            <span className="inline-block px-4 py-2 bg-healthcare-blue-light text-healthcare-blue-dark rounded-full text-sm font-semibold mb-3">
              Multi Disease Detection
            </span>
          </div>
          <h1 className="font-heading font-semibold text-4xl md:text-5xl text-medical-text mb-4 tracking-tight">
            How are you feeling today?
          </h1>
          <p className="text-lg text-medical-textSecondary leading-relaxed">
            Tell us about your symptoms and we'll help identify potential conditions
          </p>
        </div>

        {/* Disclaimer Banner */}
        <Alert className="mb-8 bg-blue-50 border-healthcare-blue/30">
          <AlertCircle className="h-5 w-5 text-healthcare-blue-dark" />
          <AlertDescription className="text-medical-text">
            <strong className="text-healthcare-blue-dark">Important:</strong> This
            tool provides AI-assisted information only and is not a medical
            diagnosis. Always consult a healthcare professional for medical
            advice.
          </AlertDescription>
        </Alert>

        {/* Main Input Card */}
        <Card className="bg-white rounded-2xl border border-medical-border p-6 md:p-8 shadow-sm mb-6">
          <div className="space-y-6">
            {/* Symptom Input */}
            <div>
              <label className="block text-medical-text font-semibold text-sm uppercase tracking-wider mb-2">
                What symptom are you experiencing?
              </label>
              <div className="relative">
                <Input
                  ref={inputRef}
                  data-testid="symptom-input"
                  type="text"
                  value={currentSymptom}
                  onChange={(e) => setCurrentSymptom(e.target.value)}
                  placeholder="e.g., Headache, Fever, Cough..."
                  className="bg-white border-2 border-medical-border focus:border-medical-primary focus:ring-4 focus:ring-healthcare-blue/10 rounded-xl px-4 py-4 text-lg placeholder:text-medical-textSecondary transition-all duration-200"
                />
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div
                    data-testid="symptom-suggestions"
                    className="absolute z-10 w-full mt-2 bg-white border border-medical-border rounded-xl shadow-lg max-h-60 overflow-y-auto"
                  >
                    {filteredSuggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        data-testid={`suggestion-${index}`}
                        onClick={() => handleSelectSuggestion(suggestion)}
                        className="w-full text-left px-4 py-3 hover:bg-healthcare-blue-light transition-colors text-medical-text"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-sm text-medical-textSecondary mt-2">
                It's okay if you're not sure, just describe it the best you can
              </p>
            </div>

            {/* Severity Selector */}
            <div>
              <label className="block text-medical-text font-semibold text-sm uppercase tracking-wider mb-3">
                How severe is it?
              </label>
              <div className="grid grid-cols-3 gap-3">
                {["mild", "medium", "severe"].map((severity) => (
                  <button
                    key={severity}
                    data-testid={`severity-${severity}`}
                    onClick={() => setCurrentSeverity(severity)}
                    className={`py-4 px-4 rounded-xl border-2 font-medium capitalize transition-all duration-200 ${
                      currentSeverity === severity
                        ? getSeverityColor(severity) + " border-current"
                        : "bg-white border-medical-border text-medical-textSecondary hover:bg-medical-background"
                    }`}
                  >
                    {severity}
                  </button>
                ))}
              </div>
            </div>

            {/* Add Button */}
            <Button
              data-testid="add-symptom-button"
              onClick={handleAddSymptom}
              className="w-full bg-healthcare-green text-white hover:bg-healthcare-green-dark rounded-full px-6 py-6 text-lg font-medium transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              <Plus className="w-5 h-5 mr-2" />
              {editingIndex !== null ? "Update Symptom" : "Add Symptom"}
            </Button>
          </div>
        </Card>

        {/* Error Message */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription data-testid="error-message">{error}</AlertDescription>
          </Alert>
        )}

        {/* Added Symptoms List */}
        {symptoms.length > 0 && (
          <Card className="bg-white rounded-2xl border border-medical-border p-6 md:p-8 shadow-sm mb-6">
            <h3 className="font-heading font-semibold text-xl text-medical-text mb-4">
              Your Symptoms ({symptoms.length})
            </h3>
            <div className="space-y-3">
              {symptoms.map((symptom, index) => (
                <div
                  key={index}
                  data-testid={`symptom-item-${index}`}
                  className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200 ${getSeverityColor(
                    symptom.severity
                  )}`}
                >
                  <div className="flex-1">
                    <p className="font-medium text-base">{symptom.name}</p>
                    <p className="text-sm opacity-80 capitalize">
                      {symptom.severity} severity
                    </p>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <button
                      data-testid={`edit-symptom-${index}`}
                      onClick={() => handleEditSymptom(index)}
                      className="text-current hover:opacity-70 transition-opacity px-2"
                    >
                      Edit
                    </button>
                    <button
                      data-testid={`remove-symptom-${index}`}
                      onClick={() => handleRemoveSymptom(index)}
                      className="text-current hover:opacity-70 transition-opacity"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Submit Button */}
        {symptoms.length > 0 && (
          <Button
            data-testid="submit-symptoms-button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-medical-primary text-white hover:bg-healthcare-blue-dark rounded-full px-8 py-6 text-lg font-medium transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              "Analyzing Symptoms..."
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 mr-2" />
                Analyze My Symptoms
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
};
