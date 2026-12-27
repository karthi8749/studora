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

export interface Topic {
  id: string;
  title: string;
  description: string;
  courseName?: string;
  isHidden?: boolean;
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
