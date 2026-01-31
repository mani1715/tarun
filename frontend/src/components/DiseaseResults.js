import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, TrendingUp, Activity, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const DiseaseResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [diseases, setDiseases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const symptoms = location.state?.symptoms || [];

  useEffect(() => {
    if (symptoms.length === 0) {
      navigate("/");
      return;
    }
    
    predictDiseases();
  }, [symptoms, navigate]);

  const predictDiseases = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.post(`${API}/predict-diseases`, {
        symptoms: symptoms,
      });

      setDiseases(response.data.diseases || []);
    } catch (err) {
      console.error("Error predicting diseases:", err);
      setError(
        err.response?.data?.detail ||
          "Failed to predict diseases. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const getRankBadge = (rank) => {
    const badges = {
      1: { text: "Most Likely", color: "bg-healthcare-blue text-white" },
      2: { text: "2nd Most Likely", color: "bg-healthcare-teal-dark text-white" },
      3: { text: "3rd Most Likely", color: "bg-healthcare-green-dark text-white" },
    };
    return badges[rank] || badges[3];
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 70) return "bg-healthcare-green-dark";
    if (confidence >= 50) return "bg-healthcare-teal";
    return "bg-healthcare-blue";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-medical-background flex items-center justify-center px-4">
        <Card className="bg-white rounded-2xl border border-medical-border p-8 shadow-lg max-w-md w-full">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-primary"></div>
            <h3 className="text-xl font-semibold text-medical-text">
              Analyzing Your Symptoms
            </h3>
            <p className="text-medical-textSecondary text-center">
              Our AI is processing your information to provide accurate predictions...
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-medical-background py-8 px-4 md:py-12">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button
          onClick={() => navigate("/")}
          variant="ghost"
          className="mb-6 text-medical-textSecondary hover:text-medical-text"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Symptoms
        </Button>

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-heading font-semibold text-3xl md:text-4xl text-medical-text mb-3">
            Disease Probability Analysis
          </h1>
          <p className="text-lg text-medical-textSecondary">
            Based on your symptoms, here are the most likely conditions
          </p>
        </div>

        {/* Disclaimer Alert */}
        <Alert className="mb-8 bg-blue-50 border-healthcare-blue/30">
          <AlertCircle className="h-5 w-5 text-healthcare-blue-dark" />
          <AlertDescription className="text-medical-text">
            <strong className="text-healthcare-blue-dark">Important Notice:</strong>{" "}
            This is AI-assisted information, not a medical diagnosis. Always consult
            with a qualified healthcare professional for medical advice and proper
            diagnosis.
          </AlertDescription>
        </Alert>

        {/* Error Message */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Disease Results */}
        {diseases.length > 0 && (
          <div className="space-y-4">
            {diseases.map((disease, index) => {
              const badge = getRankBadge(disease.rank);
              const isTopDisease = disease.rank === 1;

              return (
                <Card
                  key={index}
                  className={`bg-white rounded-2xl border-2 p-6 md:p-8 transition-all duration-300 hover:shadow-lg ${
                    isTopDisease
                      ? "border-healthcare-blue shadow-md"
                      : "border-medical-border shadow-sm"
                  }`}
                >
                  <div className="space-y-4">
                    {/* Rank Badge */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <span
                          className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${badge.color} mb-3`}
                        >
                          {badge.text}
                        </span>
                        
                        {/* Disease Name */}
                        <h2
                          className={`font-heading font-semibold text-2xl md:text-3xl ${
                            isTopDisease
                              ? "text-healthcare-blue-dark"
                              : "text-medical-text"
                          }`}
                        >
                          {disease.name}
                        </h2>
                      </div>

                      {/* Icon */}
                      <div
                        className={`p-3 rounded-full ${
                          isTopDisease
                            ? "bg-healthcare-blue-light"
                            : "bg-medical-background"
                        }`}
                      >
                        {isTopDisease ? (
                          <TrendingUp className="w-6 h-6 text-healthcare-blue-dark" />
                        ) : (
                          <Activity className="w-6 h-6 text-medical-textSecondary" />
                        )}
                      </div>
                    </div>

                    {/* Confidence Score */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-medical-textSecondary uppercase tracking-wide">
                          Confidence Level
                        </span>
                        <span
                          className={`text-2xl font-bold ${
                            isTopDisease
                              ? "text-healthcare-blue-dark"
                              : "text-medical-text"
                          }`}
                        >
                          {disease.confidence.toFixed(1)}%
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ease-out ${getConfidenceColor(
                            disease.confidence
                          )}`}
                          style={{
                            width: `${disease.confidence}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Your Symptoms Summary */}
        {symptoms.length > 0 && (
          <Card className="bg-white rounded-2xl border border-medical-border p-6 md:p-8 shadow-sm mt-8">
            <h3 className="font-heading font-semibold text-xl text-medical-text mb-4">
              Your Reported Symptoms
            </h3>
            <div className="flex flex-wrap gap-2">
              {symptoms.map((symptom, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-4 py-2 rounded-full bg-medical-background text-medical-text border border-medical-border"
                >
                  {symptom.name}
                  <span className="ml-2 text-xs text-medical-textSecondary capitalize">
                    ({symptom.severity})
                  </span>
                </span>
              ))}
            </div>
          </Card>
        )}

        {/* Action Button */}
        <div className="mt-8 text-center">
          <Button
            onClick={() => navigate("/")}
            className="bg-medical-primary hover:bg-healthcare-blue-dark text-white rounded-full px-8 py-6 text-lg font-medium transition-all duration-300 shadow-md hover:shadow-lg"
          >
            Check New Symptoms
          </Button>
        </div>
      </div>
    </div>
  );
};
