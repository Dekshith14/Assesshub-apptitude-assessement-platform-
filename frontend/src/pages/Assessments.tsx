import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import ExpiryStatus from '@/components/ExpiryStatus';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { assessmentsAPI, candidatesAPI, domainsAPI } from '@/lib/api';
import {
  Plus,
  ClipboardList,
  Link as LinkIcon,
  Users,
  Clock,
  Loader2,
  Copy,
  ExternalLink,
  MoreVertical,
  Trash2,
  User as UserIcon,
  Calendar,
  CheckSquare,
  Settings,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Shield,
  Layout,
  Info
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';

interface Assessment {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  questions_config: Record<string, any>;
  thresholds: Record<string, number>;
  security_config: Record<string, any>;
  share_token: string;
  isActive: boolean;
  status: 'active' | 'inactive' | 'completed';
  created_at: string;
  expiresAt?: string | null;
  candidate_count?: number;
  creator_name?: string;
  creator_email?: string;
  creator_role?: string;
  instructions?: string | null;
}

export default function Assessments() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [domains, setDomains] = useState<any[]>([]);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
  const [isEditingInstructions, setIsEditingInstructions] = useState(false);
  const [editedInstructions, setEditedInstructions] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);

  // Memoized fetch function for re-use
  const fetchAssessments = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const [assessmentsResponse, candidatesResponse, domainsResponse] = await Promise.all([
        assessmentsAPI.getAll(),
        candidatesAPI.getAll(),
        domainsAPI.getAll()
      ]);

      if (domainsResponse.data) setDomains(domainsResponse.data);

      // Count candidates per assessment
      const candidateCounts = (candidatesResponse.data || []).reduce((acc: Record<string, number>, candidate: any) => {
        acc[candidate.assessmentId] = (acc[candidate.assessmentId] || 0) + 1;
        return acc;
      }, {});

      const transformedAssessments = (assessmentsResponse.data || []).map((a: any) => ({
        id: a.id,
        title: a.title,
        description: a.description,
        duration_minutes: a.durationMinutes || a.duration_minutes,
        questions_config: (a.questionsConfig || a.questions_config) as Record<string, number>,
        thresholds: (a.thresholds || a.thresholds_config) as Record<string, number>,
        share_token: a.shareToken || a.share_token,
        isActive: a.isActive !== undefined ? a.isActive : a.is_active,
        status: a.status || (a.isActive ? 'active' : 'inactive'),
        created_at: a.createdAt,
        expiresAt: a.expiresAt || a.expires_at,
        security_config: a.securityConfig || a.security_config || {},
        candidate_count: candidateCounts[a.id] || 0,
        creator_name: a.creatorName,
        creator_email: a.creatorEmail,
        creator_role: a.creatorRole,
        instructions: a.instructions
      }));

      setAssessments(transformedAssessments);
    } catch (error) {
      console.error('Error fetching assessments:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchAssessments();

      // REAL-TIME UPDATE: Refetch every 30 seconds
      const interval = setInterval(() => fetchAssessments(false), 30000);

      // Refetch when page gains focus
      const handleFocus = () => fetchAssessments(false);
      window.addEventListener('focus', handleFocus);

      return () => {
        clearInterval(interval);
        window.removeEventListener('focus', handleFocus);
      };
    }
  }, [user, fetchAssessments]);

  const copyShareLink = (shareToken?: string) => {
    if (!shareToken) {
      toast({
        title: 'Error',
        description: 'No share link available for this assessment',
        variant: 'destructive',
      });
      return;
    }
    const link = `${window.location.origin}/test/${shareToken}`;
    navigator.clipboard.writeText(link);
    toast({
      title: 'Link copied!',
      description: 'Assessment link copied to clipboard',
    });
  };

  const deleteAssessment = async (id: string) => {
    try {
      await assessmentsAPI.delete(id);
      setAssessments(prev => prev.filter(a => a.id !== id));
      toast({
        title: 'Assessment deleted',
        description: 'The assessment has been removed',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete assessment',
        variant: 'destructive',
      });
    }
  };

  const updateAssessmentStatus = async (id: string, newStatus: 'active' | 'inactive' | 'completed') => {
    try {
      await assessmentsAPI.update(id, {
        status: newStatus,
        isActive: newStatus === 'active'
      });

      setAssessments(prev => prev.map(a =>
        a.id === id ? { ...a, status: newStatus, isActive: newStatus === 'active' } : a
      ));

      toast({
        title: 'Status updated',
        description: `Assessment marked as ${newStatus}`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update status',
        variant: 'destructive',
      });
    }
  };

  const getTotalQuestions = (config: Record<string, any>) => {
    return Object.values(config || {}).reduce((sum, value) => {
      if (typeof value === 'object' && value !== null) {
        return sum + Object.values(value).reduce((dSum: number, count: any) => dSum + (Number(count) || 0), 0);
      }
      return sum + (Number(value) || 0);
    }, 0);
  };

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
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold">Assessments</h1>
            <p className="text-muted-foreground mt-1">
              Create and manage your aptitude tests
            </p>
          </div>
          <Button onClick={() => navigate('/dashboard/assessments/new')}>
            <Plus className="mr-2 h-4 w-4" />
            Create Assessment
          </Button>
        </div>

        {/* Assessments Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : assessments.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12">
              <div className="text-center">
                <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
                  <ClipboardList className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No assessments yet</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  Create your first assessment to start evaluating candidates.
                </p>
                <Button onClick={() => navigate('/dashboard/assessments/new')}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Assessment
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {assessments.map((assessment) => (
              <Card key={assessment.id} className="card-hover border-border/50 flex flex-col h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className={cn(
                          "text-[10px] font-bold uppercase tracking-wider py-0 px-2 h-5",
                          assessment.status === 'active' ? "border-green-500 text-green-500" :
                            assessment.status === 'completed' ? "border-blue-500 text-blue-500" :
                              "border-muted-foreground text-muted-foreground"
                        )}>
                          {assessment.status}
                        </Badge>
                        {assessment.creator_role && (
                          <Badge variant="secondary" className="text-[10px] py-0 px-2 h-5 bg-primary/5 text-primary border-primary/10">
                            {assessment.creator_role}
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg truncate font-bold">{assessment.title}</CardTitle>
                      <div className="min-h-[20px]">
                        {assessment.description ? (
                          <CardDescription className="mt-1 line-clamp-1">
                            {assessment.description}
                          </CardDescription>
                        ) : (
                          <div className="mt-1 h-5" />
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => copyShareLink(assessment.share_token)}>
                          <Copy className="mr-2 h-4 w-4" />
                          Copy Link
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => window.open(`/test/${assessment.share_token}`, '_blank')}
                        >
                          <ExternalLink className="mr-2 h-4 w-4" />
                          Preview Test
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateAssessmentStatus(assessment.id, assessment.status === 'active' ? 'inactive' : 'active')}>
                          <ClipboardList className="mr-2 h-4 w-4" />
                          Mark as {assessment.status === 'active' ? 'Inactive' : 'Active'}
                        </DropdownMenuItem>
                        {assessment.status !== 'completed' && (
                          <DropdownMenuItem onClick={() => updateAssessmentStatus(assessment.id, 'completed')}>
                            <CheckSquare className="mr-2 h-4 w-4" />
                            Mark as Completed
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => {
                          setSelectedAssessment(assessment);
                          setShowSettingsDialog(true);
                        }}>
                          <Settings className="mr-2 h-4 w-4" />
                          View Settings
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive font-bold"
                          onClick={() => deleteAssessment(assessment.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 flex-1 flex flex-col">
                  <div className="grid grid-cols-2 gap-3 pb-2 border-b border-border/50">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{assessment.duration_minutes} min</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <ClipboardList className="h-3.5 w-3.5" />
                      <span>{getTotalQuestions(assessment.questions_config)} questions</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      <span>{assessment.candidate_count} candidates</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{format(new Date(assessment.created_at), 'MMM dd, yyyy')}</span>
                    </div>
                  </div>

                  <div className="min-h-[32px] flex items-center">
                    {assessment.expiresAt ? (
                      <ExpiryStatus expiryDate={assessment.expiresAt} className="px-2 py-0.5" />
                    ) : (
                       <div className="h-1 w-full" />
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 group">
                      <div className="p-1.5 bg-muted rounded-full group-hover:bg-primary/10 transition-colors">
                        <UserIcon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-muted-foreground font-medium mb-0.5">Created By</span>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold leading-tight">{assessment.creator_name || 'System'}</span>
                          {assessment.creator_email && (
                            <span className="text-[10px] text-muted-foreground truncate max-w-[150px]">{assessment.creator_email}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 mt-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 font-bold h-9 rounded-lg"
                      onClick={() => navigate(`/dashboard/assessments/${assessment.id}/results`)}
                    >
                      View Results
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 font-bold h-9 rounded-lg"
                      onClick={() => copyShareLink(assessment.share_token)}
                    >
                      Copy Link
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* View Settings Dialog */}
      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
              Assessment Settings
            </DialogTitle>
            <DialogDescription>
              Detailed configuration for "{selectedAssessment?.title}"
            </DialogDescription>
          </DialogHeader>

          {selectedAssessment && (
            <div className="space-y-6 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground uppercase font-semibold">Duration</span>
                  <div className="flex items-center gap-2 font-medium">
                    <Clock className="h-4 w-4 text-primary" />
                    {selectedAssessment.duration_minutes} Minutes
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground uppercase font-semibold">Created On</span>
                  <div className="flex items-center gap-2 font-medium">
                    <Calendar className="h-4 w-4 text-primary" />
                    {format(new Date(selectedAssessment.created_at), 'MMM dd, yyyy')}
                  </div>
                </div>
                {selectedAssessment.expiresAt && (
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground uppercase font-semibold">Assessment Deadline</span>
                    <div>
                      <ExpiryStatus expiryDate={selectedAssessment.expiresAt} />
                    </div>
                  </div>
                )}
              </div>
              
              {/* Instructions Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Info className="h-4 w-4 text-primary" />
                    Custom Instructions
                  </h3>
                  {!isEditingInstructions ? (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 text-xs font-bold text-primary"
                      onClick={() => {
                        setIsEditingInstructions(true);
                        setEditedInstructions(selectedAssessment.instructions || '');
                      }}
                    >
                      Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-7 text-xs font-bold"
                        onClick={() => setIsEditingInstructions(false)}
                        disabled={saveLoading}
                      >
                        Cancel
                      </Button>
                      <Button 
                        size="sm" 
                        className="h-7 text-xs font-bold"
                        onClick={async () => {
                          setSaveLoading(true);
                          try {
                            await assessmentsAPI.update(selectedAssessment.id, { instructions: editedInstructions });
                            toast({ title: 'Instructions updated', description: 'Changes saved successfully.' });
                            setAssessments(prev => prev.map(a => 
                              a.id === selectedAssessment.id ? { ...a, instructions: editedInstructions } : a
                            ));
                            setSelectedAssessment(prev => prev ? { ...prev, instructions: editedInstructions } : null);
                            setIsEditingInstructions(false);
                          } catch (err) {
                            toast({ title: 'Error', description: 'Failed to save instructions.', variant: 'destructive' });
                          } finally {
                            setSaveLoading(false);
                          }
                        }}
                        disabled={saveLoading}
                      >
                        {saveLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Save'}
                      </Button>
                    </div>
                  )}
                </div>
                {isEditingInstructions ? (
                  <Textarea 
                    value={editedInstructions}
                    onChange={(e) => setEditedInstructions(e.target.value)}
                    placeholder="Enter custom instructions..."
                    className="min-h-[120px] font-medium text-sm"
                  />
                ) : (
                  <div className="bg-muted/10 p-4 rounded-xl border border-border/50 font-medium text-sm whitespace-pre-wrap min-h-[60px]">
                    {selectedAssessment.instructions || (
                      <span className="text-muted-foreground italic font-normal">No custom instructions provided.</span>
                    )}
                  </div>
                )}
              </div>

              {/* Question Distribution */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                  <Layout className="h-4 w-4 text-primary" />
                  Question Distribution
                </h3>
                <div className="grid gap-4">
                   {Object.entries(selectedAssessment.questions_config).map(([domainId, config]) => {
                    const domain = domains.find(d => d.id === domainId);
                    const domainName = domain?.name || domainId;

                    // Handle both old and new config formats
                    const counts = typeof config === 'object'
                      ? config
                      : { total: config };

                    return (
                      <div key={domainId} className="bg-muted/30 p-3 rounded-lg border border-border/50">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-bold text-sm">{domainName}</span>
                          <Badge variant="outline" className="font-bold bg-background">
                            {Object.values(counts).reduce((a: any, b: any) => Number(a) + Number(b), 0) as number} Total
                          </Badge>
                        </div>
                        {typeof config === 'object' && (
                          <div className="flex gap-4">
                            {['easy', 'medium', 'hard']
                              .filter(diff => (config as any)[diff] > 0)
                              .map(diff => (
                                <div key={diff} className="flex items-center gap-1.5">
                                  <div className={cn(
                                    "w-2 h-2 rounded-full",
                                    diff === 'easy' ? "bg-green-500" : diff === 'medium' ? "bg-amber-500" : "bg-red-500"
                                  )} />
                                  <span className="text-xs capitalize font-medium">{diff}: {(config as any)[diff]}</span>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Thresholds */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                  <CheckSquare className="h-4 w-4 text-primary" />
                  Passing Thresholds
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-primary/5 rounded-lg border border-primary/10">
                    <div className="text-xs text-muted-foreground font-semibold mb-1 uppercase">Overall Score</div>
                    <div className="text-2xl font-black text-primary">{Number(selectedAssessment.thresholds.overall)}%</div>
                  </div>
                  {Object.entries(selectedAssessment.thresholds)
                    .filter(([domainId]) => domainId !== 'overall')
                    .map(([domainId, threshold]) => (
                      <div key={domainId} className="p-3 bg-muted/30 rounded-lg border border-border/50">
                        <div className="text-xs text-muted-foreground font-semibold mb-1 uppercase truncate">
                          {String(domains.find(d => d.id === domainId)?.name || domainId)}
                        </div>
                        <div className="text-lg font-bold">{Number(threshold)}%</div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Security Settings */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                   <Shield className="h-4 w-4 text-primary" />
                  Security Configuration
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                  {[
                    { label: 'Disable Right-Click', key: 'disableRightClick' },
                    { label: 'Disable Copy-Paste', key: 'disableCopyPaste' },
                    { label: 'Fullscreen Required', key: 'fullscreenRequired' },
                    { label: 'Monitor Window Resize', key: 'monitorWindowResize' },
                    { label: 'Detect DevTools', key: 'detectDevTools' },
                    { label: 'Disable Print Screen', key: 'disablePrintScreen' },
                    { label: 'Auto-Submit on Violation', key: 'autoSubmitOnViolation' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0 sm:even:border-l sm:even:pl-6 sm:even:border-b-0 sm:odd:border-b">
                      <span className="text-sm font-medium">{item.label}</span>
                      {selectedAssessment.security_config[item.key] ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-muted-foreground/30" />
                      )}
                    </div>
                  ))}
                  <div className="flex items-center justify-between py-2 sm:pl-6 sm:even:border-l sm:even:pl-6">
                    <span className="text-sm font-medium">Max Tab Switches</span>
                    <Badge variant="secondary" className="font-bold">
                      {selectedAssessment.security_config.maxTabSwitchWarnings || 3}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
