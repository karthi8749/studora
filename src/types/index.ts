export interface Screenshot {
  id: string;
  dataUrl: string;
  caption?: string;
  size?: number;
  mimeType?: string;
  createdAt: number;
}

export interface WebLink {
  id: string;
  title: string;
  url: string;
}

export interface Note {
  id: string;
  topicId: string;
  title: string;
  content: string;
  screenshots: Screenshot[];
  links?: WebLink[];
  createdAt: number;
  updatedAt: number;
}

export interface StudyDayLog {
  minutes: number;
  completed: boolean;
}

export interface Topic {
  id: string;
  title: string;
  description: string;
  courseName?: string;
  isHidden?: boolean;
  /** Opt-in anti-procrastination daily streak & micro-goal tracking (default off for one-time notes) */
  trackGoals?: boolean;
  dailyGoalMinutes?: number;
  dailyMicroGoal?: string;
  targetNoteCount?: number;
  resumeHint?: string;
  studyLog?: Record<string, StudyDayLog>;
  usedFreezeDates?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface ExportPayload {
  version: number;
  exportedAt: number;
  vaultHash?: string;
  topics: Topic[];
  notes: Note[];
}
