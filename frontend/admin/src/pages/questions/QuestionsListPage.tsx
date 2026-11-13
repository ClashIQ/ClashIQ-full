import { useState, useEffect, useMemo, type ChangeEvent } from 'react';
import type { FC } from 'react';
import {
  Upload,
  FileJson,
  CheckCircle2,
  AlertCircle,
  Search,
  Download,
  Check,
  ChevronDown,
  ChevronUp,
  Archive,
  Send,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { UploadQuestionDTO } from '@/types/question.types';
import defaultQuestions from '@/mock/questions.json';
import { adminQuestionApi } from '@/services/api/question.api';
import { API_CONFIG } from '@/constants/config';

const STORAGE_KEY = 'examarena_question_bank';

export const QuestionsListPage: FC = () => {
  const [questions, setQuestions] = useState<UploadQuestionDTO[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return defaultQuestions as UploadQuestionDTO[];
      }
    }
    return defaultQuestions as UploadQuestionDTO[];
  });

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<UploadQuestionDTO[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [expandedExplanation, setExpandedExplanation] = useState<Record<number, boolean>>({});

  // Fetch live questions from backend if configured
  const fetchLiveQuestions = async () => {
    if (API_CONFIG.USE_MOCK) return;
    setIsLoading(true);
    try {
      const res = await adminQuestionApi.getQuestions({ per_page: 100 });
      if (res?.questions && res.questions.length > 0) {
        const mapped: UploadQuestionDTO[] = res.questions.map((q: any) => ({
          id: q.id,
          exam_code: q.exam_code || 'SSC CGL',
          subject: q.subject || 'General Studies',
          topic: q.topic || 'General',
          section: q.section || '',
          source_year: q.source_year || '',
          question_type: q.question_type || 'MCQ_SINGLE',
          difficulty: q.difficulty || 'MEDIUM',
          question_text: q.question_text,
          marks: q.marks ?? 2,
          negative_marks: q.negative_marks ?? 0.5,
          status: q.status || 'PUBLISHED',
          options: (q.options || []).map((opt: any) => ({
            id: opt.id,
            label: opt.option_label || opt.label || 'A',
            text: opt.option_text || opt.text || '',
            is_correct: Boolean(opt.is_correct),
          })),
          explanation: q.explanation || '',
        }));
        setQuestions(mapped);
      }
    } catch (err: any) {
      console.warn('Backend question fetch failed, using local fallback:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveQuestions();
  }, []);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
  }, [questions]);

  // Handle direct file selection
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setJsonText(text);
      validateAndPreview(text);
    };
    reader.readAsText(file);
  };

  const validateAndPreview = (text: string) => {
    setParseError(null);
    setParsedPreview(null);
    setUploadSuccess(null);

    if (!text.trim()) {
      setParseError('Please paste JSON or choose a file.');
      return;
    }

    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setParseError('Root of JSON must be an array of question objects [ {...}, {...} ].');
        return;
      }

      if (parsed.length === 0) {
        setParseError('The array is empty. Please provide at least one question.');
        return;
      }

      // Basic schema check
      for (let i = 0; i < parsed.length; i++) {
        const q = parsed[i];
        if (!q.question_text || !q.exam_code || !Array.isArray(q.options)) {
          setParseError(`Question at index ${i} is missing "question_text", "exam_code", or "options".`);
          return;
        }
        const hasCorrect = q.options.some((opt: { is_correct?: boolean }) => opt.is_correct === true);
        if (!hasCorrect) {
          setParseError(`Question ${i + 1} ("${q.question_text.slice(0, 30)}...") has no option marked with "is_correct": true.`);
          return;
        }
      }

      setParsedPreview(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
      setParseError(`JSON Syntax Error: ${message}`);
    }
  };

  const handleConfirmImport = async () => {
    if (!parsedPreview) return;

    if (!API_CONFIG.USE_MOCK) {
      try {
        const result = await adminQuestionApi.bulkImport(parsedPreview);
        setUploadSuccess(result.total_imported > 0
          ? "Imported " + result.total_imported + " of " + result.total_processed + " questions."
          : null);
        setParseError(result.errors?.join('\n') || null);
        setJsonText('');
        setParsedPreview(null);
        void fetchLiveQuestions();
        return;
      } catch (err: any) {
        setParseError(`Backend Import Error: ${err.message || 'Failed to persist to backend'}`);
        return;
      }
    }

    setQuestions((prev) => [...parsedPreview, ...prev]);
    setUploadSuccess(`Successfully imported ${parsedPreview.length} questions into the bank!`);
    setJsonText('');
    setParsedPreview(null);
    setTimeout(() => {
      setIsUploadOpen(false);
      setUploadSuccess(null);
      fetchLiveQuestions();
    }, 1200);
  };

  const handleToggleStatus = async (q: UploadQuestionDTO) => {
    if (!q.id) {
      setActionMessage('This question does not have a backend ID to update.');
      setTimeout(() => setActionMessage(null), 3000);
      return;
    }

    const isPublished = q.status === 'PUBLISHED';
    setActionLoading((prev) => ({ ...prev, [q.id!]: true }));
    setActionMessage(null);

    try {
      if (isPublished) {
        await adminQuestionApi.archiveQuestion(q.id);
        setQuestions((prev) =>
          prev.map((item) => (item.id === q.id ? { ...item, status: 'ARCHIVED' } : item))
        );
        setActionMessage('Question archived successfully.');
      } else {
        await adminQuestionApi.publishQuestion(q.id);
        setQuestions((prev) =>
          prev.map((item) => (item.id === q.id ? { ...item, status: 'PUBLISHED' } : item))
        );
        setActionMessage('Question published successfully.');
      }
    } catch (err: any) {
      setActionMessage(`Operation failed: ${err.message || 'Server error'}`);
    } finally {
      setActionLoading((prev) => ({ ...prev, [q.id!]: false }));
      setTimeout(() => setActionMessage(null), 3000);
    }
  };

  const toggleExplanation = (index: number) => {
    setExpandedExplanation((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  // Derive unique subjects
  const subjects = useMemo(() => {
    const list = Array.from(new Set(questions.map((q) => q.subject))).filter(Boolean);
    return ['ALL', ...list];
  }, [questions]);

  // Filtered Questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchSearch =
        searchTerm === '' ||
        q.question_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.exam_code.toLowerCase().includes(searchTerm.toLowerCase());

      const matchSubject = selectedSubject === 'ALL' || q.subject === selectedSubject;
      const matchDifficulty =
        selectedDifficulty === 'ALL' || q.difficulty?.toUpperCase() === selectedDifficulty;
      const matchStatus =
        selectedStatus === 'ALL' || (q.status || 'PUBLISHED').toUpperCase() === selectedStatus;

      return matchSearch && matchSubject && matchDifficulty && matchStatus;
    });
  }, [questions, searchTerm, selectedSubject, selectedDifficulty, selectedStatus]);

  // Export JSON template
  const downloadSampleTemplate = () => {
    const sample = [
      {
        exam_code: 'SSC CGL',
        subject: 'General Intelligence',
        topic: 'Analogy',
        section: 'Tier 1',
        source_year: '2024',
        question_type: 'MCQ_SINGLE',
        difficulty: 'EASY',
        question_text: 'Needle : Sew :: Pen : ?',
        marks: 2.0,
        negative_marks: 0.5,
        options: [
          { label: 'A', text: 'Paper', is_correct: false },
          { label: 'B', text: 'Ink', is_correct: false },
          { label: 'C', text: 'Write', is_correct: true },
          { label: 'D', text: 'Author', is_correct: false },
        ],
        explanation: 'A needle is used to sew; a pen is used to write.',
      },
    ];

    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'examarena_question_template.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-admin-surface border border-admin-border rounded-xl p-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-text-primary tracking-tight">Question Bank</h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-accent-blue/15 text-accent-blue border border-accent-blue/30">
              {questions.length} Items Total
            </span>
          </div>
          <p className="text-sm text-text-secondary mt-1">
            Authoritative examination questions mapped across SSC, Railways, Banking, and State Government.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={fetchLiveQuestions}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-admin-border bg-admin-bg hover:bg-admin-surface text-text-secondary text-xs font-medium transition"
            title="Refresh from Production Backend"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={downloadSampleTemplate}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-admin-border bg-admin-bg hover:bg-admin-surface text-text-secondary text-xs font-medium transition"
          >
            <Download className="w-3.5 h-3.5 text-accent-blue" />
            Template (.JSON)
          </button>

          <button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent-purple hover:bg-accent-purple/90 text-white text-xs font-semibold shadow-sm transition"
          >
            <Upload className="w-3.5 h-3.5" />
            Bulk Import Questions
          </button>
        </div>
      </div>

      {/* Action Notification Toast */}
      {actionMessage && (
        <div className="p-3 bg-accent-blue/10 border border-accent-blue/30 text-accent-blue text-xs rounded-lg flex items-center justify-between">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-xs hover:underline">Dismiss</button>
        </div>
      )}

      {/* Bulk Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-admin-surface border border-admin-border rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-admin-border flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
                  <FileJson className="w-5 h-5 text-accent-purple" />
                  Bulk Question Importer
                </h3>
                <p className="text-xs text-text-secondary mt-1">
                  Download the JSON template, enter the questions and answer key from your paper, then upload the file or paste the JSON. Use the exam name from the dashboard and fill in subject and topic for each question.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsUploadOpen(false);
                  setParsedPreview(null);
                  setParseError(null);
                }}
                className="text-text-muted hover:text-text-primary text-xl font-bold p-1"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* File Upload Zone */}
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-2">
                  Choose JSON File
                </label>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="block w-full text-xs text-text-secondary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-accent-purple/20 file:text-accent-purple hover:file:bg-accent-purple/30 cursor-pointer"
                />
              </div>

              {/* Paste JSON Zone */}
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-2">
                  Or Paste JSON Text Directly
                </label>
                <textarea
                  rows={8}
                  value={jsonText}
                  onChange={(e) => {
                    setJsonText(e.target.value);
                    validateAndPreview(e.target.value);
                  }}
                  placeholder='[ { "exam_code": "SSC CGL", "question_text": "...", "options": [...] } ]'
                  className="w-full bg-admin-bg border border-admin-border rounded-xl p-3 text-xs font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-purple"
                />
              </div>

              {/* Error Box */}
              {parseError && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-status-error/10 border border-status-error/30 text-status-error text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="whitespace-pre-line">{parseError}</span>
                </div>
              )}

              {/* Success Box */}
              {uploadSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-status-success/10 border border-status-success/30 text-status-success text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{uploadSuccess}</span>
                </div>
              )}

              {/* Valid Preview Summary */}
              {parsedPreview && (
                <div className="p-4 rounded-xl bg-admin-bg/80 border border-admin-border space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-text-primary">
                    <span className="flex items-center gap-1.5 text-status-success">
                      <CheckCircle2 className="w-4 h-4" /> Validated JSON Payload
                    </span>
                    <span>{parsedPreview.length} questions parsed</span>
                  </div>
                  <div className="text-xs text-text-secondary">
                    First question:{' '}
                    <span className="text-text-primary font-medium">
                      "{parsedPreview[0].question_text?.slice(0, 60)}..."
                    </span>{' '}
                    ({parsedPreview[0].exam_code})
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-admin-border bg-admin-bg/40 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsUploadOpen(false);
                  setParsedPreview(null);
                  setParseError(null);
                }}
                className="px-4 py-2 rounded-lg border border-admin-border text-xs font-medium text-text-secondary hover:bg-admin-surface transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!parsedPreview}
                onClick={handleConfirmImport}
                className="px-5 py-2 rounded-lg bg-status-success hover:bg-status-success/90 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-sm transition"
              >
                Confirm & Import into Bank
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-admin-surface border border-admin-border rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search questions by text, topic, or exam code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-admin-bg border border-admin-border rounded-lg text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-blue"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-admin-bg border border-admin-border rounded-lg px-2.5 py-1.5">
            <span className="text-[11px] text-text-muted uppercase font-semibold">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-xs text-text-primary focus:outline-none cursor-pointer"
            >
              <option value="ALL">All</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          {/* Subject Filter */}
          <div className="flex items-center gap-1.5 bg-admin-bg border border-admin-border rounded-lg px-2.5 py-1.5">
            <span className="text-[11px] text-text-muted uppercase font-semibold">Subject:</span>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="bg-transparent text-xs text-text-primary focus:outline-none cursor-pointer"
            >
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Filter */}
          <div className="flex items-center gap-1.5 bg-admin-bg border border-admin-border rounded-lg px-2.5 py-1.5">
            <span className="text-[11px] text-text-muted uppercase font-semibold">Difficulty:</span>
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="bg-transparent text-xs text-text-primary focus:outline-none cursor-pointer"
            >
              <option value="ALL">All</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-12 text-center text-text-muted bg-admin-surface border border-admin-border rounded-xl flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-accent-blue" />
            <span>Fetching questions from live production backend...</span>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="p-12 text-center text-text-muted bg-admin-surface border border-admin-border rounded-xl">
            No questions found matching your filter criteria.
          </div>
        ) : (
          filteredQuestions.map((q, index) => {
            const isEasy = q.difficulty?.toUpperCase() === 'EASY';
            const isMedium = q.difficulty?.toUpperCase() === 'MEDIUM';
            const isPublished = q.status !== 'ARCHIVED';
            const isMutating = q.id ? Boolean(actionLoading[q.id]) : false;

            return (
              <div
                key={q.id || index}
                className="bg-admin-surface border border-admin-border rounded-xl p-5 md:p-6 space-y-4 hover:border-accent-blue/40 transition-colors"
              >
                {/* Meta Badges */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-admin-border/60 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-accent-blue/15 text-accent-blue border border-accent-blue/30">
                      {q.exam_code}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-admin-bg border border-admin-border text-text-secondary">
                      {q.subject}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-admin-bg border border-admin-border text-text-muted">
                      {q.topic}
                    </span>
                    {q.section && (
                      <span className="text-[11px] text-text-muted hidden md:inline">
                        • {q.section}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    {/* Status badge */}
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                        isPublished
                          ? 'bg-status-success/15 text-status-success border border-status-success/30'
                          : 'bg-status-warning/15 text-status-warning border border-status-warning/30'
                      }`}
                    >
                      {isPublished ? 'PUBLISHED' : 'ARCHIVED'}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                        isEasy
                          ? 'bg-status-success/15 text-status-success border border-status-success/30'
                          : isMedium
                          ? 'bg-status-warning/15 text-status-warning border border-status-warning/30'
                          : 'bg-status-error/15 text-status-error border border-status-error/30'
                      }`}
                    >
                      {q.difficulty}
                    </span>
                    <span className="text-text-muted">
                      +{q.marks ?? 2} / -{q.negative_marks ?? 0.5} marks
                    </span>

                    {/* Publish / Archive Toggle button */}
                    {q.id && (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(q)}
                        disabled={isMutating}
                        className={`ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition border ${
                          isPublished
                            ? 'bg-status-error/10 border-status-error/30 text-status-error hover:bg-status-error/20'
                            : 'bg-status-success/10 border-status-success/30 text-status-success hover:bg-status-success/20'
                        } disabled:opacity-50`}
                      >
                        {isMutating ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : isPublished ? (
                          <>
                            <Archive className="w-3 h-3" />
                            Archive
                          </>
                        ) : (
                          <>
                            <Send className="w-3 h-3" />
                            Publish
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Question Text */}
                <div className="text-sm md:text-base font-medium text-text-primary leading-relaxed">
                  {q.question_text}
                </div>

                {/* Options Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {q.options.map((opt) => (
                    <div
                      key={opt.label}
                      className={`flex items-center gap-3 p-3 rounded-lg border text-xs transition-colors ${
                        opt.is_correct
                          ? 'bg-status-success/10 border-status-success/40 text-text-primary'
                          : 'bg-admin-bg/60 border-admin-border text-text-secondary'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                          opt.is_correct
                            ? 'bg-status-success text-white'
                            : 'bg-admin-surface text-text-muted border border-admin-border'
                        }`}
                      >
                        {opt.is_correct ? <Check className="w-3 h-3" /> : opt.label}
                      </span>
                      <span className="font-medium">{opt.text}</span>
                    </div>
                  ))}
                </div>

                {/* Collapsible Explanation */}
                {q.explanation && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => toggleExplanation(index)}
                      className="inline-flex items-center gap-1.5 text-xs text-accent-blue hover:text-accent-blueLight font-medium"
                    >
                      <span>
                        {expandedExplanation[index] ? 'Hide Explanation' : 'View Explanation'}
                      </span>
                      {expandedExplanation[index] ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {expandedExplanation[index] && (
                      <div className="mt-2 p-3.5 rounded-lg bg-admin-bg/80 border border-admin-border text-xs text-text-secondary leading-relaxed">
                        <strong className="text-text-primary block mb-1">Explanation:</strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
