import { create } from 'zustand';
import {
  getEvents, addEvent, updateEvent, deleteEvent,
  getGoals, addGoal, updateGoalProgress, deleteGoal,
  getDailyPlans, getTodayPlan, saveDailyPlans,
  updatePlanStatus, updateTasksInPlan,
} from '../services/database';

const useStore = create((set, get) => ({
  events: [],
  goals: [],
  dailyPlans: {},   // { goalId: [...plans] }
  todaySummary: null,
  isLoading: false,

  // === Events ===
  loadEvents: async () => {
    const events = await getEvents();
    set({ events });
  },

  addEvent: async (event) => {
    await addEvent(event);
    await get().loadEvents();
  },

  updateEvent: async (id, event) => {
    await updateEvent(id, event);
    await get().loadEvents();
  },

  deleteEvent: async (id) => {
    await deleteEvent(id);
    await get().loadEvents();
  },

  // === Goals ===
  loadGoals: async () => {
    const goals = await getGoals();
    set({ goals });
  },

  addGoal: async (goal) => {
    const id = await addGoal(goal);
    await get().loadGoals();
    return id;
  },

  deleteGoal: async (id) => {
    await deleteGoal(id);
    const { dailyPlans } = get();
    const updated = { ...dailyPlans };
    delete updated[id];
    set({ dailyPlans: updated });
    await get().loadGoals();
  },

  updateGoalProgress: async (id, progress) => {
    await updateGoalProgress(id, progress);
    await get().loadGoals();
  },

  // === Daily Plans ===
  loadDailyPlans: async (goalId) => {
    const plans = await getDailyPlans(goalId);
    const parsed = plans.map(p => ({
      ...p,
      tasks: typeof p.tasks === 'string' ? JSON.parse(p.tasks) : p.tasks,
    }));
    set(state => ({ dailyPlans: { ...state.dailyPlans, [goalId]: parsed } }));
    return parsed;
  },

  saveDailyPlans: async (goalId, plans) => {
    await saveDailyPlans(goalId, plans);
    await get().loadDailyPlans(goalId);
  },

  toggleTask: async (goalId, planId, taskIndex) => {
    const plans = get().dailyPlans[goalId] || [];
    const plan = plans.find(p => p.id === planId);
    if (!plan) return;

    const tasks = [...plan.tasks];
    const task = tasks[taskIndex];
    const isObj = typeof task === 'object';
    if (isObj) {
      tasks[taskIndex] = { ...task, done: !task.done };
    } else {
      tasks[taskIndex] = { text: task, done: true };
    }

    await updateTasksInPlan(planId, tasks);

    const done = tasks.filter(t => (typeof t === 'object' ? t.done : false)).length;
    const total = tasks.length;
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;

    // 목표 전체 진척률 갱신
    const allPlans = plans.map(p => p.id === planId ? { ...p, tasks } : p);
    const allDone = allPlans.reduce((acc, p) => acc + p.tasks.filter(t => typeof t === 'object' && t.done).length, 0);
    const allTotal = allPlans.reduce((acc, p) => acc + p.tasks.length, 0);
    const overallProgress = allTotal > 0 ? Math.round((allDone / allTotal) * 100) : 0;

    await updateGoalProgress(goalId, overallProgress);
    await get().loadDailyPlans(goalId);
    await get().loadGoals();
  },

  setTodaySummary: (summary) => set({ todaySummary: summary }),
  setLoading: (val) => set({ isLoading: val }),
}));

export default useStore;
