export enum TaskPriority {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
}

export enum TaskTag {
  Work = 'Work',
  Personal = 'Personal',
  Fitness = 'Fitness',
  College = 'College',
}

export enum TaskStatus {
  Pending = 'Pending',
  Completed = 'Completed',
}

export interface Subtask {
  id: string; // UUID
  text: string;
  isDoneBox: boolean;
}

export interface Attachment {
  id: string; // UUID
  type: string; // e.g., 'image/jpeg', 'application/pdf', etc.
  uri: string; // Local device path or remote URL
  name: string; // Display name
}

export interface Task {
  id: string; // UUID
  title: string;
  description?: string;
  tag: TaskTag;
  priority: TaskPriority;
  dueDate: string; // ISO 8601 Date string
  createdAt: string; // ISO 8601 Date string for secondary sort
  status: TaskStatus;
  urlLink?: string;
  subtasks: Subtask[]; // This will be stored as JSON in SQLite
  attachments: Attachment[]; // Stored as JSON in SQLite
}

// Result item when sorting
export interface PrioritizedTask extends Task {
  priorityScore: number;
}
