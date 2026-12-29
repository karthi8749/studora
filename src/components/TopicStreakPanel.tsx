import React, { useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Play,
  Settings2,
  Snowflake,
  Target,
  X,
} from 'lucide-react';
import { Note, Topic } from '../types';
import { computeTopicStreak, getLocalDateKey } from '../utils/studyStreak';

interface TopicStreakPanelProps {
  topic: Topic;
  notes: Note[];
  onUpdateTopic: (patch: Partial<Topic>) => void;
}

export const TopicStreakPanel: React.FC<TopicStreakPanelProps> = ({
  topic,
  notes,
  onUpdateTopic,
}) => {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalMinutes, setGoalMinutes] = useState(topic.dailyGoalMinutes || 10);
  const [microGoal, setMicroGoal] = useState(topic.dailyMicroGoal || '');
  const [targetNotes, setTargetNotes] = useState(topic.targetNoteCount ? String(topic.targetNoteCount) : '');
  const [resumeHint, setResumeHint] = useState(topic.resumeHint || '');

  const todayKey = getLocalDateKey();
  const stats = useMemo(() => computeTopicStreak(topic, todayKey), [topic, todayKey]);
  const latestNoteTitle = notes[0]?.title;
  const displayResume = topic.resumeHint?.trim() || (latestNoteTitle ? `After "${latestNoteTitle}"` : 'Start with 1 tiny step');

  const logMinutes = (addMin: number, forceComplete = false) => {
    const prevLog = topic.studyLog || {};
    const existing = prevLog[todayKey] || { minutes: 0, completed: false };
    const nextMinutes = Math.max(0, existing.minutes + addMin);
    const completed = forceComplete || existing.completed || nextMinutes >= stats.goalMinutes;
    onUpdateTopic({
      studyLog: {
        ...prevLog,
        [todayKey]: { minutes: nextMinutes, completed },
      },
    });
  };

  const toggleDoneToday = () => {
    const prevLog = topic.studyLog || {};
    const existing = prevLog[todayKey] || { minutes: 0, completed: false };
    const nextCompleted = !stats.doneToday;
    onUpdateTopic({
      studyLog: {
        ...prevLog,
        [todayKey]: {
          minutes: nextCompleted ? Math.max(existing.minutes, stats.goalMinutes) : 0,
          completed: nextCompleted,
        },
      },
    });
  };

  const saveGoalSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTarget = Number(targetNotes);
    onUpdateTopic({
      dailyGoalMinutes: Math.max(1, Number(goalMinutes) || 10),
      dailyMicroGoal: microGoal.trim() || undefined,
      targetNoteCount: Number.isFinite(parsedTarget) && parsedTarget > 0 ? Math.floor(parsedTarget) : undefined,
      resumeHint: resumeHint.trim() || undefined,
    });
    setEditingGoal(false);
  };

  const minutePct = Math.min(100, Math.round((stats.todayMinutes / stats.goalMinutes) * 100));
  const noteTargetPct =
    topic.targetNoteCount && topic.targetNoteCount > 0
      ? Math.min(100, Math.round((notes.length / topic.targetNoteCount) * 100))
      : null;

  return (
    <div className="mb-6 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/[0.06] via-white to-orange-500/[0.04] dark:from-amber-500/[0.08] dark:via-[#1B1E26] dark:to-orange-500/[0.05] p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Streak + Resume Hint + Micro-Goal */}
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <Flame className="w-3.5 h-3.5" />
              {stats.currentStreak} day streak
            </span>

            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/25"
              title="Automatically protects your streak if you miss 1 day in a week — zero guilt!"
            >
              <Snowflake className="w-3 h-3" />
              {stats.freezesRemainingThisWeek > 0 ? '1 weekly freeze ready' : 'Freeze used this week'}
            </span>

            {stats.longestStreak > 0 && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Best: {stats.longestStreak}d
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <div className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-100 font-semibold">
              <Target className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{topic.dailyMicroGoal || `Just ${stats.goalMinutes} min today`}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Play className="w-3 h-3 text-orange-500 shrink-0" />
              <span className="truncate">Resume: {displayResume}</span>
            </div>
          </div>

          {/* 7-day strip */}
          <div className="flex items-center gap-1.5 pt-0.5">
            {stats.last7Days.map((day) => (
              <div
                key={day.dateKey}
                title={`${day.dateKey}: ${day.done ? `${day.minutes}m done` : day.frozen ? 'Protected by weekly freeze' : 'Not logged'}`}
                className={`w-7 h-7 rounded-lg flex flex-col items-center justify-center text-[10px] font-bold border transition-all ${
                  day.done
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500 border-amber-400 text-white shadow-sm shadow-amber-500/20'
                    : day.frozen
                      ? 'bg-sky-500/15 border-sky-400/40 text-sky-500'
                      : day.isToday
                        ? 'border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/5'
                        : 'border-slate-200 dark:border-slate-700/80 text-slate-400 bg-white/50 dark:bg-[#111318]/50'
                }`}
              >
                {day.done ? (
                  <Check className="w-3 h-3" />
                ) : day.frozen ? (
                  <Snowflake className="w-3 h-3" />
                ) : (
                  day.label
                )}
              </div>
            ))}
            <span className="ml-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.todayMinutes}/{stats.goalMinutes}m today
            </span>
          </div>
        </div>

        {/* Right: Quick Micro-Session Check-in */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => logMinutes(5)}
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111318] hover:border-amber-500/60 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            +5 min
          </button>
          <button
            type="button"
            onClick={() => logMinutes(10)}
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111318] hover:border-amber-500/60 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            +10 min
          </button>
          <button
            type="button"
            onClick={toggleDoneToday}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              stats.doneToday
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-md shadow-amber-500/20'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            {stats.doneToday ? 'Done Today' : 'Mark Done'}
          </button>
          <button
            type="button"
            onClick={() => {
              setGoalMinutes(topic.dailyGoalMinutes || 10);
              setMicroGoal(topic.dailyMicroGoal || '');
              setTargetNotes(topic.targetNoteCount ? String(topic.targetNoteCount) : '');
              setResumeHint(topic.resumeHint || '');
              setEditingGoal((prev) => !prev);
            }}
            title="Edit micro-goal settings"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111318] text-slate-400 hover:text-amber-500 hover:border-amber-500/40 transition-colors cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slim progress bars */}
      <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Today&apos;s micro-goal</span>
            <span className="tabular-nums font-medium">{minutePct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
              style={{ width: `${minutePct}%` }}
            />
          </div>
        </div>

        {noteTargetPct !== null && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Notes milestone</span>
              <span className="tabular-nums font-medium">
                {notes.length}/{topic.targetNoteCount} ({noteTargetPct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${noteTargetPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Inline Goal Customization */}
      {editingGoal && (
        <form
          onSubmit={saveGoalSettings}
          className="mt-4 pt-4 border-t border-slate-200/70 dark:border-slate-700/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
        >
          <label className="space-y-1 block">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Daily Target (min)</span>
            <input
              type="number"
              min={1}
              max={240}
              value={goalMinutes}
              onChange={(e) => setGoalMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#111318] border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </label>
          <label className="space-y-1 block">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Bite-Sized Micro-Goal</span>
            <input
              type="text"
              value={microGoal}
              onChange={(e) => setMicroGoal(e.target.value)}
              placeholder="e.g., 1 lesson or 2 screenshots"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#111318] border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </label>
          <label className="space-y-1 block">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Resume Point</span>
            <input
              type="text"
              value={resumeHint}
              onChange={(e) => setResumeHint(e.target.value)}
              placeholder="e.g., Step 07 — Circuit Breaker"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#111318] border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </label>
          <label className="space-y-1 block">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Notes Milestone (optional)</span>
            <input
              type="number"
              min={1}
              value={targetNotes}
              onChange={(e) => setTargetNotes(e.target.value)}
              placeholder="e.g., 15"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#111318] border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </label>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onUpdateTopic({ trackGoals: false })}
              className="text-xs text-slate-500 hover:text-red-500 cursor-pointer"
            >
              Turn off goals for this topic (one-time note)
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingGoal(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer"
              >
                Save Goal
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
