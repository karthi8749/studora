import { Topic } from '../types';

export interface StreakDayCell {
  dateKey: string;
  label: string;
  done: boolean;
  frozen: boolean;
  minutes: number;
  isToday: boolean;
}

export interface TopicStreakStats {
  currentStreak: number;
  longestStreak: number;
  doneToday: boolean;
  todayMinutes: number;
  goalMinutes: number;
  freezesUsedThisWeek: number;
  freezesRemainingThisWeek: number;
  lastActiveDate?: string;
  totalMinutes: number;
  totalActiveDays: number;
  last7Days: StreakDayCell[];
}

export function getLocalDateKey(dateInput: Date | number = new Date()): string {
  const d = typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return getLocalDateKey(dt);
}

function getIsoWeekKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((dt.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getDayShortLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][dt.getDay()];
}

export function computeTopicStreak(topic: Topic, todayKey = getLocalDateKey()): TopicStreakStats {
  const log = topic.studyLog || {};
  const goalMinutes = topic.dailyGoalMinutes && topic.dailyGoalMinutes > 0 ? topic.dailyGoalMinutes : 10;
  const manualFreezes = new Set(topic.usedFreezeDates || []);

  const isDone = (key: string) => {
    const entry = log[key];
    return Boolean(entry && (entry.completed || entry.minutes >= goalMinutes));
  };

  const todayEntry = log[todayKey];
  const todayMinutes = todayEntry?.minutes || 0;
  const doneToday = isDone(todayKey);

  // Build totals & active sorted dates
  const activeDates = Object.keys(log)
    .filter((k) => isDone(k))
    .sort();
  const totalMinutes = Object.values(log).reduce((sum, e) => sum + (e?.minutes || 0), 0);
  const totalActiveDays = activeDates.length;
  const lastActiveDate = activeDates.length > 0 ? activeDates[activeDates.length - 1] : undefined;

  // Walk backward from today (or yesterday if today isn't logged yet) allowing 1 auto freeze per ISO week
  const autoFrozenDates = new Set<string>();
  const usedWeekFreezes = new Set<string>();

  // Respect any explicitly recorded freezes
  for (const fk of manualFreezes) {
    usedWeekFreezes.add(getIsoWeekKey(fk));
  }

  let currentStreak = 0;
  let cursor = doneToday ? todayKey : addDays(todayKey, -1);
  // Don't consume a freeze on today itself; only on past days strictly between active days
  for (let steps = 0; steps < 365; steps++) {
    if (isDone(cursor)) {
      currentStreak++;
      cursor = addDays(cursor, -1);
      continue;
    }
    const wk = getIsoWeekKey(cursor);
    const prevKey = addDays(cursor, -1);
    const canUseFreeze =
      (manualFreezes.has(cursor) || (!usedWeekFreezes.has(wk) && isDone(prevKey)));
    if (canUseFreeze) {
      autoFrozenDates.add(cursor);
      usedWeekFreezes.add(wk);
      currentStreak++;
      cursor = prevKey;
      continue;
    }
    break;
  }

  // Longest streak across history
  let longestStreak = currentStreak;
  let run = 0;
  for (let i = 0; i < activeDates.length; i++) {
    if (i === 0) {
      run = 1;
    } else {
      const prev = activeDates[i - 1];
      const cur = activeDates[i];
      if (addDays(prev, 1) === cur) {
        run++;
      } else if (addDays(prev, 2) === cur) {
        // 1-day gap covered by freeze grace
        run += 2;
      } else {
        run = 1;
      }
    }
    if (run > longestStreak) longestStreak = run;
  }

  const thisWeek = getIsoWeekKey(todayKey);
  const freezesUsedThisWeek = usedWeekFreezes.has(thisWeek) ? 1 : 0;
  const freezesRemainingThisWeek = Math.max(0, 1 - freezesUsedThisWeek);

  const last7Days: StreakDayCell[] = [];
  for (let i = 6; i >= 0; i--) {
    const dk = addDays(todayKey, -i);
    last7Days.push({
      dateKey: dk,
      label: getDayShortLabel(dk),
      done: isDone(dk),
      frozen: !isDone(dk) && (autoFrozenDates.has(dk) || manualFreezes.has(dk)),
      minutes: log[dk]?.minutes || 0,
      isToday: dk === todayKey,
    });
  }

  return {
    currentStreak,
    longestStreak,
    doneToday,
    todayMinutes,
    goalMinutes,
    freezesUsedThisWeek,
    freezesRemainingThisWeek,
    lastActiveDate,
    totalMinutes,
    totalActiveDays,
    last7Days,
  };
}

export function computeOverallTrackedStats(topics: Topic[]) {
  const tracked = topics.filter((t) => Boolean(t.trackGoals));
  if (tracked.length === 0) {
    return {
      trackedCount: 0,
      doneTodayCount: 0,
      bestActiveStreak: 0,
      nextTopic: null as Topic | null,
      nextStats: null as TopicStreakStats | null,
    };
  }

  const todayKey = getLocalDateKey();
  const pairs = tracked.map((topic) => ({
    topic,
    stats: computeTopicStreak(topic, todayKey),
  }));

  const doneTodayCount = pairs.filter((p) => p.stats.doneToday).length;
  const bestActiveStreak = pairs.reduce((m, p) => Math.max(m, p.stats.currentStreak), 0);

  // Pick highest-priority topic to resume: not done today first, highest streak, then most recently updated
  const sorted = [...pairs].sort((a, b) => {
    if (a.stats.doneToday !== b.stats.doneToday) return a.stats.doneToday ? 1 : -1;
    if (b.stats.currentStreak !== a.stats.currentStreak) return b.stats.currentStreak - a.stats.currentStreak;
    return b.topic.updatedAt - a.topic.updatedAt;
  });

  return {
    trackedCount: tracked.length,
    doneTodayCount,
    bestActiveStreak,
    nextTopic: sorted[0].topic,
    nextStats: sorted[0].stats,
  };
}
