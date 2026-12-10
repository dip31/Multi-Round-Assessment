import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

/**
 * CodingResultPage — dedicated result page for the coding round.
 * Fetches per-problem submission data and renders a summary.
 * Route: /coding/result
 */
export default function CodingResultPage() {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/coding/results');
        setSubmissions(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        // Fallback: try to pull from localStorage if API not available
        const stored = localStorage.getItem('coding_submissions');
        if (stored) {
          try { setSubmissions(JSON.parse(stored)); } catch { /* Ignore malformed cached results. */ }
        } else {
          setError(e.response?.data?.detail || 'Could not load coding results.');
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const overallScore = submissions.length
    ? submissions.reduce((sum, s) => sum + (s.score ?? 0), 0) / submissions.length
    : 0;

  const getScoreColor = (score) => {
    if (score >= 0.8) return 'text-emerald-600';
    if (score >= 0.5) return 'text-amber-600';
    return 'text-red-600';
  };

  const getStatusBadge = (status) => {
    const map = {
      accepted: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      wrong_answer: 'border-red-200 bg-red-50 text-red-700',
      runtime_error: 'border-orange-200 bg-orange-50 text-orange-700',
      time_limit_exceeded: 'border-amber-200 bg-amber-50 text-amber-700',
      compilation_error: 'border-purple-200 bg-purple-50 text-purple-700',
    };
    return map[status] ?? 'border-slate-200 bg-slate-50 text-slate-600';
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <div className="coding-result-page min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-8">

        {/* Header */}
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-indigo-600">Coding Round Complete</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-900">Your Results</h1>
        </div>

        {/* Overall score card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Overall Score</p>
          <p className={`mt-2 text-6xl font-black ${getScoreColor(overallScore)}`}>
            {Math.round(overallScore * 100)}%
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {submissions.length} problem{submissions.length !== 1 ? 's' : ''} attempted
          </p>
        </div>

        {/* Error state */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Per-problem breakdown */}
        {submissions.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">Problem Breakdown</h2>
            {submissions.map((sub, idx) => (
              <div
                key={sub.submission_id ?? idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{sub.title ?? `Problem ${idx + 1}`}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Language: <span className="capitalize text-slate-700">{sub.language ?? '—'}</span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ${getStatusBadge(sub.status)}`}>
                      {sub.status?.replace(/_/g, ' ') ?? 'unknown'}
                    </span>
                    <span className={`text-2xl font-black ${getScoreColor(sub.score ?? 0)}`}>
                      {Math.round((sub.score ?? 0) * 100)}%
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs text-slate-600">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="uppercase tracking-[0.15em] text-slate-500">Tests Passed</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {sub.test_cases_passed ?? '—'} / {sub.total_test_cases ?? '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="uppercase tracking-[0.15em] text-slate-500">Exec Time</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {sub.execution_time != null ? `${sub.execution_time.toFixed(2)}s` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="uppercase tracking-[0.15em] text-slate-500">Submission ID</p>
                    <p className="mt-1 font-semibold text-slate-900">{sub.submission_id ?? '—'}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="uppercase tracking-[0.15em] text-slate-500">Submitted At</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {sub.submitted_at
                        ? new Date(sub.submitted_at).toLocaleTimeString()
                        : '—'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : !error ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            No submissions found for this round.
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex-1 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Dashboard
          </button>
          <button
            onClick={() => navigate('/interview')}
            className="flex-1 rounded-2xl bg-indigo-600 px-6 py-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Continue to Interview Round →
          </button>
        </div>

      </div>
    </div>
  );
}
