import { useMemo, useSyncExternalStore } from "react";
import { addDays, todayISO } from "./format";

// In-memory demo data layer. It mirrors the Supabase schema in supabase/supabase.sql
// (memberships, payments, trainer_assignments, progress_logs, health_records,
// exercise_plans, profiles) so screens written against this store can be re-pointed
// at Supabase later with minimal change. Everything here is client-side demo state.

export type MemberStatus = "active" | "inactive" | "frozen";
export type PaymentStatus = "paid" | "unpaid" | "overdue" | "waived";

export type Member = {
  id: string;
  name: string;
  phone: string;
  email: string;
  gender?: "male" | "female" | "other";
  dob?: string;
  joinDate: string;
  membershipType: string;
  status: MemberStatus;
  trainerId: string | null;
  lastCheckIn: string | null;
  emergencyContact?: string;
};

export type Trainer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  bio?: string;
};

export type Manager = {
  id: string;
  name: string;
  phone: string;
  email: string;
};

export type Payment = {
  id: string;
  memberId: string;
  amount: number;
  status: PaymentStatus;
  method?: string;
  dueDate: string;
  paidAt: string | null;
};

export type ProgressLog = {
  id: string;
  memberId: string;
  weekStart: string;
  weightKg: number;
  workoutCompletion: number; // 0-100
  energyLevel: number; // 1-10
  notes?: string;
};

export type HealthRecord = {
  memberId: string;
  bloodPressure?: string;
  diabetes?: boolean;
  heartConditions?: string;
  injuries?: string;
  medications?: string;
  allergies?: string;
  notes?: string;
  updatedAt: string;
};

export type ExercisePlan = {
  id: string;
  memberId: string;
  trainerId: string;
  title: string;
  description?: string;
  days: string[]; // e.g. ["Mon: Push", "Wed: Pull"]
  createdAt: string;
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  kind: "fee" | "assignment" | "progress" | "system" | "ai";
  createdAt: string;
  read: boolean;
};

type StoreState = {
  gymName: string;
  members: Member[];
  trainers: Trainer[];
  managers: Manager[];
  payments: Payment[];
  progressLogs: ProgressLog[];
  healthRecords: HealthRecord[];
  exercisePlans: ExercisePlan[];
  notifications: AppNotification[];
};

let uid = 1000;
function nextId(prefix: string) {
  uid += 1;
  return `${prefix}-${uid}`;
}

const MONTHLY_FEE = 4500;

