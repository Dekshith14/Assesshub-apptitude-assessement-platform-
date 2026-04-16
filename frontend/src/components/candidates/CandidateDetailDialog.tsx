import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { useEffect, useState } from 'react';
import { resultsAPI, domainsAPI } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Loader2, CheckCircle2, XCircle, Clock, PieChart } from 'lucide-react';

interface CandidateDetailProps {
  candidate: {
    id: string;
    name: string;
    email: string;
    status: string;
    created_at: string;
    started_at: string | null;
    completed_at: string | null;
    assessment_title: string;
    assessment_id: string;
    result?: {
      overall_score: number;
      passed: boolean;
      domainScores?: Record<string, any>;
      submissionMode?: 'manual' | 'auto';
      totalQuestions?: number;
      attemptedQuestions?: number;
      correctAnswers?: number;
      incorrectAnswers?: number;
      unansweredQuestions?: number;
    };
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Domain {
  id: string;
  name: string;
  slug: string;
}

interface DomainScore {
  domain: string;
  score: number;
  total: number;
  percentage: number;
}

const formatDuration = (start: string | null, end: string | null) => {
  if (!start || !end) return null;
  const startTime = new Date(start).getTime();
  const endTime = new Date(end).getTime();
  const diffMs = endTime - startTime;

  if (diffMs <= 0) return '0s';

  const mins = Math.floor(diffMs / 60000);
  const secs = Math.floor((diffMs % 60000) / 1000);

  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
};

export default function CandidateDetailDialog({ candidate, open, onOpenChange }: CandidateDetailProps) {
  const [domainScores, setDomainScores] = useState<DomainScore[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && candidate) {
      if (domains.length === 0) fetchDomains();
      if (candidate.result?.domainScores) {
        processScores(candidate.result.domainScores);
      } else if (candidate.status === 'completed') {
        fetchDomainScores();
      }
    } else {
      setDomainScores([]);
    }
  }, [open, candidate]);

  const processScores = (rawScores: Record<string, any>) => {
    const scores = Object.entries(rawScores).map(
      ([domain, val]) => {
        if (typeof val === 'number') {
          return { domain, score: 0, total: 0, percentage: val };
        }
        const correct = (val as any).correct || 0;
        const total = (val as any).total || 0;
        const percentage = (val as any).percentage !== undefined
          ? (val as any).percentage
          : (total > 0 ? Math.round((correct / total) * 100) : 0);

        return {
          domain,
          score: correct,
          total: total,
          percentage: percentage,
        };
      }
    );
    setDomainScores(scores);
  };

  const fetchDomains = async () => {
    try {
      const response = await domainsAPI.getAll();
      setDomains(response.data || []);
    } catch (err) {
      console.error('Error fetching domains:', err);
    }
  };

