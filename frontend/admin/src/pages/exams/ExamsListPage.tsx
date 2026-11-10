import { useState, useEffect } from 'react';
import type { FC } from 'react';
import { BookOpen, Search, ShieldCheck, AlertCircle, RefreshCw, Loader2 } from 'lucide-react';
import { adminExamApi } from '@/services/api/exam.api';
import { API_CONFIG } from '@/constants/config';
import type { AdminExam } from '@/types/api';

const MOCK_ADMIN_EXAMS: AdminExam[] = [
  {
    id: 'exam-cgl',
    category_id: 'SSC',
    name: 'SSC CGL',
    slug: 'ssc-cgl',
    description: 'Combined Graduate Level — for Group B & C posts in Central Ministries.',
    languages: ['en', 'hi'],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'exam-chsl',
    category_id: 'SSC',
    name: 'SSC CHSL',
    slug: 'ssc-chsl',
    description: 'Combined Higher Secondary Level — for LDC, DEO, and PA/SA.',
    languages: ['en', 'hi'],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
];

export const ExamsListPage: FC = () => {
  const [exams, setExams] = useState<AdminExam[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadExams = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (API_CONFIG.USE_MOCK) {
        setExams(MOCK_ADMIN_EXAMS);
        return;
      }
      const remoteExams = await adminExamApi.getAllExams();
      if (remoteExams && remoteExams.length > 0) {
        setExams(remoteExams);
      } else {
        setExams([]);
      }
    } catch (err: any) {
      setError(err.message || 'Unable to sync live exams. Showing cached catalog.');
      setExams(MOCK_ADMIN_EXAMS);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  const categories = ['ALL', ...Array.from(new Set(exams.map((e) => e.category_id).filter(Boolean)))];

  const filtered = exams.filter((e) => {
    const matchesSearch =
      e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.slug.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || e.category_id === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-admin-surface border border-admin-border rounded-xl p-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Exams Catalog</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-blue/15 text-accent-blue border border-accent-blue/30">
              {exams.length} Active Exams
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Authoritative examination syllabus registry connected to <code className="text-blue-400">/api/v1/exams</code>
          </p>
        </div>

        <button
          type="button"
          onClick={loadExams}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-admin-border bg-admin-bg hover:bg-admin-surface text-text-secondary text-xs font-medium transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Live Catalog
        </button>
      </div>

      {/* Notice / Error banner */}
      {error && (
        <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs px-4 py-3 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-admin-surface border border-admin-border rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by exam name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-blue-500 placeholder-slate-500"
          />
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5">
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Category:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat} className="bg-slate-900 text-white">
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Exams Grid */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400 bg-admin-surface border border-admin-border rounded-xl flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-accent-blue" />
          <span>Loading exams from live production backend...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-slate-400 bg-admin-surface border border-admin-border rounded-xl">
          No exams found matching your filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((exam) => (
            <div
              key={exam.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 hover:border-slate-700 transition"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">{exam.name}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                        {exam.slug}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                        {exam.category_id}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Active
                </span>
              </div>

              <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">
                {exam.description}
              </p>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-800/80">
                <span>Languages: {exam.languages?.join(', ').toUpperCase() || 'EN, HI'}</span>
                <span className="font-mono text-[10px] text-slate-600 truncate max-w-[140px]" title={exam.id}>
                  {exam.id}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
