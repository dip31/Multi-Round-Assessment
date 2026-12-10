import { Clock, Shield, Monitor, Maximize2, Minimize2 } from 'lucide-react';
import { useMemo } from 'react';

function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '--:--';
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function CodingHeader({ 
  currentQuestion, 
  totalQuestions, 
  timeRemaining, 
  onFullscreenToggle,
  isFullscreen,
  proctoringStatus,
  questionNumbers,
  onQuestionSelect,
  canNavigate,
  onFinish,
  isFinishing
}) {
  // Derive the warning level from timeRemaining instead of syncing it to state.
  const warningState = useMemo(() => {
    if (timeRemaining === null || timeRemaining === undefined) return 'normal';
    if (timeRemaining <= 300) return 'critical';
    if (timeRemaining <= 600) return 'warning';
    return 'normal';
  }, [timeRemaining]);

  const getTimerColor = () => {
    switch (warningState) {
      case 'critical': return 'text-red-600 animate-pulse';
      case 'warning': return 'text-amber-600';
      default: return 'text-indigo-600';
    }
  };

  const getTimerBg = () => {
    switch (warningState) {
      case 'critical': return 'bg-red-50 border-red-200';
      case 'warning': return 'bg-amber-50 border-amber-200';
      default: return 'bg-indigo-50 border-indigo-200';
    }
  };

  return (
    <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 py-3 border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-[210] shadow-sm">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm">
            <Monitor className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-indigo-600 font-semibold">NIPUNIQ</p>
            <h1 className="text-lg font-black text-slate-900">Coding Assessment</h1>
          </div>
        </div>
        
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50">
          <span className="text-xs font-semibold text-slate-500">Question</span>
          <span className="text-sm font-bold text-slate-900">{currentQuestion} of {totalQuestions}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {canNavigate && questionNumbers.map((num, idx) => (
          <button
            key={num}
            onClick={() => onQuestionSelect?.(idx)}
            disabled={idx === currentQuestion - 1}
            className={`
              w-8 h-8 rounded-xl text-sm font-semibold transition-all
              ${idx === currentQuestion - 1 
                ? 'bg-indigo-600 border border-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-200'}
            `}
            aria-label={`Question ${num}`}
            aria-current={idx === currentQuestion - 1 ? 'true' : 'false'}
          >
            {num}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <div
          className={`flex items-center gap-2 transition-opacity ${
            proctoringStatus === 'active' ? 'opacity-100' : 'opacity-50'
          }`}
        >
          <Shield className={`w-4 h-4 ${proctoringStatus === 'active' ? 'text-emerald-600' : 'text-slate-400'}`} />
          <span className={`text-xs font-medium hidden sm:block ${proctoringStatus === 'active' ? 'text-emerald-700' : 'text-slate-500'}`}>
            {proctoringStatus === 'active' ? 'Proctoring Active' : 'Proctoring Connecting'}
          </span>
        </div>

        <div 
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono text-sm font-semibold ${getTimerBg()} ${getTimerColor()}`}
          role="timer"
          aria-live={warningState === 'critical' ? 'assertive' : 'polite'}
          aria-label={`Time remaining: ${formatTime(timeRemaining)}`}
        >
          <Clock className="w-4 h-4" />
          <span className="tabular-nums min-w-[5ch] text-right">{formatTime(timeRemaining)}</span>
        </div>

        <button
          onClick={onFullscreenToggle}
          className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
        </button>

        <button
          onClick={onFinish}
          disabled={isFinishing}
          className="px-4 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:border-red-300 transition-all font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
          aria-label="Finish coding round early"
        >
          {isFinishing ? 'Finishing...' : 'Finish Round'}
        </button>
      </div>
    </header>
  );
}
