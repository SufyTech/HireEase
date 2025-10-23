import { useState } from "react";
import "@/App.css";
import { Upload, FileText, Sparkles, TrendingUp, TrendingDown, Lightbulb, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const fileType = file.name.split('.').pop().toLowerCase();
      if (['pdf', 'docx', 'doc', 'txt'].includes(fileType)) {
        setSelectedFile(file);
        toast.success(`File "${file.name}" selected`);
      } else {
        toast.error('Please upload PDF, DOCX, or TXT files only');
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      const fileType = file.name.split('.').pop().toLowerCase();
      if (['pdf', 'docx', 'doc', 'txt'].includes(fileType)) {
        setSelectedFile(file);
        toast.success(`File "${file.name}" selected`);
      } else {
        toast.error('Please upload PDF, DOCX, or TXT files only');
      }
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      toast.error('Please upload a resume');
      return;
    }
    if (!jobDescription.trim()) {
      toast.error('Please enter a job description');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      formData.append('jobDescription', jobDescription);

      const response = await axios.post(`${API}/analyze`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setResult(response.data);
      toast.success('Analysis complete!');
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error(error.response?.data?.detail || 'Failed to analyze resume');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setJobDescription("");
    setResult(null);
  };

  return (
    <div className="App">
      <div className="hero-section">
        <div className="hero-glow"></div>
        <div className="container">
          <header className="header">
            <div className="logo">
              <Sparkles className="logo-icon" />
              <h1>HireEase</h1>
            </div>
            <p className="tagline">AI Resume Analyzer</p>
          </header>

          {!result ? (
            <div className="upload-section">
              <Card className="upload-card">
                <CardHeader>
                  <CardTitle data-testid="upload-title">Upload Your Resume</CardTitle>
                  <CardDescription>Support for PDF, DOCX, and TXT files</CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    data-testid="drop-zone"
                    className={`drop-zone ${isDragging ? 'dragging' : ''} ${selectedFile ? 'has-file' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('file-input').click()}
                  >
                    <input
                      id="file-input"
                      type="file"
                      accept=".pdf,.docx,.doc,.txt"
                      onChange={handleFileSelect}
                      style={{ display: 'none' }}
                      data-testid="file-input"
                    />
                    {selectedFile ? (
                      <div className="file-selected">
                        <FileText className="file-icon" />
                        <p className="file-name" data-testid="selected-file-name">{selectedFile.name}</p>
                        <p className="file-size">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                      </div>
                    ) : (
                      <div className="upload-prompt">
                        <Upload className="upload-icon" />
                        <p className="upload-text">Drag & drop your resume here</p>
                        <p className="upload-subtext">or click to browse</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="job-description-card">
                <CardHeader>
                  <CardTitle data-testid="job-desc-title">Job Description</CardTitle>
                  <CardDescription>Paste the job requirements here</CardDescription>
                </CardHeader>
                <CardContent>
                  <Textarea
                    data-testid="job-description-input"
                    placeholder="Enter the job description, requirements, and qualifications..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    className="job-textarea"
                    rows={8}
                  />
                </CardContent>
              </Card>

              <div className="action-buttons">
                <Button
                  data-testid="analyze-button"
                  onClick={handleAnalyze}
                  disabled={loading || !selectedFile || !jobDescription.trim()}
                  className="analyze-btn"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles />
                      Analyze Resume
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="results-section">
              <div className="score-card-wrapper">
                <Card className="score-card">
                  <CardContent className="score-content">
                    <div className="score-circle">
                      <svg className="score-svg" viewBox="0 0 200 200">
                        <circle
                          className="score-bg"
                          cx="100"
                          cy="100"
                          r="85"
                        />
                        <circle
                          className="score-progress"
                          cx="100"
                          cy="100"
                          r="85"
                          style={{
                            strokeDasharray: `${(result.score / 100) * 534} 534`,
                          }}
                        />
                      </svg>
                      <div className="score-text">
                        <span className="score-number" data-testid="job-fit-score">{result.score}</span>
                        <span className="score-label">Job Fit Score</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="analysis-grid">
                <Card className="analysis-card strengths-card">
                  <CardHeader>
                    <CardTitle className="card-title-with-icon">
                      <TrendingUp className="card-icon" />
                      Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="analysis-list" data-testid="strengths-list">
                      {result.strengths.map((strength, index) => (
                        <li key={index} className="analysis-item">
                          <span className="bullet">•</span>
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card className="analysis-card weaknesses-card">
                  <CardHeader>
                    <CardTitle className="card-title-with-icon">
                      <TrendingDown className="card-icon" />
                      Weaknesses
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="analysis-list" data-testid="weaknesses-list">
                      {result.weaknesses.map((weakness, index) => (
                        <li key={index} className="analysis-item">
                          <span className="bullet">•</span>
                          {weakness}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card className="analysis-card tips-card">
                  <CardHeader>
                    <CardTitle className="card-title-with-icon">
                      <Lightbulb className="card-icon" />
                      Improvement Tips
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="analysis-list" data-testid="improvement-tips-list">
                      {result.improvementTips.map((tip, index) => (
                        <li key={index} className="analysis-item">
                          <span className="bullet">•</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <div className="action-buttons">
                <Button
                  data-testid="analyze-another-button"
                  onClick={handleReset}
                  className="reset-btn"
                  size="lg"
                  variant="outline"
                >
                  Analyze Another Resume
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;