function seed(): StoreState {
  const trainers: Trainer[] = [
    { id: "tr-1", name: "Sara Ahmed", phone: "+92 300 1112233", email: "sara@fitcore.pk", specialization: "Strength & conditioning", bio: "8 years coaching powerlifting and general strength." },
    { id: "tr-2", name: "Bilal Raza", phone: "+92 301 4455667", email: "bilal@fitcore.pk", specialization: "Fat loss & HIIT", bio: "Transformation specialist, nutrition-led programming." },
    { id: "tr-3", name: "Hina Tariq", phone: "+92 333 7788990", email: "hina@fitcore.pk", specialization: "Mobility & rehab", bio: "Physio background, post-injury return to training." }
  ];

  const managers: Manager[] = [
    { id: "mg-1", name: "Operations Manager", phone: "+92 302 1234567", email: "ops@fitcore.pk" }
  ];

  const memberSeed: Array<[string, string, MemberStatus, string | null, number]> = [
    ["Ali Khan", "Premium", "active", "tr-1", 2],
    ["Ayesha Malik", "Standard", "active", "tr-2", 1],
    ["Usman Sheikh", "Premium", "active", "tr-1", 0],
    ["Fatima Noor", "Standard", "active", "tr-3", 5],
    ["Hamza Iqbal", "Basic", "inactive", null, 21],
    ["Zainab Ali", "Premium", "active", "tr-2", 3],
    ["Omar Farooq", "Standard", "active", null, 16],
    ["Maryam Javed", "Basic", "frozen", "tr-3", 9],
    ["Bilal Hassan", "Premium", "active", "tr-1", 1],
    ["Sana Riaz", "Standard", "active", "tr-2", 4]
  ];

  const members: Member[] = memberSeed.map(([name, type, status, trainerId, lastCheckInDays], i) => ({
    id: `mb-${i + 1}`,
    name,
    phone: `+92 31${i} 555${1000 + i}`,
    email: `${name.split(" ")[0].toLowerCase()}@example.com`,
    gender: i % 2 === 0 ? "male" : "female",
    joinDate: addDays(todayISO(), -(30 + i * 18)),
    membershipType: type,
    status,
    trainerId,
    lastCheckIn: status === "active" ? addDays(todayISO(), -lastCheckInDays) : addDays(todayISO(), -lastCheckInDays)
  }));

  const payments: Payment[] = members.flatMap((m, i) => {
    const list: Payment[] = [];
    // last month - paid
    list.push({
      id: nextId("pay"),
      memberId: m.id,
      amount: MONTHLY_FEE,
      status: "paid",
      method: "cash",
      dueDate: addDays(todayISO(), -30),
      paidAt: addDays(todayISO(), -28)
    });
    // this month - mix of statuses
    const thisStatus: PaymentStatus = i % 4 === 0 ? "overdue" : i % 3 === 0 ? "unpaid" : "paid";
    list.push({
      id: nextId("pay"),
      memberId: m.id,
      amount: MONTHLY_FEE,
      status: thisStatus,
      method: thisStatus === "paid" ? "card" : undefined,
      dueDate: thisStatus === "overdue" ? addDays(todayISO(), -6) : addDays(todayISO(), 4),
      paidAt: thisStatus === "paid" ? addDays(todayISO(), -2) : null
    });
    return list;
  });

  const progressLogs: ProgressLog[] = members.slice(0, 6).flatMap((m, i) => [
    { id: nextId("prog"), memberId: m.id, weekStart: addDays(todayISO(), -14), weightKg: 80 - i, workoutCompletion: 70 + i, energyLevel: 6 + (i % 4), notes: "Consistent week." },
    { id: nextId("prog"), memberId: m.id, weekStart: addDays(todayISO(), -7), weightKg: 79.2 - i, workoutCompletion: 75 + i, energyLevel: 7, notes: "Felt stronger on squats." }
  ]);

  const healthRecords: HealthRecord[] = [
    { memberId: "mb-1", bloodPressure: "120/80", diabetes: false, injuries: "Old right knee sprain", allergies: "None", notes: "Avoid deep lunges early.", updatedAt: addDays(todayISO(), -10) },
    { memberId: "mb-4", bloodPressure: "130/85", diabetes: true, medications: "Metformin", notes: "Monitor energy in fasted sessions.", updatedAt: addDays(todayISO(), -4) }
  ];

  const exercisePlans: ExercisePlan[] = [
    { id: nextId("plan"), memberId: "mb-1", trainerId: "tr-1", title: "Strength Base – Phase 1", description: "4-week linear progression.", days: ["Mon: Squat + Push", "Wed: Deadlift + Pull", "Fri: Bench + Accessories"], createdAt: addDays(todayISO(), -12) },
    { id: nextId("plan"), memberId: "mb-2", trainerId: "tr-2", title: "Fat Loss Circuit", description: "HIIT + full body.", days: ["Mon: Full body", "Tue: HIIT 20m", "Thu: Full body", "Sat: Conditioning"], createdAt: addDays(todayISO(), -8) }
  ];

  const notifications: AppNotification[] = [
    { id: nextId("ntf"), title: "Fee due soon", body: "Your monthly fee is due in 4 days.", kind: "fee", createdAt: addDays(todayISO(), -1), read: false },
    { id: nextId("ntf"), title: "New plan assigned", body: "Sara Ahmed shared a new strength plan with you.", kind: "assignment", createdAt: addDays(todayISO(), -2), read: false },
    { id: nextId("ntf"), title: "Great progress!", body: "Your workout completion hit 80% this week.", kind: "progress", createdAt: addDays(todayISO(), -3), read: true }
  ];

  return {
    gymName: "FitCore Gym",
    members,
    trainers,
    managers,
    payments,
    progressLogs,
    healthRecords,
    exercisePlans,
    notifications
  };
}

