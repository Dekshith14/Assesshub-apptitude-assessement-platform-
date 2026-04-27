import { useEffect, useState, useCallback, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Can } from '@/auth/PermissionContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MagicCard } from '@/components/ui/MagicCard';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { questionsAPI, domainsAPI } from '@/lib/api';
import {
  Upload,
  Search,
  FileQuestion,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  Info,
} from 'lucide-react';
import QuestionDetailDialog from '@/components/questions/QuestionDetailDialog';
import DeleteConfirmDialog from '@/components/questions/DeleteConfirmDialog';
import EditQuestionDialog from '@/components/questions/EditQuestionDialog';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil } from 'lucide-react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

interface Question {
  id: string;
  domain: string;
  domain_id: string;
  domain_name?: string;
  question_text: string;
  options: string[];
  correct_answer: number;
  difficulty: string;
  created_at: string;
}

interface Domain {
  id: string;
  name: string;
  slug: string;
}

export default function Questions() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const canWrite = (user as any)?.permissions?.includes('create_questions') ||
    (user as any)?.permissions?.includes('all') ||
    (user as any)?.roles?.includes('SUPER_ADMIN');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage] = useState(10);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<any[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isAllSelectedGlobally, setIsAllSelectedGlobally] = useState(false);
  const [viewQuestion, setViewQuestion] = useState<Question | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [editQuestion, setEditQuestion] = useState<Question | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[]>([]);
  const [usedInAssessmentsCount, setUsedInAssessmentsCount] = useState(0);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to page 1 on search
      setSelectedIds(new Set());
      setIsAllSelectedGlobally(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchInitialData();
    }
  }, [user]);

  // Refetch when page or filters change
  useEffect(() => {
    if (user && !initialLoading) {
      fetchQuestions();
    }
  }, [currentPage, domainFilter, debouncedSearch]);

  const fetchInitialData = async () => {
    setInitialLoading(true);
    setLoading(true);
    try {
      const isManager = (user as any)?.roles?.includes('MANAGER');
      const isRecruiter = (user as any)?.roles?.includes('RECRUITER');

      let fetchPromise;
      if (isManager) {
        fetchPromise = questionsAPI.getMyDomain({
          page: 1,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter
        });
      } else if (isRecruiter) {
        fetchPromise = questionsAPI.getAssigned({
          page: 1,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter
        });
      } else {
        fetchPromise = questionsAPI.getAll({
          page: 1,
          limit: rowsPerPage,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          search: debouncedSearch || undefined
        });
      }

      const [domainsRes, questionsRes] = await Promise.all([
        domainsAPI.getAll(),
        fetchPromise
      ]);

      setDomains(domainsRes.data || []);
      setTotalCount((questionsRes as any).total || 0);

      const transformedData = (questionsRes.data || []).map((q: any) => ({
        id: q.id,
        domain: q.domain,
        domain_id: q.domainId,
        domain_name: q.domainName,
        question_text: q.questionText,
        options: Array.isArray(q.options) ? q.options : JSON.parse((q.options as string) || '[]'),
        correct_answer: q.correctAnswer,
        difficulty: q.difficulty,
        created_at: q.createdAt,
      }));

      setQuestions(transformedData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setInitialLoading(false);
      setLoading(false);
    }
  };

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const isManager = (user as any)?.roles?.includes('MANAGER');
      const isRecruiter = (user as any)?.roles?.includes('RECRUITER');

      let questionsPromise;
      if (isManager) {
        questionsPromise = questionsAPI.getMyDomain({
          page: currentPage,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter
        });
      } else if (isRecruiter) {
        questionsPromise = questionsAPI.getAssigned({
          page: currentPage,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter
        });
      } else {
        questionsPromise = questionsAPI.getAll({
          page: currentPage,
          limit: rowsPerPage,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          search: debouncedSearch || undefined
        });
      }

      const [questionsRes, domainsRes] = await Promise.all([
        questionsPromise,
        domainsAPI.getAll()
      ]);

      const response = questionsRes as any;
      setTotalCount(response.total || 0);
      setDomains(domainsRes.data || []);

      const transformedData = (response.data || []).map((q: any) => ({
        id: q.id,
        domain: q.domain,
        domain_id: q.domainId,
        domain_name: q.domainName,
        question_text: q.questionText,
        options: Array.isArray(q.options) ? q.options : JSON.parse((q.options as string) || '[]'),
        correct_answer: q.correctAnswer,
        difficulty: q.difficulty,
        created_at: q.createdAt,
      }));
      setQuestions(transformedData);
    } catch (error) {
      console.error('Error fetching questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const parseCSVRow = useCallback((row: string): string[] => {
    const fields: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      const nextChar = row[i + 1];
      if (inQuotes) {
        if (char === '"' && nextChar === '"') { current += '"'; i++; }
        else if (char === '"') inQuotes = false;
        else current += char;
      } else {
        if (char === '"') inQuotes = true;
        else if (char === ',') { fields.push(current.trim()); current = ''; }
        else current += char;
      }
    }
    fields.push(current.trim());
    return fields;
  }, []);

  const parseCSV = useCallback((text: string): any[] => {
    const lines = text.trim().replace(/\r\n/g, '\n').split('\n');
    if (lines.length < 2) throw new Error('CSV must have a header row');
    const headers = parseCSVRow(lines[0]).map((h) => h.toLowerCase());
    const requiredHeaders = ['domain', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer'];
    const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
    if (missingHeaders.length > 0) throw new Error(`Missing: ${missingHeaders.join(', ')}`);

    const domainIndex = headers.indexOf('domain');
    const questionIndex = headers.indexOf('question');
    const optionAIndex = headers.indexOf('option_a');
    const optionBIndex = headers.indexOf('option_b');
    const optionCIndex = headers.indexOf('option_c');
    const optionDIndex = headers.indexOf('option_d');
    const correctIndex = headers.indexOf('correct_answer');
    const difficultyIndex = headers.indexOf('difficulty');

    const parsed: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = parseCSVRow(line);
      const domainSlug = values[domainIndex]?.toLowerCase().replace(/\s+/g, '_');
      const domainName = values[domainIndex];
      const matchingDomain = domains.find(d => d.slug === domainSlug || d.name.toLowerCase() === domainName?.toLowerCase());

      const correctAnswer = parseInt(values[correctIndex]);
      if (isNaN(correctAnswer) || correctAnswer < 0 || correctAnswer > 3) continue;
      const cleanValue = (v: string) => v?.replace(/^"|"$/g, '') || '';
      parsed.push({
        domain: matchingDomain?.slug || domainSlug,
        domain_id: matchingDomain?.id,
        domain_name: matchingDomain?.name || domainName,
        question_text: cleanValue(values[questionIndex]),
        options: [cleanValue(values[optionAIndex]), cleanValue(values[optionBIndex]), cleanValue(values[optionCIndex]), cleanValue(values[optionDIndex])],
        correct_answer: correctAnswer,
        difficulty: difficultyIndex >= 0 ? cleanValue(values[difficultyIndex]) || 'medium' : 'medium',
      });
    }
    return parsed;
  }, [parseCSVRow, domains]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadPreview([]);
    try {
      const text = await file.text();
      const parsed = parseCSV(text);
      setUploadPreview(parsed);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Failed to parse CSV');
    }
  };

  const handleConfirmUpload = async () => {
    if (uploadPreview.length === 0) return;
    setUploading(true);
    try {
      const questionsToInsert = uploadPreview.map((q) => ({
        domain: q.domain,
        domainName: q.domain_name,
        domain_id: q.domain_id,
        questionText: q.question_text,
        options: q.options,
        correctAnswer: q.correct_answer,
        difficulty: q.difficulty,
      }));
      await questionsAPI.bulkCreate(questionsToInsert);
      toast({ title: 'Success!', description: `${questionsToInsert.length} questions imported` });
      setUploadOpen(false);
      setUploadPreview([]);
      fetchQuestions();
    } catch (error) {
      toast({ title: 'Upload failed', variant: 'destructive' });
    } finally { setUploading(false); }
  };

  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const handleDeleteClick = async (ids: string[] | 'all') => {
    if (ids === 'all') {
      setIsDeletingAll(true);
      setDeleteTargetIds([]);
    } else {
      setIsDeletingAll(false);
      setDeleteTargetIds(ids);
    }

    const filters = {
      domainId: domainFilter === 'all' ? undefined : domainFilter,
      search: debouncedSearch || undefined
    };

    const response = await questionsAPI.checkUsage(ids, filters);
    setUsedInAssessmentsCount(response.data.usedCount || 0);
    setDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      const filters = {
        domainId: domainFilter === 'all' ? undefined : domainFilter,
        search: debouncedSearch || undefined
      };

      await questionsAPI.bulkDelete(isDeletingAll ? 'all' : deleteTargetIds, filters);
      fetchQuestions(); // Sync with API count
      setSelectedIds(new Set());
      setIsAllSelectedGlobally(false);
      toast({ title: 'Deleted', description: `Questions removed successfully` });
    } catch (error) {
      toast({ title: 'Error', variant: 'destructive' });
    } finally { setDeleteOpen(false); }
  };

  const downloadTemplate = () => {
    const headers = ['domain', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer', 'difficulty'];
    const exampleRow = ['Arithmetic', 'What is 5 + 7?', '10', '11', '12', '13', '2', 'easy'];
    const csvContent = [headers, exampleRow].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "questions_template.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const domainIdToSlug = domains.reduce((acc, d) => { acc[d.id] = d.slug; return acc; }, {} as Record<string, string>);
  const slugToDomainId = domains.reduce((acc, d) => { acc[d.slug] = d.id; return acc; }, {} as Record<string, string>);

  const totalPages = Math.ceil(totalCount / rowsPerPage);

  if (authLoading || !user) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 min-h-[90px]">
          <div className="flex-1">
            <div className="flex items-center gap-2 h-10 overflow-hidden">
              <h1 className="text-2xl lg:text-3xl font-bold whitespace-nowrap">Question Bank</h1>
              <div className="w-24 h-7 flex items-center">
                {initialLoading ? (
                  <Skeleton className="h-7 w-20 rounded-full" />
                ) : (
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 font-bold px-3 h-7">
                    {totalCount} Total
                  </Badge>
                )}
              </div>
            </div>
            <p className="text-muted-foreground mt-1 h-6">Shared organizational question repository</p>
          </div>
          <div className="flex gap-2">
            {canWrite && selectedIds.size > 0 && (
              <Button variant="destructive" onClick={() => handleDeleteClick(isAllSelectedGlobally ? 'all' : Array.from(selectedIds))}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete ({isAllSelectedGlobally ? totalCount : selectedIds.size})
              </Button>
            )}
            {canWrite && (
              <div className="flex gap-2">
                <Button variant="outline" onClick={downloadTemplate}>
                  <Upload className="mr-2 h-4 w-4 rotate-180" /> Download Template
                </Button>
                <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
                  <DialogTrigger asChild><Button><Upload className="mr-2 h-4 w-4" /> Upload CSV</Button></DialogTrigger>
                  <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Import Questions</DialogTitle>
                      <DialogDescription>CSV columns: domain, question, option_a, option_b, option_c, option_d, correct_answer, difficulty</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6 pt-2">
                    <div 
                      className={cn(
                        "relative border-2 border-dashed rounded-2xl p-8 transition-all duration-300 group flex flex-col items-center justify-center gap-3",
                        uploadPreview.length > 0 ? "border-primary/50 bg-primary/5" : "border-muted-foreground/20 hover:border-primary/50 hover:bg-primary/5"
                      )}
                    >
                      <input
                        type="file"
                        accept=".csv"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        onChange={handleFileUpload}
                        id="csv-upload"
                      />
                      
                      <div className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center bg-primary/10 transition-transform duration-300 group-hover:scale-110",
                        uploadPreview.length > 0 ? "bg-primary text-white" : "text-primary"
                      )}>
                        {uploadPreview.length > 0 ? <CheckCircle2 className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
                      </div>
                      
                      <div className="text-center">
                        <p className="font-bold text-sm">
                          {uploadPreview.length > 0 ? "File Ready for Import" : "Click to upload or drag and drop"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {uploadPreview.length > 0 ? `${uploadPreview.length} questions detected` : "CSV file only (Max 5MB)"}
                        </p>
                      </div>

                      {uploadPreview.length > 0 && (
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-background border rounded-lg text-xs font-bold animate-in fade-in zoom-in-95 duration-300">
                          <FileQuestion className="h-3.5 w-3.5 text-primary" />
                          <span className="truncate max-w-[200px]">
                            {(document.getElementById('csv-upload') as HTMLInputElement)?.files?.[0]?.name || 'dataset.csv'}
                          </span>
                        </div>
                      )}
                    </div>

                    {uploadError && (
                      <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 flex items-start gap-3 animate-in shake-in-1 duration-300">
                        <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-destructive">Upload Error</p>
                          <p className="text-xs text-destructive/80 font-medium leading-relaxed">{uploadError}</p>
                        </div>
                      </div>
                    )}

                    {uploadPreview.length > 0 && (
                      <div className="flex gap-3">
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            setUploadPreview([]);
                            setUploadError(null);
                            const input = document.getElementById('csv-upload') as HTMLInputElement;
                            if (input) input.value = '';
                          }}
                          className="flex-1 font-bold h-11 rounded-xl"
                          disabled={uploading}
                        >
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleConfirmUpload} 
                          disabled={uploading} 
                          className="flex-[2] font-bold h-11 rounded-xl shadow-lg shadow-primary/20"
                        >
                          {uploading ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                          ) : (
                            <>Confirm Import ({uploadPreview.length} Questions)</>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
          </div>
        </div>

        <div className="min-h-[54px]">
          <Card className="bg-primary/5 border-primary/10">
            <CardContent className="p-4 flex items-center gap-3 text-sm font-medium text-primary">
              <Info className="h-5 w-5 shrink-0" />
              <span>
                {(user as any)?.roles?.includes('MANAGER') || (user as any)?.roles?.includes('RECRUITER')
                  ? "This question bank is restricted to your assigned domain and managerial scope."
                  : "This question bank is shared across your entire organization. Any question added by your team is visible here for reuse in assessments."
                }
              </span>
            </CardContent>
          </Card>
        </div>

        {/* Domain Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 min-h-[100px]">
          {initialLoading ? (
            Array(4).fill(0).map((_, i) => (
              <Card key={i} className="h-[92px]"><CardContent className="pt-4 space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-8 w-12" /></CardContent></Card>
            ))
          ) : (
            domains.map((domain: any) => {
              // Try to match by ID or slug for active state
              const isActive = domainFilter === domain.id || domainFilter === domain.slug;
              return (
                <MagicCard
                  key={domain.id}
                  className={cn(
                    "cursor-pointer transition-all h-[92px] border-2",
                    isActive ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border"
                  )}
                  onClick={() => {
                    const nextFilter = isActive ? 'all' : domain.id;
                    setDomainFilter(nextFilter);
                    setCurrentPage(1);
                    setSelectedIds(new Set());
                    setIsAllSelectedGlobally(false);
                  }}
                >
                  <CardContent className="pt-4 flex justify-between items-center w-full">
                    <div className="overflow-hidden">
                      <p className="text-sm text-muted-foreground truncate font-medium">{domain.name}</p>
                      <p className="text-2xl font-bold tabular-nums">{domain.question_count ?? 0}</p>
                    </div>
                  </CardContent>
                </MagicCard>
              );
            })
          )}
        </div>

        {/* Global Selection Banner */}
        {selectedIds.size === questions.length && totalCount > questions.length && (
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex items-center justify-between text-sm animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span>
                All <strong>{questions.length}</strong> questions on this page are selected.{' '}
                {isAllSelectedGlobally ? (
                  <span className="font-bold text-primary">All {totalCount} questions selected.</span>
                ) : (
                  <span>Select all <strong>{totalCount}</strong> questions matching this filter.</span>
                )}
              </span>
            </div>
            {!isAllSelectedGlobally ? (
              <Button
                variant="link"
                size="sm"
                className="font-bold h-7 px-2"
                onClick={() => setIsAllSelectedGlobally(true)}
              >
                Select all {totalCount} questions
              </Button>
            ) : (
              <Button
                variant="link"
                size="sm"
                className="font-bold h-7 px-2 text-muted-foreground"
                onClick={() => {
                  setSelectedIds(new Set());
                  setIsAllSelectedGlobally(false);
                }}
              >
                Clear selection
              </Button>
            )}
          </div>
        )}

        {/* Filters and Table */}
        <div className="flex gap-4 h-10 items-center">
          <Search className="h-5 w-5 text-muted-foreground shrink-0" />
          <Input placeholder="Search shared bank..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="max-w-md h-full" />
        </div>

        <Card className="min-h-[720px] shadow-sm border-border flex flex-col">
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                {canWrite && (
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedIds.size === questions.length && questions.length > 0}
                      onCheckedChange={() => {
                        if (selectedIds.size === questions.length) {
                          setSelectedIds(new Set());
                          setIsAllSelectedGlobally(false);
                        } else {
                          setSelectedIds(new Set(questions.map(q => q.id)));
                        }
                      }}
                    />
                  </TableHead>
                )}
                <TableHead>Domain</TableHead><TableHead>Question</TableHead><TableHead className="text-right">Action</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {loading && questions.length === 0 ? (
                  Array(rowsPerPage).fill(0).map((_, i) => (
                    <TableRow key={i} className="h-16">
                      {canWrite && <TableCell><Skeleton className="h-4 w-4" /></TableCell>}
                      <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-[300px]" /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Skeleton className="h-8 w-8 rounded-md" />
                          <Skeleton className="h-8 w-8 rounded-md" />
                          <Skeleton className="h-8 w-8 rounded-md" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : questions.length === 0 ? (
                  <TableRow className="h-64"><TableCell colSpan={canWrite ? 4 : 3} className="text-center text-muted-foreground">No questions found</TableCell></TableRow>
                ) : (
                  questions.map((q) => (
                    <TableRow key={q.id} className={cn("h-16 transition-colors", loading && "opacity-50")}>
                      {canWrite && <TableCell><Checkbox checked={selectedIds.has(q.id)} onCheckedChange={() => {
                        const next = new Set(selectedIds);
                        if (next.has(q.id)) next.delete(q.id); else next.add(q.id);
                        setSelectedIds(next);
                      }} /></TableCell>}
                      <TableCell><Badge variant="secondary">{q.domain_name || q.domain}</Badge></TableCell>
                      <TableCell className="max-w-md truncate">{q.question_text}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => { setViewQuestion(q); setViewOpen(true); }}><Eye className="h-4 w-4" /></Button>
                          {canWrite && (
                            <>
                              <Button variant="ghost" size="icon" onClick={() => { setEditQuestion(q); setEditOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDeleteClick([q.id])}><Trash2 className="h-4 w-4" /></Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-6">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => {
                      setCurrentPage(p => Math.max(1, p - 1));
                      if (!isAllSelectedGlobally) setSelectedIds(new Set());
                    }}
                    className={cn("cursor-pointer", currentPage === 1 && "pointer-events-none opacity-50")}
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;

                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        isActive={currentPage === pageNum}
                        onClick={() => {
                          setCurrentPage(pageNum);
                          if (!isAllSelectedGlobally) setSelectedIds(new Set());
                        }}
                        className="cursor-pointer"
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                <PaginationItem>
                  <PaginationNext
                    onClick={() => {
                      setCurrentPage(p => Math.min(totalPages, p + 1));
                      if (!isAllSelectedGlobally) setSelectedIds(new Set());
                    }}
                    className={cn("cursor-pointer", currentPage === totalPages && "pointer-events-none opacity-50")}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      <QuestionDetailDialog question={viewQuestion} open={viewOpen} onOpenChange={setViewOpen} />
      <EditQuestionDialog question={editQuestion} domains={domains} open={editOpen} onOpenChange={setEditOpen} onSuccess={fetchQuestions} />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        count={isDeletingAll ? totalCount : deleteTargetIds.length}
        usedInAssessments={usedInAssessmentsCount}
        onConfirm={handleDeleteConfirm}
      />
    </DashboardLayout>
  );
}
