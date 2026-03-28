import React, { createContext, useContext, useEffect, useState } from 'react';
import * as crypto from 'expo-crypto';
import { getDBConnection, initDatabase } from './db';
import { Task, TaskPriority, PrioritizedTask } from '../types';

interface TasksContextType {
  tasks: PrioritizedTask[];
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => Promise<void>;
  updateTask: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  refreshTasks: () => Promise<void>;
  isLoading: boolean;
}

const TasksContext = createContext<TasksContextType | undefined>(undefined);

export const TasksProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tasks, setTasks] = useState<PrioritizedTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initialize DB and load tasks on mount
    const setup = async () => {
      await initDatabase();
      await refreshTasks();
      setIsLoading(false);
    };
    setup();
  }, []);

  const getPriorityScore = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.High:
        return 3;
      case TaskPriority.Medium:
        return 2;
      case TaskPriority.Low:
        return 1;
      default:
        return 0;
    }
  };

  const calculatePriorities = (rawTasks: Task[]): PrioritizedTask[] => {
    return rawTasks.map((t) => ({
      ...t,
      priorityScore: getPriorityScore(t.priority),
    })).sort((a, b) => {
      // 1. Primary Sort: Priority Score (Highest first)
      if (a.priorityScore !== b.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      // 2. Secondary Sort: Due Date (Closest first)
      const dateA = new Date(a.dueDate).getTime();
      const dateB = new Date(b.dueDate).getTime();
      if (dateA !== dateB) {
        return dateA - dateB;
      }
      // 3. Tertiary Sort: Created At (Newest first)
      const createdA = new Date(a.createdAt).getTime();
      const createdB = new Date(b.createdAt).getTime();
      return createdB - createdA;
    });
  };

  const refreshTasks = async () => {
    try {
      const db = await getDBConnection();
      const result = await db.getAllAsync<any>('SELECT * FROM tasks');
      const parsedTasks: Task[] = result.map((row) => ({
        ...row,
        subtasks: JSON.parse(row.subtasks),
        attachments: JSON.parse(row.attachments),
      }));
      setTasks(calculatePriorities(parsedTasks));
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    }
  };

  const addTask = async (taskInput: Omit<Task, 'id' | 'createdAt'>) => {
    try {
      const db = await getDBConnection();
      const newTask: Task = {
        ...taskInput,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };

      await db.runAsync(
        `INSERT INTO tasks (id, title, description, tag, priority, dueDate, createdAt, status, urlLink, subtasks, attachments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newTask.id,
          newTask.title,
          newTask.description || '',
          newTask.tag,
          newTask.priority,
          newTask.dueDate,
          newTask.createdAt,
          newTask.status,
          newTask.urlLink || '',
          JSON.stringify(newTask.subtasks),
          JSON.stringify(newTask.attachments),
        ]
      );
      await refreshTasks();
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  const updateTask = async (task: Task) => {
    try {
      const db = await getDBConnection();
      await db.runAsync(
        `UPDATE tasks SET title = ?, description = ?, tag = ?, priority = ?, dueDate = ?, status = ?, urlLink = ?, subtasks = ?, attachments = ? WHERE id = ?`,
        [
          task.title,
          task.description || '',
          task.tag,
          task.priority,
          task.dueDate,
          task.status,
          task.urlLink || '',
          JSON.stringify(task.subtasks),
          JSON.stringify(task.attachments),
          task.id,
        ]
      );
      await refreshTasks();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      const db = await getDBConnection();
      await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
      await refreshTasks();
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  return (
    <TasksContext.Provider value={{ tasks, addTask, updateTask, deleteTask, refreshTasks, isLoading }}>
      {children}
    </TasksContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error('useTasks must be used within a TasksProvider');
  }
  return context;
};
