import type { ApiAppData, ApiGoal, ApiProgressEvent, ApiSettings } from '@/lib/repository';

// An in-memory stand-in for the Go API, so screen tests run through the real repository.
// It skips what the server checks for itself, such as input validation and scheduled contributions.

const defaultSettings: ApiSettings = {
  savingsTargetMode: 'rate',
  targetRateBps: 1500,
  yearlyGoalCents: 0,
  incomeCents: 0,
  incomeFrequency: 'monthly',
  hasCompletedOnboarding: false,
  logoTapCount: 0,
};

const accounts = new Map<string, ApiAppData>();
let state: ApiAppData;

export function resetFakeApi() {
  accounts.clear();
}

function emptyState(): ApiAppData {
  return { goals: [], progressEvents: [], settings: { ...defaultSettings } };
}

const json = (body: unknown, status = 200) => Response.json(body, { status });
const noContent = () => new Response(null, { status: 204 });
const notFound = () => json({ error: 'goal not found' }, 404);

type GoalBody = Omit<ApiGoal, 'id' | 'endedAt' | 'createdAt' | 'updatedAt'>;

interface ProgressBody {
  amountCents: number;
  eventDate: string;
}

function addEvent(goalId: string, amountCents: number, eventDate: string) {
  const event: ApiProgressEvent = {
    id: crypto.randomUUID(),
    goalId,
    amountCents,
    eventDate,
    source: 'manual',
    createdAt: new Date().toISOString(),
  };
  state.progressEvents.unshift(event);
  return event;
}

function changeProgress(method: string, eventId: string, body: Pick<ProgressBody, 'amountCents'>) {
  const event = state.progressEvents.find((candidate) => candidate.id === eventId);
  if (!event) {
    return json({ error: 'contribution not found' }, 404);
  }
  if (method === 'PATCH') {
    event.amountCents = body.amountCents;
    return json(event);
  }
  if (method !== 'DELETE') {
    return json({ error: 'method not allowed' }, 405);
  }
  if (event.source === 'automatic') {
    return json({ error: "scheduled contributions can't be deleted" }, 409);
  }
  state.progressEvents = state.progressEvents.filter((candidate) => candidate !== event);
  return noContent();
}

function route(method: string, url: URL, body: unknown): Response {
  const path = url.pathname.replace(/^\/api\/v1/, '');
  const [, resource, goalId, child] = path.split('/');
  const goal = state.goals.find((candidate) => candidate.id === goalId);

  if (path === '/data') {
    if (method === 'DELETE') {
      state = emptyState();
      return noContent();
    }
    return json(state);
  }

  if (path === '/settings') {
    state.settings = { ...state.settings, ...(body as Partial<ApiSettings>) };
    return json(state.settings);
  }

  if (path === '/me/merge') {
    const guestToken = `Bearer ${(body as { anonymousToken: string }).anonymousToken}`;
    const guest = accounts.get(guestToken) ?? emptyState();
    state.goals = [...guest.goals, ...state.goals];
    state.progressEvents = [...guest.progressEvents, ...state.progressEvents];
    if (!state.settings.hasCompletedOnboarding) {
      state.settings = guest.settings;
    }
    accounts.set(guestToken, emptyState());
    return noContent();
  }

  if (path === '/settings/logo-taps') {
    state.settings.logoTapCount += 1;
    return json(state.settings);
  }

  if (resource === 'progress') {
    return changeProgress(method, goalId, body as Pick<ProgressBody, 'amountCents'>);
  }

  if (resource === 'goals' && !goalId) {
    const now = new Date().toISOString();
    const created: ApiGoal = {
      ...(body as GoalBody),
      id: crypto.randomUUID(),
      endedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    state.goals.unshift(created);
    state.settings.hasCompletedOnboarding = true;
    return json(created, 201);
  }

  if (!goal) {
    return notFound();
  }

  if (child === 'progress') {
    const { amountCents, eventDate } = body as ProgressBody;
    return json(addEvent(goal.id, amountCents, eventDate), 201);
  }

  if (child === 'end') {
    goal.endedAt = method === 'PUT' ? (goal.endedAt ?? new Date().toISOString()) : null;
    return json(goal);
  }

  if (method === 'DELETE') {
    state.goals = state.goals.filter((candidate) => candidate !== goal);
    if (url.searchParams.get('keepHistory') !== 'true') {
      state.progressEvents = state.progressEvents.filter((event) => event.goalId !== goal.id);
    }
    return noContent();
  }

  Object.assign(goal, body as GoalBody, { updatedAt: new Date().toISOString() });
  return json(goal);
}

export async function fakeApiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const url = new URL(input.toString());
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
  const token = new Headers(init.headers).get('Authorization') ?? '';
  state = accounts.get(token) ?? emptyState();
  const response = route(init.method ?? 'GET', url, body);
  accounts.set(token, state);
  return response;
}

export function recordScheduledContribution(
  goalId: string,
  amountCents: number,
  eventDate: string
) {
  const account = [...accounts.values()].find((data) =>
    data.goals.some((goal) => goal.id === goalId)
  )!;
  account.progressEvents.unshift({
    id: crypto.randomUUID(),
    goalId,
    amountCents,
    eventDate,
    source: 'automatic',
    createdAt: eventDate,
  });
}