let state: StoreState = seed();
const listeners = new Set<() => void>();

function emit() {
  state = { ...state };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ---- Reactive hook ---------------------------------------------------------

export function useStore<T>(selector: (s: StoreState) => T): T {
  // getSnapshot returns the stable `state` reference (it only changes on emit), so
  // useSyncExternalStore never sees a "new" snapshot mid-render. Derived values that
  // build fresh arrays/objects are computed in useMemo, recomputing only when state
  // actually changes — this avoids the infinite-loop trap of returning a new object
  // from getSnapshot on every call.
  const snapshot = useSyncExternalStore(subscribe, () => state, () => state);
  return useMemo(() => selector(snapshot), [snapshot]);
}

export function getState() {
  return state;
}

// ---- Derived helpers -------------------------------------------------------

export function memberById(id: string | null | undefined) {
  return state.members.find((m) => m.id === id) ?? null;
}

export function trainerById(id: string | null | undefined) {
  return state.trainers.find((t) => t.id === id) ?? null;
}

export function paymentsForMember(memberId: string) {
  return state.payments.filter((p) => p.memberId === memberId);
}

export function outstandingForMember(memberId: string) {
  return state.payments
    .filter((p) => p.memberId === memberId && (p.status === "unpaid" || p.status === "overdue"))
    .reduce((sum, p) => sum + p.amount, 0);
}

export function progressForMember(memberId: string) {
  return state.progressLogs
    .filter((p) => p.memberId === memberId)
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

export function healthForMember(memberId: string) {
  return state.healthRecords.find((h) => h.memberId === memberId) ?? null;
}

export function plansForMember(memberId: string) {
  return state.exercisePlans.filter((p) => p.memberId === memberId);
}

export function membersForTrainer(trainerId: string) {
  return state.members.filter((m) => m.trainerId === trainerId);
}

// ---- Mutations -------------------------------------------------------------

export const actions = {
  addMember(input: { name: string; phone: string; email: string; membershipType: string; trainerId?: string | null; fee?: number }) {
    const id = nextId("mb");
    const member: Member = {
      id,
      name: input.name,
      phone: input.phone,
      email: input.email,
      joinDate: todayISO(),
      membershipType: input.membershipType,
      status: "active",
      trainerId: input.trainerId ?? null,
      lastCheckIn: todayISO()
    };
    state.members = [member, ...state.members];
    state.payments = [
      {
        id: nextId("pay"),
        memberId: id,
        amount: input.fee ?? MONTHLY_FEE,
        status: "unpaid",
        dueDate: addDays(todayISO(), 7),
        paidAt: null
      },
      ...state.payments
    ];
    actions.pushNotification({ title: "Member added", body: `${input.name} was added and a welcome credential queued via n8n.`, kind: "system" });
    emit();
    return member;
  },

  updateMember(id: string, patch: Partial<Member>) {
    state.members = state.members.map((m) => (m.id === id ? { ...m, ...patch } : m));
    emit();
  },

  assignTrainer(memberId: string, trainerId: string | null) {
    state.members = state.members.map((m) => (m.id === memberId ? { ...m, trainerId } : m));
    const trainer = trainerById(trainerId);
    const member = memberById(memberId);
    if (trainer && member) {
      actions.pushNotification({ title: "Trainer assigned", body: `${member.name} is now training with ${trainer.name}.`, kind: "assignment" });
    }
    emit();
  },

  addTrainer(input: { name: string; phone: string; email: string; specialization: string; bio?: string }) {
    const trainer: Trainer = { id: nextId("tr"), ...input };
    state.trainers = [trainer, ...state.trainers];
    emit();
    return trainer;
  },

  addManager(input: { name: string; phone: string; email: string }) {
    const manager: Manager = { id: nextId("mg"), ...input };
    state.managers = [manager, ...state.managers];
    emit();
    return manager;
  },

  recordPayment(paymentId: string, status: PaymentStatus, method?: string) {
    state.payments = state.payments.map((p) =>
      p.id === paymentId
        ? { ...p, status, method: status === "paid" ? method ?? p.method ?? "cash" : p.method, paidAt: status === "paid" ? todayISO() : null }
        : p
    );
    emit();
  },

  addPayment(input: { memberId: string; amount: number; dueDate: string; status?: PaymentStatus }) {
    const payment: Payment = {
      id: nextId("pay"),
      memberId: input.memberId,
      amount: input.amount,
      status: input.status ?? "unpaid",
      dueDate: input.dueDate,
      paidAt: input.status === "paid" ? todayISO() : null
    };
    state.payments = [payment, ...state.payments];
    emit();
    return payment;
  },

  submitProgress(input: { memberId: string; weightKg: number; workoutCompletion: number; energyLevel: number; notes?: string }) {
    const log: ProgressLog = { id: nextId("prog"), weekStart: todayISO(), ...input };
    state.progressLogs = [log, ...state.progressLogs];
    actions.pushNotification({ title: "Progress logged", body: `Week logged at ${input.weightKg}kg, ${input.workoutCompletion}% completion.`, kind: "progress" });
    emit();
    return log;
  },

  saveHealthRecord(record: Omit<HealthRecord, "updatedAt">) {
    const next: HealthRecord = { ...record, updatedAt: todayISO() };
    const exists = state.healthRecords.some((h) => h.memberId === record.memberId);
    state.healthRecords = exists
      ? state.healthRecords.map((h) => (h.memberId === record.memberId ? next : h))
      : [next, ...state.healthRecords];
    emit();
  },

  addPlan(input: { memberId: string; trainerId: string; title: string; description?: string; days: string[] }) {
    const plan: ExercisePlan = { id: nextId("plan"), createdAt: todayISO(), ...input };
    state.exercisePlans = [plan, ...state.exercisePlans];
    const member = memberById(input.memberId);
    if (member) actions.pushNotification({ title: "New plan assigned", body: `${input.title} shared with ${member.name}.`, kind: "assignment" });
    emit();
    return plan;
  },

  pushNotification(input: { title: string; body: string; kind: AppNotification["kind"] }) {
    const ntf: AppNotification = { id: nextId("ntf"), createdAt: todayISO(), read: false, ...input };
    state.notifications = [ntf, ...state.notifications];
    emit();
    return ntf;
  },

  markNotificationRead(id: string) {
    state.notifications = state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    emit();
  },

  markAllNotificationsRead() {
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    emit();
  }
};

// ---- Aggregate metrics -----------------------------------------------------

export function gymStats(s: StoreState = state) {
  const activeMembers = s.members.filter((m) => m.status === "active").length;
  const overdue = s.payments.filter((p) => p.status === "overdue");
  const unpaid = s.payments.filter((p) => p.status === "unpaid");
  const dueCount = overdue.length + unpaid.length;
  const outstanding = [...overdue, ...unpaid].reduce((sum, p) => sum + p.amount, 0);
  const collectedThisMonth = s.payments
    .filter((p) => p.status === "paid" && p.paidAt && p.paidAt >= addDays(todayISO(), -30))
    .reduce((sum, p) => sum + p.amount, 0);
  const atRisk = s.members.filter((m) => m.status === "active" && m.lastCheckIn && new Date(m.lastCheckIn) < new Date(addDays(todayISO(), -14))).length;
  const unassigned = s.members.filter((m) => m.status === "active" && !m.trainerId).length;
  return {
    totalMembers: s.members.length,
    activeMembers,
    inactiveMembers: s.members.length - activeMembers,
    dueCount,
    overdueCount: overdue.length,
    outstanding,
    collectedThisMonth,
    atRisk,
    unassigned,
    trainers: s.trainers.length,
    managers: s.managers.length
  };
}
