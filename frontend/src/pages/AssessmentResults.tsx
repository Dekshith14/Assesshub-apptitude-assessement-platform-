// Assessment Results Page
import { useEffect, useState, useRef } from 'react';
import html2pdf from 'html2pdf.js';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

import {
  ArrowLeft,
  Loader2,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Trophy,
  Download,
  Eye,
  ShieldAlert,
  AlertTriangle,
  ClipboardList,
  CheckCircle,
  XCircle as XCircleIcon
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { assessmentsAPI, candidatesAPI, resultsAPI, domainsAPI } from '@/lib/api';

interface DetailedResponse {
  questionText: string;
  options: string[];
  correctAnswer: number;
  selectedAnswer: number | null;
  domain: string;
  difficulty: string;
  answeredAt: string;
}

interface CandidateResult {
  id: string;
  name: string;
  email: string;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  overallScore: number | null;
  domainScores: Record<string, any> | null;
  passed: boolean | null;
  submissionMode: 'manual' | 'auto' | null;
  totalQuestions: number | null;
  attemptedQuestions: number | null;
  correctAnswers: number | null;
  incorrectAnswers: number | null;
  unansweredQuestions: number | null;
  tabSwitchCount: number | null;
}

interface Domain {
  id: string;
  name: string;
  slug: string;
}

export default function AssessmentResults() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [assessmentTitle, setAssessmentTitle] = useState('');
  const [candidates, setCandidates] = useState<CandidateResult[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateResult | null>(null);
  const [detailedResponses, setDetailedResponses] = useState<DetailedResponse[]>([]);
  const [loadingDetailed, setLoadingDetailed] = useState(false);
  const [showResultDialog, setShowResultDialog] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (selectedCandidate && showResultDialog) {
      fetchDetailedResponses(selectedCandidate.id);
    }
  }, [selectedCandidate, showResultDialog]);

  const fetchDetailedResponses = async (candidateId: string) => {
    try {
      setLoadingDetailed(true);
      const res = await resultsAPI.getDetailedByCandidate(candidateId);
      setDetailedResponses(res.data || []);
    } catch (error) {
      console.error('Error fetching detailed responses:', error);
    } finally {
      setLoadingDetailed(false);
    }
  };

  useEffect(() => {
    if (user && id) fetchResults();
  }, [user, id]);

  const fetchResults = async () => {
    try {
      setLoading(true);
      if (!id) return;

      const [assessmentRes, candidatesRes, resultsRes, domainsRes] = await Promise.all([
        assessmentsAPI.getById(id),
        candidatesAPI.getByAssessment(id),
        resultsAPI.getByAssessment(id),
        domainsAPI.getAll()
      ]);

      if (assessmentRes?.data) setAssessmentTitle(assessmentRes.data.title);
      setDomains(domainsRes.data || []);

      const candidatesData = candidatesRes?.data || [];
      const resultsData = resultsRes?.data || [];

      const resultsMap: Record<string, any> = {};
      resultsData.forEach((r: any) => { if (r.candidateId) resultsMap[r.candidateId] = r; });

      const combined: CandidateResult[] = candidatesData.map((c: any) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        status: c.status || 'pending',
        startedAt: c.startedAt || null,
        completedAt: c.completedAt || null,
        overallScore: resultsMap[c.id]?.overallScore ?? null,
        domainScores: resultsMap[c.id]?.domainScores ?? null,
        passed: resultsMap[c.id]?.passed ?? null,
        submissionMode: resultsMap[c.id]?.submissionMode ?? null,
        totalQuestions: resultsMap[c.id]?.totalQuestions ?? null,
        attemptedQuestions: resultsMap[c.id]?.attemptedQuestions ?? null,
        correctAnswers: resultsMap[c.id]?.correctAnswers ?? null,
        incorrectAnswers: resultsMap[c.id]?.incorrectAnswers ?? null,
        unansweredQuestions: resultsMap[c.id]?.unansweredQuestions ?? null,
        tabSwitchCount: resultsMap[c.id]?.tabSwitchCount ?? null,
      }));

      setCandidates(combined);
    } catch (error: any) {
      console.error('Error fetching results:', error);
      toast({ title: 'Error', description: 'Failed to load assessment results', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (candidates.length === 0) return;

    // Headers
    const headers = ['Candidate Name', 'Email', 'Status', 'Submission Mode', 'Overall Score (%)', 'Correct', 'Total Questions', 'Passed'];

    // Add domain headers
    activeDomains.forEach(domain => {
      headers.push(`${getDomainName(domain)} (%)`);
    });

    // Data rows
    const rows = candidates.map(c => {
      const row = [
        c.name,
        c.email,
        c.status,
        c.submissionMode || 'manual',
        c.overallScore !== null ? c.overallScore : 'N/A',
        c.correctAnswers !== null ? c.correctAnswers : 'N/A',
        c.totalQuestions !== null ? c.totalQuestions : 'N/A',
        c.passed === null ? 'N/A' : (c.passed ? 'Passed' : 'Failed')
      ];

      // Add domain scores
      activeDomains.forEach(domain => {
        const score = c.domainScores?.[domain];
        if (score === undefined || score === null) {
          row.push('N/A');
        } else {
          const percentage = typeof score === 'object' ? (score as any).percentage : score;
          row.push(percentage);
        }
      });

      return row.join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${assessmentTitle || 'assessment'}_results.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: 'Export started',
      description: 'The results are being downloaded as a CSV file',
    });
  };

  const downloadPDF = async () => {
    if (!reportRef.current || !selectedCandidate) return;

    try {
      setDownloading(true);
      const element = reportRef.current;
      const fileName = `${selectedCandidate.name.replace(/\s+/g, '_')}_Report.pdf`;

      const options = {
        margin: 10,
        filename: fileName,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true,
          logging: false,
          letterRendering: true
        },
        jsPDF: { unit: 'mm', format: 'a4' as const, orientation: 'portrait' as const },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
      };

      const worker = html2pdf().set(options).from(element);
      await worker.save();
      
      toast({
        title: 'Report Downloaded',
        description: 'The candidate report has been saved as a PDF.',
      });
    } catch (error) {
      console.error('PDF generation error:', error);
      toast({
        title: 'Download Failed',
        description: 'Failed to generate PDF report. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setDownloading(false);
    }
  };


  const getDomainName = (key: string) => {
    const domain = domains.find(d => d.id === key || d.slug === key);
    if (domain) return domain.name;
    return key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const activeDomains = Array.from(new Set(
    candidates.flatMap(c => c.domainScores ? Object.keys(c.domainScores) : [])
  ));

  const completedCount = candidates.filter((c) => c.status === 'completed').length;
  const passedCount = candidates.filter((c) => c.passed === true).length;
  const scoredCandidates = candidates
    .map(c => ({ ...c, numericScore: parseFloat(c.overallScore as any) }))
    .filter(c => !isNaN(c.numericScore) && c.overallScore !== null);

  const avgScore =
    scoredCandidates.length > 0
      ? Math.round(
        scoredCandidates.reduce((sum, c) => sum + c.numericScore, 0) /
        scoredCandidates.length
      )
      : 0;

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6">
        <Button variant="ghost" onClick={() => navigate('/dashboard/assessments')} className="mb-2">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Assessments
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold">{assessmentTitle || 'Assessment'} — Results</h1>
            <p className="text-muted-foreground mt-1">View candidate scores and performance</p>
          </div>
          <Button
            onClick={exportToCSV}
            disabled={candidates.length === 0 || loading}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Results (CSV)
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Candidates</p>
                      <p className="text-2xl font-bold">{candidates.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    <div>
                      <p className="text-sm text-muted-foreground">Completed</p>
                      <p className="text-2xl font-bold">{completedCount}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Trophy className="h-5 w-5 text-warning" />
                    <div>
                      <p className="text-sm text-muted-foreground">Passed</p>
                      <p className="text-2xl font-bold">{passedCount}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Score</p>
                      <p className="text-2xl font-bold">{avgScore}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Results Table */}
            {candidates.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No candidates yet</h3>
                  <p className="text-muted-foreground">Share the assessment link to get candidates</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Candidate</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Overall Score</TableHead>
                        {activeDomains.map((domain) => (
                          <TableHead key={domain} className="hidden lg:table-cell">
                            {getDomainName(domain)}
                          </TableHead>
                        ))}
                        <TableHead>Result</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {candidates.map((candidate) => (
                        <TableRow key={candidate.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{candidate.name}</p>
                              <p className="text-sm text-muted-foreground">{candidate.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                candidate.status === 'completed'
                                  ? 'default'
                                  : candidate.status === 'in_progress'
                                    ? 'secondary'
                                    : 'outline'
                              }
                              className={
                                candidate.status === 'completed' && candidate.submissionMode === 'auto'
                                  ? "bg-amber-500 hover:bg-amber-600 text-white"
                                  : "capitalize"
                              }
                            >
                              {candidate.status === 'completed' && candidate.submissionMode === 'auto'
                                ? 'Auto-Completed'
                                : candidate.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {candidate.overallScore !== null ? (
                              <div className="flex flex-col gap-1.5 min-w-[140px]">
                                <div className="flex items-center gap-3">
                                  <Progress value={candidate.overallScore} className="h-2 flex-1" />
                                  <span className="text-sm font-bold w-12 text-right">
                                    {candidate.overallScore}%
                                  </span>
                                </div>
                                <div className="flex justify-between text-[11px] font-medium text-muted-foreground px-0.5">
                                  <span className="flex items-center gap-1">
                                    <span className="text-success font-bold">{candidate.correctAnswers}</span> Correct
                                  </span>
                                  <span>/</span>
                                  <span>{candidate.totalQuestions} Total</span>
                                </div>
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          {activeDomains.map((domain) => {
                            const scoreData = candidate.domainScores?.[domain];
                            if (scoreData === undefined || scoreData === null) {
                              return (
                                <TableCell key={domain} className="hidden lg:table-cell">
                                  <span className="text-sm text-muted-foreground">—</span>
                                </TableCell>
                              );
                            }

                            // Handle both new Object format {correct, total, percentage} and old Number format
                            const isObject = typeof scoreData === 'object';
                            const percentage = isObject ? (scoreData as any).percentage : scoreData;
                            const correct = isObject ? (scoreData as any).correct : null;
                            const total = isObject ? (scoreData as any).total : null;

                            return (
                              <TableCell key={domain} className="hidden lg:table-cell">
                                <div className="flex flex-col gap-1">
                                  <span className="text-sm font-semibold">{percentage}%</span>
                                  {isObject && (
                                    <span className="text-[10px] text-muted-foreground">
                                      {correct} / {total} correct
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                            );
                          })}
                          <TableCell>
                            {candidate.passed !== null ? (
                              candidate.passed ? (
                                <Badge className="bg-success/10 text-success border-success/30">
                                  <CheckCircle2 className="mr-1 h-3 w-3" />
                                  Passed
                                </Badge>
                              ) : (
                                <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/30">
                                  <XCircle className="mr-1 h-3 w-3" />
                                  Failed
                                </Badge>
                              )
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {candidate.tabSwitchCount !== null && candidate.tabSwitchCount > 0 && (
                                <Badge variant="outline" className="border-destructive/40 bg-destructive/5 text-destructive font-bold h-7 px-2">
                                  <ShieldAlert className="h-3 w-3 mr-1" />
                                  {candidate.tabSwitchCount}
                                </Badge>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => {
                                  setSelectedCandidate(candidate);
                                  setShowResultDialog(true);
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-2xl">
                <Eye className="h-6 w-6 text-primary" />
                Candidate Report: {selectedCandidate?.name}
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="font-bold flex items-center gap-2"
                onClick={downloadPDF}
                disabled={downloading || loadingDetailed}
              >
                {downloading ? <Loader2 className="h-4 w-4 animate-spin font-bold" /> : <Download className="h-4 w-4" />}
                {downloading ? 'Generating...' : 'Download PDF'}
              </Button>
            </DialogTitle>
          </DialogHeader>

          {selectedCandidate && (
            <div className="space-y-8 py-4" ref={reportRef}>
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row justify-between gap-6 p-4 bg-muted/30 rounded-2xl border border-border/50">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Email Address</p>
                  <p className="font-semibold text-lg">{selectedCandidate.email}</p>
                </div>
                <div className="space-y-1 sm:text-right">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Method</p>
                  <Badge variant="outline" className="capitalize">
                    {selectedCandidate.submissionMode || 'Manual'} Submission
                  </Badge>
                </div>
                <div className="space-y-1 sm:text-right">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Status</p>
                  {selectedCandidate.passed !== null ? (
                    <Badge className={selectedCandidate.passed ? "bg-success text-white" : "bg-destructive text-white"}>
                      {selectedCandidate.passed ? 'PASSED' : 'FAILED'}
                    </Badge>
                  ) : (
                    <Badge variant="outline">PENDING</Badge>
                  )}
                </div>
              </div>

              {/* Performance Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="bg-primary/5 border-primary/20 shadow-none">
                  <CardContent className="pt-6 text-center p-4">
                    <p className="text-[10px] font-black uppercase text-primary/60 mb-1">Score</p>
                    <p className="text-3xl font-black text-primary">{selectedCandidate.overallScore}%</p>
                  </CardContent>
                </Card>
                <Card className="bg-success/5 border-success/20 shadow-none">
                  <CardContent className="pt-6 text-center p-4">
                    <p className="text-[10px] font-black uppercase text-success/60 mb-1">Correct</p>
                    <p className="text-3xl font-black text-success">{selectedCandidate.correctAnswers}</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted border-border/50 shadow-none">
                  <CardContent className="pt-6 text-center p-4">
                    <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Total</p>
                    <p className="text-3xl font-black">{selectedCandidate.totalQuestions}</p>
                  </CardContent>
                </Card>
                <Card className={cn(
                  "shadow-none",
                  (selectedCandidate.tabSwitchCount || 0) > 0 ? "bg-destructive/5 border-destructive/20" : "bg-muted border-border/50"
                )}>
                  <CardContent className="pt-6 text-center p-4">
                    <div className="flex flex-col items-center">
                      <p className={cn(
                        "text-[10px] font-black uppercase mb-1",
                        (selectedCandidate.tabSwitchCount || 0) > 0 ? "text-destructive/60" : "text-muted-foreground"
                      )}>Tab Switches</p>
                      <div className="flex items-center gap-1">
                        {(selectedCandidate.tabSwitchCount || 0) > 0 && <AlertTriangle className="h-4 w-4 text-destructive" />}
                        <p className={cn(
                          "text-3xl font-black",
                          (selectedCandidate.tabSwitchCount || 0) > 0 ? "text-destructive" : ""
                        )}>{selectedCandidate.tabSwitchCount || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Security Advisory */}
              {(selectedCandidate.tabSwitchCount || 0) > 0 && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-destructive">Security Alert: Tab Switching Detected</h4>
                    <p className="text-xs text-destructive/80 mt-1 leading-relaxed">
                      This candidate attempted to switch browser tabs or windows **{selectedCandidate.tabSwitchCount} times** during the assessment.
                      Frequent tab-switching is a strong indicator of external resource lookups. Use discretion when evaluating the authenticity of the "Correct" answers.
                    </p>
                  </div>
                </div>
              )}

              {/* Domain Breakdown */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                  <ClipboardList className="h-4 w-4 text-primary" />
                  Domain-Wise Analysis
                </h3>
                <div className="grid gap-3">
                  {selectedCandidate.domainScores && Object.entries(selectedCandidate.domainScores).map(([domain, scoreData]) => {
                    const isObject = typeof scoreData === 'object';
                    const percentage = isObject ? (scoreData as any).percentage : scoreData;
                    const correct = isObject ? (scoreData as any).correct : null;
                    const total = isObject ? (scoreData as any).total : null;

                    return (
                      <div key={domain} className="p-4 bg-muted/20 rounded-xl border border-border/50">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-bold text-sm">{getDomainName(domain)}</span>
                          <span className="font-black text-primary">{percentage}%</span>
                        </div>
                        <Progress value={percentage} className="h-2 mb-2" />
                        {isObject && (
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                            Performance: {correct} / {total} correct answers
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Question Breakdown */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-bold flex items-center gap-2 mb-4">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <ClipboardList className="h-3.5 w-3.5 text-primary" />
                  </div>
                  Question-by-Question Breakdown
                </h3>

                {loadingDetailed ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-2" />
                    <p className="text-sm">Loading detailed responses...</p>
                  </div>
                ) : detailedResponses.length === 0 ? (
                  <div className="text-center py-10 bg-muted/20 rounded-xl border border-dashed">
                    <p className="text-sm text-muted-foreground">No detailed responses available for this candidate.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {detailedResponses.map((item, idx) => (
                      <Card key={idx} className={cn(
                        "shadow-none border-l-4",
                        item.selectedAnswer === item.correctAnswer 
                          ? "border-l-success bg-success/5" 
                          : item.selectedAnswer === null 
                            ? "border-l-muted bg-muted/20" 
                            : "border-l-destructive bg-destructive/5"
                      )}>
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start gap-4">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold bg-muted-foreground/10 text-muted-foreground px-1.5 py-0.5 rounded uppercase">
                                Q{idx + 1}
                              </span>
                              <span className="text-[10px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded uppercase">
                                {getDomainName(item.domain)}
                              </span>
                            </div>
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {item.difficulty}
                            </Badge>
                          </div>
                          <CardTitle className="text-base font-semibold leading-relaxed pt-2">
                            {item.questionText}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 pt-2">
                          <div className="grid gap-2">
                            {item.options.map((option, optIdx) => (
                              <div 
                                key={optIdx} 
                                className={cn(
                                  "p-3 rounded-lg text-sm border flex items-center justify-between",
                                  optIdx === item.correctAnswer 
                                    ? "bg-success/10 border-success/30 text-success font-medium" 
                                    : optIdx === item.selectedAnswer 
                                      ? "bg-destructive/10 border-destructive/30 text-destructive font-medium" 
                                      : "bg-background border-border"
                                )}
                              >
                                <div className="flex items-center gap-3">
                                  <span className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold shrink-0">
                                    {String.fromCharCode(65 + optIdx)}
                                  </span>
                                  {option}
                                </div>
                                {optIdx === item.correctAnswer && <CheckCircle className="h-4 w-4 shrink-0" />}
                                {optIdx === item.selectedAnswer && optIdx !== item.correctAnswer && <XCircleIcon className="h-4 w-4 shrink-0" />}
                              </div>
                            ))}
                          </div>
                          <div className="pt-2 flex items-center gap-4 text-[11px] font-medium">
                            {item.selectedAnswer === null ? (
                              <span className="text-muted-foreground bg-muted/50 px-2 py-0.5 rounded">Unanswered</span>
                            ) : item.selectedAnswer === item.correctAnswer ? (
                              <span className="text-success bg-success/10 px-2 py-0.5 rounded flex items-center gap-1">
                                Correct Answer
                              </span>
                            ) : (
                              <span className="text-destructive bg-destructive/10 px-2 py-0.5 rounded flex items-center gap-1">
                                Incorrect Answer
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-4">
                <Button onClick={() => setShowResultDialog(false)} className="px-8">Close Report</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout >
  );
}
