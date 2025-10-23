import { useState } from "react";
import "@/App.css";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Upload, FileText, Sparkles, TrendingUp, TrendingDown, 
  Lightbulb, Loader2, Rocket, FileCheck, Mail, 
  BarChart3, Target, BookOpen, ArrowRight, Linkedin, Github
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [currentStep, setCurrentStep] = useState("hero");
  const [selectedFile, setSelectedFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [optimizerLoading, setOptimizerLoading] = useState(false);
  const [optimizerResult, setOptimizerResult] = useState(null);
  const [resumeSummary, setResumeSummary] = useState("");
  const [coverLetterLoading, setCoverLetterLoading] = useState(false);
  const [coverLetterResult, setCoverLetterResult] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);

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

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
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
    if (!selectedFile) { toast.error('Please upload a resume'); return; }
    if (!jobDescription.trim()) { toast.error('Please enter a job description'); return; }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      formData.append('jobDescription', jobDescription);
      const response = await axios.post(`${API}/analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnalysisResult(response.data);
      setCurrentStep('results');
      toast.success('Analysis complete!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to analyze resume');
    } finally { setLoading(false); }
  };

  const handleOptimize = async () => {
    if (!selectedFile || !jobDescription) { toast.error('Please complete the analysis first'); return; }
    setOptimizerLoading(true);
    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      formData.append('jobDescription', jobDescription);
      const response = await axios.post(`${API}/optimize`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setOptimizerResult(response.data);
      toast.success('Resume optimized!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to optimize resume');
    } finally { setOptimizerLoading(false); }
  };

  const handleGenerateCoverLetter = async () => {
    if (!resumeSummary.trim() || !jobDescription.trim()) {
      toast.error('Please fill in both resume summary and job description'); return;
    }
    setCoverLetterLoading(true);
    try {
      const formData = new FormData();
      formData.append('resumeSummary', resumeSummary);
      formData.append('jobDescription', jobDescription);
      const response = await axios.post(`${API}/generate-cover-letter`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCoverLetterResult(response.data);
      toast.success('Cover letter generated!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate cover letter');
    } finally { setCoverLetterLoading(false); }
  };

  const handleLoadDashboard = async () => {
    if (!selectedFile || !jobDescription) { toast.error('Please complete the analysis first'); return; }
    setDashboardLoading(true);
    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      formData.append('jobDescription', jobDescription);
      const response = await axios.post(`${API}/portfolio-health`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDashboardData(response.data);
      toast.success('Dashboard loaded!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to load dashboard');
    } finally { setDashboardLoading(false); }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#10b981';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="App">
      <AnimatePresence mode="wait">
        {currentStep === 'hero' && (
          <motion.div key="hero" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="hero-section">
            <div className="hero-background"></div>
            <div className="hero-container">
              <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="hero-content">
                <div className="hero-badge" data-testid="hero-badge">
                  <Sparkles className="hero-badge-icon" />
                  <span>AI-Powered Resume Analysis</span>
                </div>
                <h1 className="hero-title" data-testid="hero-title">
                  HireEase – Get Hired Smarter <Rocket className="hero-rocket" />
                </h1>
                <p className="hero-subtitle" data-testid="hero-subtitle">
                  Analyze your resume, get your job fit score, and optimize it with AI suggestions.
                </p>
                <Button data-testid="upload-resume-cta" onClick={() => setCurrentStep('upload')} className="hero-cta" size="lg">
                  Upload Resume <ArrowRight />
                </Button>
              </motion.div>
            </div>
          </motion.div>
        )}

        {currentStep === 'upload' && (
          <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="content-section">
            <div className="container">
              <Button variant="ghost" onClick={() => setCurrentStep('hero')} className="back-button" data-testid="back-button">← Back to Home</Button>
              <div className="section-header">
                <h2 data-testid="upload-section-title">Upload & Analyze</h2>
                <p>Upload your resume and provide the job description</p>
              </div>
              <div className="upload-grid">
                <Card className="upload-card">
                  <CardHeader>
                    <CardTitle data-testid="resume-upload-title">Resume Upload</CardTitle>
                    <CardDescription>PDF, DOCX, or TXT files</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div data-testid="drop-zone" className={`drop-zone ${isDragging ? 'dragging' : ''} ${selectedFile ? 'has-file' : ''}`}
                      onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
                      onClick={() => document.getElementById('file-input').click()}>
                      <input id="file-input" type="file" accept=".pdf,.docx,.doc,.txt" onChange={handleFileSelect}
                        style={{ display: 'none' }} data-testid="file-input" />
                      {selectedFile ? (
                        <div className="file-selected">
                          <FileText className="file-icon" />
                          <p className="file-name" data-testid="selected-file-name">{selectedFile.name}</p>
                          <p className="file-size">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                        </div>
                      ) : (
                        <div className="upload-prompt">
                          <Upload className="upload-icon" />
                          <p className="upload-text">Drag & drop your resume</p>
                          <p className="upload-subtext">or click to browse</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card className="job-description-card">
                  <CardHeader>
                    <CardTitle data-testid="job-desc-title">Job Description</CardTitle>
                    <CardDescription>Paste the job requirements</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Textarea data-testid="job-description-input" placeholder="Enter the job description, requirements, and qualifications..."
                      value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} className="job-textarea" rows={10} />
                  </CardContent>
                </Card>
              </div>
              <div className="action-buttons">
                <Button data-testid="analyze-button" onClick={handleAnalyze}
                  disabled={loading || !selectedFile || !jobDescription.trim()} className="analyze-btn" size="lg">
                  {loading ? (<><Loader2 className="animate-spin" />Analyzing...</>) : (<><Sparkles />Analyze Now</>)}
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {currentStep === 'results' && analysisResult && (
          <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="content-section">
            <div className="container">
              <div className="section-header">
                <h2 data-testid="results-title">Your Analysis Results</h2>
                <p>Here's your comprehensive job fit analysis</p>
              </div>
              <div className="score-section">
                <Card className="score-card">
                  <CardContent className="score-content">
                    <div className="score-display">
                      <div className="score-number" data-testid="job-fit-score" style={{ color: getScoreColor(analysisResult.score) }}>
                        {analysisResult.score}
                      </div>
                      <p className="score-label">Your Job Fit Score 🔥</p>
                      <Progress value={analysisResult.score} className="score-progress-bar"
                        style={{ '--progress-color': getScoreColor(analysisResult.score) }} data-testid="score-progress-bar" />
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div className="analysis-grid">
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
                  <Card className="analysis-card strengths-card">
                    <CardHeader>
                      <CardTitle className="card-title-with-icon"><TrendingUp className="card-icon" />Strengths 💪</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="analysis-list" data-testid="strengths-list">
                        {analysisResult.strengths.map((strength, index) => (
                          <li key={index} className="analysis-item"><span className="bullet">•</span>{strength}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
                  <Card className="analysis-card weaknesses-card">
                    <CardHeader>
                      <CardTitle className="card-title-with-icon"><TrendingDown className="card-icon" />Weaknesses ⚠️</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="analysis-list" data-testid="weaknesses-list">
                        {analysisResult.weaknesses.map((weakness, index) => (
                          <li key={index} className="analysis-item"><span className="bullet">•</span>{weakness}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
                  <Card className="analysis-card tips-card">
                    <CardHeader>
                      <CardTitle className="card-title-with-icon"><Lightbulb className="card-icon" />Improvement Tips 💡</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="analysis-list" data-testid="improvement-tips-list">
                        {analysisResult.improvementTips.map((tip, index) => (
                          <li key={index} className="analysis-item"><span className="bullet">•</span>{tip}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>
              <div className="action-buttons-row">
                <Button data-testid="optimize-resume-button" onClick={() => setCurrentStep('optimizer')} className="secondary-btn" size="lg">
                  <FileCheck />Optimize My Resume ✨
                </Button>
                <Button data-testid="cover-letter-button" onClick={() => setCurrentStep('coverLetter')} className="secondary-btn" size="lg" variant="outline">
                  <Mail />Generate Cover Letter
                </Button>
                <Button data-testid="dashboard-button" onClick={() => { setCurrentStep('dashboard'); if (!dashboardData) handleLoadDashboard(); }}
                  className="secondary-btn" size="lg" variant="outline">
                  <BarChart3 />View Dashboard
                </Button>
              </div>
              <div className="action-buttons">
                <Button data-testid="analyze-another-button" onClick={() => {
                  setSelectedFile(null); setJobDescription(''); setAnalysisResult(null);
                  setOptimizerResult(null); setCoverLetterResult(null); setDashboardData(null);
                  setCurrentStep('upload');
                }} variant="ghost">Analyze Another Resume</Button>
              </div>
            </div>
          </motion.div>
        )}

        {currentStep === 'optimizer' && (
          <motion.div key="optimizer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="content-section">
            <div className="container">
              <Button variant="ghost" onClick={() => setCurrentStep('results')} className="back-button">← Back to Results</Button>
              <div className="section-header">
                <h2 data-testid="optimizer-title">Resume Optimizer ✨</h2>
                <p>AI-powered optimization for better ATS match and professional tone</p>
              </div>
              {!optimizerResult ? (
                <div className="action-buttons">
                  <Button data-testid="start-optimization-button" onClick={handleOptimize} disabled={optimizerLoading} className="analyze-btn" size="lg">
                    {optimizerLoading ? (<><Loader2 className="animate-spin" />Optimizing...</>) : (<><Sparkles />Start Optimization</>)}
                  </Button>
                </div>
              ) : (
                <div className="comparison-grid">
                  <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
                    <Card className="comparison-card original-card">
                      <CardHeader><CardTitle data-testid="original-text-title">Original Resume</CardTitle></CardHeader>
                      <CardContent><div className="comparison-text" data-testid="original-text">{optimizerResult.originalText}</div></CardContent>
                    </Card>
                  </motion.div>
                  <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
                    <Card className="comparison-card improved-card">
                      <CardHeader><CardTitle data-testid="improved-text-title">Optimized Resume ✨</CardTitle></CardHeader>
                      <CardContent><div className="comparison-text improved-text" data-testid="improved-text">{optimizerResult.improvedText}</div></CardContent>
                    </Card>
                  </motion.div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {currentStep === 'coverLetter' && (
          <motion.div key="coverLetter" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="content-section">
            <div className="container">
              <Button variant="ghost" onClick={() => setCurrentStep('results')} className="back-button">← Back to Results</Button>
              <div className="section-header">
                <h2 data-testid="cover-letter-title">Cover Letter Generator 📄</h2>
                <p>Create a personalized, professional cover letter tailored to the job</p>
              </div>
              {!coverLetterResult ? (
                <div className="cover-letter-form">
                  <Card>
                    <CardHeader>
                      <CardTitle>Resume Summary</CardTitle>
                      <CardDescription>Brief overview of your experience and skills</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Textarea data-testid="resume-summary-input" placeholder="E.g., Software Engineer with 5 years of experience..."
                        value={resumeSummary} onChange={(e) => setResumeSummary(e.target.value)} rows={6} className="job-textarea" />
                    </CardContent>
                  </Card>
                  <div className="action-buttons">
                    <Button data-testid="generate-cover-letter-button" onClick={handleGenerateCoverLetter}
                      disabled={coverLetterLoading || !resumeSummary.trim()} className="analyze-btn" size="lg">
                      {coverLetterLoading ? (<><Loader2 className="animate-spin" />Generating...</>) : (<><Mail />Generate Cover Letter</>)}
                    </Button>
                  </div>
                </div>
              ) : (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
                  <Card className="cover-letter-result">
                    <CardHeader><CardTitle data-testid="generated-cover-letter-title">Your Personalized Cover Letter</CardTitle></CardHeader>
                    <CardContent><div className="cover-letter-text" data-testid="generated-cover-letter">{coverLetterResult.coverLetter}</div></CardContent>
                  </Card>
                  <div className="action-buttons">
                    <Button onClick={() => { navigator.clipboard.writeText(coverLetterResult.coverLetter); toast.success('Cover letter copied to clipboard!'); }}
                      variant="outline">Copy to Clipboard</Button>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}

        {currentStep === 'dashboard' && (
          <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="content-section">
            <div className="container">
              <Button variant="ghost" onClick={() => setCurrentStep('results')} className="back-button">← Back to Results</Button>
              <div className="section-header">
                <h2 data-testid="dashboard-title">Portfolio Health Dashboard 🧠</h2>
                <p>Comprehensive analysis of your resume's strengths and gaps</p>
              </div>
              {dashboardLoading ? (
                <div className="dashboard-loading"><Loader2 className="animate-spin dashboard-loader" /><p>Loading dashboard...</p></div>
              ) : dashboardData ? (
                <div className="dashboard-grid">
                  <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.1 }}>
                    <Card className="dashboard-card">
                      <CardHeader><CardTitle className="dashboard-card-title"><Target className="dashboard-icon" />Skills Match</CardTitle></CardHeader>
                      <CardContent>
                        <div className="dashboard-value" data-testid="skills-match-value">{dashboardData.skillsMatch}%</div>
                        <Progress value={dashboardData.skillsMatch} className="dashboard-progress" />
                      </CardContent>
                    </Card>
                  </motion.div>
                  <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }}>
                    <Card className="dashboard-card">
                      <CardHeader><CardTitle className="dashboard-card-title"><FileCheck className="dashboard-icon" />Keywords Found</CardTitle></CardHeader>
                      <CardContent>
                        <div className="dashboard-value" data-testid="keywords-found-count">{dashboardData.keywordsFound.length}</div>
                        <ul className="dashboard-list" data-testid="keywords-found-list">
                          {dashboardData.keywordsFound.slice(0, 5).map((keyword, index) => (<li key={index}>{keyword}</li>))}
                        </ul>
                      </CardContent>
                    </Card>
                  </motion.div>
                  <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 }}>
                    <Card className="dashboard-card">
                      <CardHeader><CardTitle className="dashboard-card-title"><TrendingDown className="dashboard-icon" />Missing Keywords</CardTitle></CardHeader>
                      <CardContent>
                        <div className="dashboard-value" data-testid="missing-keywords-count">{dashboardData.missingKeywords.length}</div>
                        <ul className="dashboard-list missing-keywords" data-testid="missing-keywords-list">
                          {dashboardData.missingKeywords.map((keyword, index) => (<li key={index}>{keyword}</li>))}
                        </ul>
                      </CardContent>
                    </Card>
                  </motion.div>
                  <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4 }}>
                    <Card className="dashboard-card">
                      <CardHeader><CardTitle className="dashboard-card-title"><BookOpen className="dashboard-icon" />Suggested Learning Path</CardTitle></CardHeader>
                      <CardContent>
                        <ul className="dashboard-list learning-path" data-testid="learning-path-list">
                          {dashboardData.suggestedLearningPath.map((skill, index) => (
                            <li key={index}><span className="learning-number">{index + 1}</span>{skill}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </motion.div>
                </div>
              ) : (
                <div className="action-buttons">
                  <Button onClick={handleLoadDashboard} className="analyze-btn" size="lg"><BarChart3 />Load Dashboard</Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="app-footer">
        <div className="footer-content">
          <p className="footer-text">Developed by <strong>Sufiyan Khan</strong> | Frontend Developer</p>
          <div className="footer-links">
            <a href="https://sufydev.vercel.app" target="_blank" rel="noopener noreferrer" className="footer-link" data-testid="portfolio-link">
              💼 sufydev.vercel.app
            </a>
            <a href="https://www.linkedin.com/in/sufiyankhan" target="_blank" rel="noopener noreferrer" className="footer-social" aria-label="LinkedIn">
              <Linkedin size={20} />
            </a>
            <a href="https://github.com/sufiyankhan" target="_blank" rel="noopener noreferrer" className="footer-social" aria-label="GitHub">
              <Github size={20} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;