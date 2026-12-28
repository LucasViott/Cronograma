export type Prio = 'alta' | 'media' | 'baixa';
export type Status = 'done' | 'late' | 'pending';

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  start: string;
  end: string;
  cat: string;
  carteira: string;
  prio: Prio;
  notes: string;
  done: boolean;
  updatedAt?: number;
}

export interface PlannedTaskItem extends TaskItem {
  date: string;
  endDate?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  role: 'member' | 'leader';
  color: string;
  cargo: string;
  email: string;
  carteiras: string[];
  photo: string;
  passwordHash: string;
  lastActivityAt: string;
  updatedAt?: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  action: 'created' | 'updated';
  taskTitle: string;
  taskDate: string;
  byUserId: string;
  at: string;
  seen: boolean;
}

export interface AppData {
  users: Record<string, UserProfile>;
  daily: Record<string, TaskItem[]>;
  planned: PlannedTaskItem[];
  deletedUserIds: string[];
  deletedTaskIds: Record<string, number>;
  notifications: NotificationItem[];
  carteiras: string[];
  /** Última decisão sobre cada carteira. Sem isso, a exclusão era desfeita na sincronização seguinte. */
  carteiraLog?: Record<string, { on: boolean; at: number }>;
}

export type Tab = 'daily' | 'week' | 'month' | 'planned' | 'dashboard' | 'team' | 'settings';

export interface UIState {
  tab: Tab;
  date: string;
  cal: { year: number; month: number };
  userId: string | null;
  viewId: string | null;
  plannedFilter: 'all' | Status;
  carteira: string;
  cat: string;
  period: 'week' | 'month';
  periodRef: string;
  quick: string;
  filt: boolean;
  showDone: boolean;
  bell: boolean;
  collapsed: boolean;
}

export type SyncStatus = 'ok' | 'saving' | 'offline' | 'local';
