import { atom } from 'jotai';
import { Task } from './data/tasks';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  walletBalance: number;
  referralCode: string;
  tasksCompleted: number;
  rating: number;
}

export const userAtom = atom<UserProfile | null>(null);
export const tasksAtom = atom<Task[]>([]);
export const loadingAtom = atom<boolean>(true);