  const getDomainName = (key: string) => {
    const domain = domains.find(d => d.id === key || d.slug === key);
    if (domain) return domain.name;
    return key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const fetchDomainScores = async () => {
    if (!candidate) return;
    setLoading(true);
    try {
      const response = await resultsAPI.getByCandidate(candidate.id);
      if (response.data?.domainScores) {
        processScores(response.data.domainScores);
      }
    } catch (error) {
      console.error('Error fetching domain scores:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!candidate) return null;

  const duration = formatDuration(candidate.started_at || candidate.created_at, candidate.completed_at);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-primary" />
            Candidate Performance Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto pr-2 custom-scrollbar">
          {/* Candidate Info */}
          <div className="bg-muted/30 p-4 rounded-xl space-y-3">
            <div>
              <h3 className="text-xl font-bold text-foreground">{candidate.name}</h3>
              <p className="text-sm text-muted-foreground font-medium">{candidate.email}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="bg-background/50 border-primary/20 text-primary uppercase text-[10px] tracking-wider font-bold">
                {candidate.assessment_title}
              </Badge>
              {candidate.status === 'completed' ? (
                candidate.result?.submissionMode === 'auto' ? (
                  <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-200">
                    <Clock className="mr-1 h-3 w-3" /> Auto Submitted
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="bg-success/10 text-success border-success/20">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Completed
                  </Badge>
                )
              ) : candidate.status === 'in_progress' ? (
                <Badge variant="secondary" className="bg-warning/10 text-warning border-warning/20">
                  <Clock className="mr-1 h-3 w-3" /> In Progress
                </Badge>
              ) : (
                <Badge variant="secondary">Pending</Badge>
              )}
            </div>
          </div>

          {/* Timeline & Overall */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-none bg-accent/5">
              <CardContent className="p-4 space-y-2">
                <p className="text-xs text-muted-foreground uppercase font-bold">Timeline</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Started:</span>
                    <span className="font-semibold">{format(new Date(candidate.started_at || candidate.created_at), 'MMM d, p')}</span>
                  </div>
                  {candidate.completed_at && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Finished:</span>
                      <span className="font-semibold">{format(new Date(candidate.completed_at), 'MMM d, p')}</span>
                    </div>
                  )}
                  {duration && (
                    <div className="flex justify-between text-xs pt-1 border-t border-accent/20">
                      <span className="text-muted-foreground font-medium">Total Duration:</span>
                      <span className="font-bold text-primary">{duration}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className={candidate.result?.passed ? "border-success/20 bg-success/5" : "border-destructive/20 bg-destructive/5"}>
              <CardContent className="p-4 flex flex-col justify-center items-center h-full">
                <p className="text-xs text-muted-foreground uppercase font-bold mb-1">Overall Result</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black">{candidate.result?.overall_score ?? 0}%</span>
                  <span className="text-xs font-semibold uppercase">{candidate.result?.passed ? 'Passed' : 'Failed'}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* New Stats Section */}
          {candidate.result && (
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-success/5 border border-success/10 p-3 rounded-lg text-center">
                <p className="text-[10px] uppercase font-bold text-success/70 mb-1">Correct</p>
                <p className="text-xl font-bold text-success">{candidate.result.correctAnswers ?? 0}</p>
              </div>
              <div className="bg-destructive/5 border border-destructive/10 p-3 rounded-lg text-center">
                <p className="text-[10px] uppercase font-bold text-destructive/70 mb-1">Incorrect</p>
                <p className="text-xl font-bold text-destructive">{candidate.result.incorrectAnswers ?? 0}</p>
              </div>
              <div className="bg-muted border p-3 rounded-lg text-center">
                <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Unanswered</p>
                <p className="text-xl font-bold">{candidate.result.unansweredQuestions ?? 0}</p>
              </div>
            </div>
          )}

          {/* Domain Breakdown */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Domain Breakdown</h4>
              {loading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
            </div>

            {candidate.result ? (
              <div className="space-y-5">
                {domainScores.length > 0 ? (
                  domainScores.map((ds) => (
                    <div key={ds.domain} className="space-y-2">
                      <div className="flex justify-between items-end">
                        <span className="text-sm font-semibold">{getDomainName(ds.domain)}</span>
                        <span className="text-xs font-mono font-bold bg-muted px-2 py-0.5 rounded text-primary">
                          {ds.total > 0 ? `${ds.score} / ${ds.total} Questions` : `${ds.percentage}%`}
                        </span>
                      </div>
                      <Progress
                        value={ds.percentage}
                        className="h-2"
                        indicatorClassName={cn(
                          ds.percentage >= 70 ? "bg-success" :
                            ds.percentage >= 40 ? "bg-warning" : "bg-destructive"
                        )}
                      />
                    </div>
                  ))
                ) : !loading && (
                  <div className="text-center py-8 border-2 border-dashed rounded-xl">
                    <p className="text-sm text-muted-foreground italic">No detailed domain data found for this result.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-10 bg-muted/20 rounded-xl border border-dashed">
                <XCircle className="h-10 w-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm font-medium text-muted-foreground">The candidate has not completed the test yet.</p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

