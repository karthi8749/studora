import React, { useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileText,
  Flame,
  FolderOpen,
  Image as ImageIcon,
  KeyRound,
  Lock,
  Pencil,
  Play,
  Plus,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { Note, Topic } from '../types';
import { computeOverallTrackedStats, computeTopicStreak } from '../utils/studyStreak';
import { PdfExportModal } from './PdfExportModal';

interface DashboardProps {
  topics: Topic[];
  notes: Note[];
  searchQuery: string;
  vaultUnlocked: boolean;
  hasVaultPassword: boolean;
  onSelectTopic: (topicId: string) => void;
  onSaveTopic: (topic: Omit<Topic, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onToggleHideTopic: (topic: Topic) => void;
  onUnlockOrLock: () => void;
  onChangeVaultPassword: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  topics,
  notes,
  searchQuery,
  vaultUnlocked,
  hasVaultPassword,
  onSelectTopic,
  onSaveTopic,
  onDeleteTopic,
  onToggleHideTopic,
  onUnlockOrLock,
  onChangeVaultPassword,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [pdfTopic, setPdfTopic] = useState<Topic | null>(null);
  const [title, setTitle] = useState('');
  const [courseName, setCourseName] = useState('');
  const [description, setDescription] = useState('');
  const [trackGoals, setTrackGoals] = useState(false);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(10);
  const [dailyMicroGoal, setDailyMicroGoal] = useState('');

  const openCreateModal = () => {
    setEditingTopic(null);
    setTitle('');
    setCourseName('');
    setDescription('');
    setTrackGoals(false);
    setDailyGoalMinutes(10);
    setDailyMicroGoal('');
    setModalOpen(true);
  };

  const openEditModal = (e: React.MouseEvent, topic: Topic) => {
    e.stopPropagation();
    setEditingTopic(topic);
    setTitle(topic.title);
    setCourseName(topic.courseName || '');
    setDescription(topic.description);
    setTrackGoals(Boolean(topic.trackGoals));
    setDailyGoalMinutes(topic.dailyGoalMinutes || 10);
    setDailyMicroGoal(topic.dailyMicroGoal || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSaveTopic(
      {
        title: title.trim(),
        courseName: courseName.trim() || undefined,
        description: description.trim(),
        trackGoals,
        dailyGoalMinutes: trackGoals ? Math.max(1, Number(dailyGoalMinutes) || 10) : undefined,
        dailyMicroGoal: trackGoals ? dailyMicroGoal.trim() || undefined : undefined,
      },
      editingTopic?.id
    );
    setModalOpen(false);
  };

  const hasHiddenTopics = topics.some((t) => t.isHidden);
  const visibleTopics = topics.filter((t) => !(t.isHidden && !vaultUnlocked));
  const trackedOverview = computeOverallTrackedStats(visibleTopics);

  const filteredTopics = visibleTopics.filter((t) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      (t.courseName && t.courseName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="w-full px-4 sm:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Topics
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {(hasHiddenTopics || hasVaultPassword) && (
            <>
              <button
                onClick={onUnlockOrLock}
                title={vaultUnlocked ? 'Lock hidden topics' : 'Unlock hidden topics'}
                aria-label={vaultUnlocked ? 'Lock hidden topics' : 'Unlock hidden topics'}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  vaultUnlocked
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                    : 'bg-white dark:bg-[#1B1E26] border-slate-200 dark:border-slate-800 text-slate-400 hover:text-amber-500 hover:border-amber-500/40'
                }`}
              >
                {vaultUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </button>
              {vaultUnlocked && (
                <button
                  onClick={onChangeVaultPassword}
                  title="Change vault password"
                  aria-label="Change vault password"
                  className="p-2.5 rounded-xl bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-amber-500 hover:border-amber-500/40 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
              )}
            </>
          )}
          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Topic
          </button>
        </div>
      </div>

      {!searchQuery && trackedOverview.trackedCount > 0 && trackedOverview.nextTopic && trackedOverview.nextStats && (
        <div className="mb-6 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/[0.08] via-white to-orange-500/[0.06] dark:from-amber-500/[0.1] dark:via-[#1B1E26] dark:to-orange-500/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Flame className="w-3 h-3" />
                {trackedOverview.bestActiveStreak}d best streak
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {trackedOverview.doneTodayCount}/{trackedOverview.trackedCount} active{' '}
                {trackedOverview.trackedCount === 1 ? 'topic' : 'topics'} done today
              </span>
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {trackedOverview.nextStats.doneToday
                ? `All caught up today! Review "${trackedOverview.nextTopic.title}" anytime.`
                : `Continue "${trackedOverview.nextTopic.title}" — just ${trackedOverview.nextStats.goalMinutes} min to start`}
            </div>
            {trackedOverview.nextTopic.resumeHint && (
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Next step: {trackedOverview.nextTopic.resumeHint}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectTopic(trackedOverview.nextTopic!.id)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-semibold text-xs shadow-md shadow-amber-500/20 shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {trackedOverview.nextStats.doneToday ? 'Open Topic' : 'Resume Now'}
          </button>
        </div>
      )}

      {filteredTopics.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-white/60 dark:bg-[#1B1E26]/60 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {searchQuery ? 'No matching topics found' : 'No topics yet'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? 'Try a different search term.'
              : 'Create your first topic like "Microservices" or "System Design" to start saving Udemy notes.'}
          </p>
          {!searchQuery && (
            <button
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Topic
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTopics.map((topic) => {
            const topicNotes = notes.filter((n) => n.topicId === topic.id);
            const screenshotCount = topicNotes.reduce((acc, n) => acc + n.screenshots.length, 0);
            const topicStreak = topic.trackGoals ? computeTopicStreak(topic) : null;

            return (
              <div
                key={topic.id}
                onClick={() => onSelectTopic(topic.id)}
                className="group relative rounded-2xl bg-white dark:bg-[#1B1E26] border border-slate-200/90 dark:border-slate-800 hover:border-amber-500/60 dark:hover:border-amber-500/50 p-5 shadow-sm hover:shadow-xl hover:shadow-amber-500/5 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        {topic.courseName || 'Udemy Course'}
                      </span>
                      {topicStreak && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            topicStreak.doneToday
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                              : 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25'
                          }`}
                          title={
                            topicStreak.doneToday
                              ? `Done today (${topicStreak.todayMinutes}m)`
                              : `Micro-goal: ${topicStreak.goalMinutes}m today`
                          }
                        >
                          <Flame className="w-2.5 h-2.5" />
                          {topicStreak.currentStreak}d
                          {topicStreak.doneToday ? ' ✓' : ''}
                        </span>
                      )}
                      {topic.isHidden && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-500/15 text-slate-400 border border-slate-500/30">
                          <EyeOff className="w-2.5 h-2.5" />
                          Hidden
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleHideTopic(topic);
                        }}
                        title={topic.isHidden ? 'Unhide topic' : 'Hide topic'}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                      >
                        {topic.isHidden ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        onClick={(e) => openEditModal(e, topic)}
                        title="Edit topic"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete "${topic.title}" and all its notes?`)) {
                            onDeleteTopic(topic.id);
                          }
                        }}
                        title="Delete topic"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-500 transition-colors">
                    {topic.title}
                  </h2>
                  {topic.description && (
                    <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                      {topic.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-amber-500" />
                      {topicNotes.length} {topicNotes.length === 1 ? 'note' : 'notes'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5 text-orange-500" />
                      {screenshotCount} {screenshotCount === 1 ? 'screenshot' : 'screenshots'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">
                      {new Date(topic.updatedAt).toLocaleDateString()}
                    </span>
                    {topicNotes.length > 0 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPdfTopic(topic);
                        }}
                        title="Download PDF"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-500/10 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingTopic ? 'Edit Topic' : 'New Study Topic'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Topic Name *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Microservices"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Udemy Course (Optional)
                </label>
                <input
                  type="text"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="e.g., Master Microservices with Spring Boot"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Short Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are you learning in this topic?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 resize-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#111318]/70 p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={trackGoals}
                    onChange={(e) => setTrackGoals(e.target.checked)}
                    className="mt-0.5 accent-amber-500"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-100">
                      Track daily streak &amp; micro-goals
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      Leave off for one-time writable reference notes.
                    </div>
                  </div>
                </label>

                {trackGoals && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">
                        Daily target (min)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={240}
                        value={dailyGoalMinutes}
                        onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">
                        Micro-goal (optional)
                      </span>
                      <input
                        type="text"
                        value={dailyMicroGoal}
                        onChange={(e) => setDailyMicroGoal(e.target.value)}
                        placeholder="e.g., 1 short lesson"
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20 hover:from-amber-400 hover:to-orange-500 cursor-pointer"
                >
                  {editingTopic ? 'Save Changes' : 'Create Topic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {pdfTopic && (
        <PdfExportModal
          open={Boolean(pdfTopic)}
          topic={pdfTopic}
          notes={notes.filter((n) => n.topicId === pdfTopic.id)}
          onClose={() => setPdfTopic(null)}
        />
      )}
    </div>
  );
};
