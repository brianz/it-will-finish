// The fit check: data and pure logic. No DOM, no Svelte, so it can be unit tested.
//
// Source: the "Workload Fit" guide (Temporal-Shaped Workloads). The sniff test is
//   1. Must it finish even if the machine dies, and would anyone notice if it didn't? No -> not Temporal.
//   2. Does it have a middle worth remembering? Yes -> Workflow.
//   3. Otherwise, is it one unit of work you can safely retry from scratch? Yes -> Standalone Activity.
//      No -> split it into Workflow steps.
// Hallmarks confirm the outcome; anti-patterns warn or flip it.

export type YesNo = 'yes' | 'no';
export type QuestionId = 'finish' | 'middle' | 'retry';
export type Outcome = 'start' | 'pending' | 'none' | 'wf' | 'sa';
/** How a Workflow outcome was reached. */
export type Route = 'middle' | 'split' | 'flip';
export type Colour = 'ink' | 'red' | 'amber' | 'blue' | 'green';

export interface FitAnswers {
  finish?: YesNo;
  middle?: YesNo;
  retry?: YesNo;
  /** Ids of every ticked hallmark, add-on and anti-pattern. */
  on: string[];
}

export interface Question {
  title: string;
  hint: string;
  options: [YesNo, string][];
}

export interface Hallmark {
  id: string;
  title: string;
  desc: string;
  /** Sentence used in the verdict's "Why" list. */
  reason?: string;
  /** Sub-toggles; the hallmark counts as ticked when any of them is. */
  sub?: [string, string][];
}

export interface Preset {
  label: string;
  /** Workflow class name used in the generated sketch. */
  className?: string;
  /** Prefix for the business Workflow ID, e.g. "order" -> order-{job.id}. */
  idPrefix?: string;
  taskQueue?: string;
  /** Activity function for Standalone Activity sketches. */
  fn?: string;
  /** Activity ID template for Standalone Activity sketches. */
  key?: string;
  arg?: string;
  answers: FitAnswers;
}

export interface Chip {
  colour: Colour;
  label: string;
  href: string;
}

export interface PathRow {
  question?: string;
  reached: boolean;
  at: boolean;
  down: boolean;
  exitOn: boolean;
  kind: 'no' | 'wf' | 'sa';
  label: string;
  last?: boolean;
}

export const COLOUR_VAR: Record<Colour, string> = {
  ink: 'var(--ink)',
  red: 'var(--red)',
  amber: 'var(--amber)',
  blue: 'var(--blue)',
  green: 'var(--green)',
};

export const QUESTIONS: Record<QuestionId, Question> = {
  finish: {
    title: 'Does this work have to finish, even if the machine running it dies?',
    hint: 'And would anyone notice if it silently didn’t? If not, you probably don’t need Temporal.',
    options: [
      ['yes', 'Yes, it has to finish'],
      ['no', 'No, losing a run now and then is fine'],
    ],
  },
  middle: {
    title: 'Does it have a middle worth remembering?',
    hint: 'Progress made so far, a wait, a decision that depends on earlier steps, or something to undo.',
    options: [
      ['yes', 'Yes, it has a middle'],
      ['no', 'No, it’s one piece of work'],
    ],
  },
  retry: {
    title: 'Is it one unit of work you can safely retry from scratch?',
    hint: 'Idempotent or deduplicated by ID, and cheap to redo.',
    options: [
      ['yes', 'Yes, rerunning it is safe and cheap'],
      ['no', 'No, redoing it is costly or harmful'],
    ],
  },
};

export const WORKFLOW_HALLMARKS: Hallmark[] = [
  { id: 'w1', title: 'Losing progress is costly or wrong', desc: 'If it fails at step 4, redoing steps 1–3 wastes money or time (LLM calls, long compute) or causes harm (double charges, duplicate resources).' },
  {
    id: 'w2',
    title: 'It waits in the middle',
    desc: 'Between steps it waits, and what happens next depends on what came before. It waits on:',
    sub: [
      ['wp', 'a person'],
      ['we', 'an external event'],
      ['wt', 'a long timer'],
    ],
  },
  { id: 'w3', title: 'Failure has to be unwound', desc: 'A late failure means undoing earlier steps in other systems: refund, release, deprovision.' },
  { id: 'w4', title: 'People or systems talk to it while it runs', desc: 'It accepts input, reports status, or changes course mid-flight.' },
  { id: 'w5', title: 'The alternative is homegrown plumbing', desc: 'Status columns, retry tables, cron sweepers, dead-letter queues and a runbook for stuck jobs.' },
  { id: 'w6', title: '“Where is #123?” needs an exact answer', desc: 'Each run maps to a business entity, people need to see which step it’s on, and there should never be two running for the same thing.' },
];

export const WORKFLOW_REASONS: Record<string, [Colour, string]> = {
  w1: ['ink', 'Losing progress is costly. A Workflow resumes from the last finished step instead of starting over.'],
  wp: ['blue', 'It waits on a person. A signal plus a timeout gives you approvals with escalation.'],
  we: ['blue', 'It waits on an external event. A signal wakes the workflow when the callback lands.'],
  wt: ['amber', 'It waits on a long timer. Durable timers sleep for days or months with no worker busy.'],
  w3: ['ink', 'Failure has to be unwound. Undo steps run in reverse as retried, crash-safe activities.'],
  w4: ['green', 'People and systems talk to it mid-flight: signals push data in, queries read status, updates change course and answer back.'],
  w5: ['ink', 'It replaces homegrown plumbing: status columns, retry tables, cron sweepers and dead-letter queues.'],
  w6: ['green', 'Use the business ID as the Workflow ID: one open run per entity, and queries show the exact step.'],
};

export const ACTIVITY_HALLMARKS: Hallmark[] = [
  { id: 's1', title: 'It’s one thing from the business’s point of view', desc: 'Send this email, run this inference, render this report, call this flaky API, process this file.', reason: 'It’s one thing to the business, so there’s no orchestration to pay for.' },
  { id: 's2', title: 'Retrying the whole thing is safe and affordable', desc: 'It’s idempotent, or deduplicated by ID, and redoing it is cheap.', reason: 'Retrying it whole is safe, so a retry policy is all the recovery it needs.' },
  { id: 's3', title: 'It must not be silently dropped', desc: 'It needs automatic retries, timeouts and heartbeats, not best effort.', reason: 'It must not be dropped: retries, timeouts and heartbeats are built in.' },
  { id: 's4', title: 'Someone tracks it by ID', desc: 'Is it done, what did it return, why did it fail, can I cancel it?', reason: 'Someone tracks it: get its result, describe, cancel or terminate it by Activity ID.' },
  { id: 's5', title: 'You’d otherwise reach for a job queue plus add-ons', desc: 'Celery, Sidekiq, BullMQ or SQS workers, plus your own retry, dedupe and status tracking.', reason: 'It replaces a job queue plus homemade retry, dedupe and status tracking.' },
];

/** Ticking any of these turns a Standalone Activity answer into a Workflow. */
export const NOT_REALLY_ACTIVITY: Hallmark[] = [
  { id: 'b1', title: 'Your code starts B when A finishes, or polls A', desc: 'That’s a Workflow written by hand.', reason: 'Your code chains or polls jobs. That’s a Workflow you’d be writing by hand.' },
  { id: 'b2', title: 'It waits for a person, an event or a timer', desc: 'Waiting in the middle needs a Workflow.', reason: 'It waits in the middle, which a single job can’t do durably.' },
  { id: 'b4', title: 'A failure must undo something elsewhere', desc: 'Compensation is modelled in a Workflow.', reason: 'A failure must undo work elsewhere, and compensation lives in a Workflow.' },
];

export const ADD_ONS: Hallmark[] = [
  { id: 'x1', title: 'It repeats on a calendar or interval', desc: 'Nightly reconciliation, monthly billing, a periodic partner sync.', reason: 'It repeats: a Schedule starts each run, with pause, backfill and overlap policies.' },
  { id: 'x2', title: 'It should begin once, later', desc: 'Start a report in 30 minutes, or a maintenance job tonight.', reason: 'It starts once, later: with Start Delay nothing has to stay alive or keep a table of pending starts.' },
  { id: 'x3', title: 'Other teams or non-Temporal apps need to call it', desc: 'Through a stable contract, without knowing your Workflow types, task queues or namespace.', reason: 'Other callers need it: Nexus gives them a stable service contract.' },
];

export const WORKFLOW_ANTIPATTERNS: Hallmark[] = [
  { id: 'a1', title: 'It’s really one activity inside a workflow', desc: 'You’re paying for orchestration you don’t use. Split it into meaningful steps, or use a Standalone Activity.' },
  { id: 'a2', title: 'One workflow per record in a stream or batch', desc: 'If the records have no middle, orchestrate the pipeline (batches, checkpoints, backfills), not each event.' },
  { id: 'a3', title: 'The caller waits for a reply and already handles failure', desc: 'Temporal adds latency here without adding safety. Put it behind the request instead.' },
  { id: 'a4', title: 'Workflow state doubles as the database', desc: 'Workflows hold the state of work in progress. Business records and analytics belong in your datastore; keep long-lived workflows bounded with Continue-As-New.' },
  { id: 'a5', title: 'Large files or payloads flow through the workflow', desc: 'Pass references (object keys, IDs), not payloads. Temporal orchestrates the data movement; it isn’t the pipe.' },
];

export const NOT_TEMPORAL: string[] = [
  'The caller already retries, repeat processing is cheap, and nothing is left half-done on failure.',
  'Losing the occasional unit of work is acceptable.',
  'It’s a high-volume, single-action job with no need to cancel, reschedule or see individual items, and some loss is fine.',
  'If that changes, come back. Homegrown retries, status tables and dead-letter queues are the sign.',
];

export const PRESETS = {
  order: { label: 'Order fulfillment', className: 'OrderFulfillment', idPrefix: 'order', taskQueue: 'orders', answers: { finish: 'yes', middle: 'yes', on: ['w1', 'wp', 'we', 'wt', 'w3', 'w4', 'w6'] } },
  agent: { label: 'AI agent with tools', className: 'AgentRun', idPrefix: 'agent-run', taskQueue: 'agents', answers: { finish: 'yes', middle: 'yes', on: ['w1', 'wp', 'w4', 'w6'] } },
  recon: { label: 'Nightly reconciliation', className: 'NightlyReconciliation', idPrefix: 'recon', taskQueue: 'finance', answers: { finish: 'yes', middle: 'yes', on: ['w1', 'w5', 'x1', 'a5'] } },
  email: { label: 'Welcome email', fn: 'send_welcome_email', key: 'send-welcome-email:{user_id}', arg: 'user_id', taskQueue: 'emails', answers: { finish: 'yes', middle: 'no', retry: 'yes', on: ['s1', 's2', 's3', 's4', 's5'] } },
  quote: { label: 'Shared pricing service', fn: 'calculate_quote', key: 'calculate-quote:{request.id}', arg: 'request', taskQueue: 'pricing', answers: { finish: 'yes', middle: 'no', retry: 'yes', on: ['s1', 's2', 's3', 'x3'] } },
  clicks: { label: 'Clickstream events', answers: { finish: 'no', on: [] } },
  auto: { label: 'Search autocomplete', answers: { finish: 'no', on: [] } },
} satisfies Record<string, Preset>;

export type PresetKey = keyof typeof PRESETS;
export const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[];

export function isPresetKey(k: unknown): k is PresetKey {
  return typeof k === 'string' && k in PRESETS;
}

/** A deep copy of a preset's answers, safe to put in component state. */
export function presetAnswers(k: PresetKey): FitAnswers {
  const a: FitAnswers = PRESETS[k].answers as FitAnswers;
  return { ...a, on: [...a.on] };
}

export const isOn = (a: FitAnswers, id: string): boolean => a.on.includes(id);

export function toggled(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function outcome(a: FitAnswers): Outcome {
  if (!a.finish) return 'start';
  if (a.finish === 'no') return 'none';
  if (!a.middle) return 'pending';
  if (a.middle === 'yes') return 'wf';
  if (!a.retry) return 'pending';
  if (a.retry === 'no') return 'wf';
  return NOT_REALLY_ACTIVITY.some((x) => isOn(a, x.id)) ? 'wf' : 'sa';
}

export function route(a: FitAnswers): Route {
  if (a.middle === 'yes') return 'middle';
  if (a.retry === 'no') return 'split';
  return 'flip';
}

/** True if the reader is on the Standalone Activity branch of the tree, even if it later flipped. */
export const onActivityPath = (a: FitAnswers): boolean => a.finish === 'yes' && a.middle === 'no' && a.retry === 'yes';

/**
 * Whether a workflow hallmark applies, counting ones implied by the route:
 * "redoing it is costly" implies w1; the flip checks imply w1, an external wait, or compensation.
 */
export function effective(a: FitAnswers, id: string): boolean {
  if (isOn(a, id)) return true;
  if (outcome(a) !== 'wf') return false;
  const r = route(a);
  if (r === 'split') return id === 'w1';
  if (r === 'flip') return (id === 'w1' && isOn(a, 'b1')) || (id === 'we' && isOn(a, 'b2')) || (id === 'w3' && isOn(a, 'b4'));
  return false;
}

export const hasHallmark = (a: FitAnswers, h: Hallmark): boolean =>
  h.sub ? h.sub.some(([id]) => isOn(a, id)) : isOn(a, h.id);

export function verdict(a: FitAnswers, o: Outcome): { label: string; text: string } {
  switch (o) {
    case 'start':
      return { label: 'Start with the first question', text: 'Everything else depends on whether the work has to finish.' };
    case 'pending':
      return { label: 'Keep going', text: 'One more answer decides between a Workflow and a Standalone Activity.' };
    case 'none':
      return { label: 'You probably don’t need Temporal', text: 'Temporal earns its keep when work has to finish and someone would notice if it didn’t.' };
    case 'sa':
      return { label: 'Use a Standalone Activity', text: 'One unit of work that must reliably complete, with retries, timeouts, deduplication and visibility. Think durable job, not process.' };
    case 'wf': {
      const r = route(a);
      if (r === 'split') return { label: 'Use a Workflow, in steps', text: 'Redoing it from scratch is costly, so give it a middle: split it into steps, and finished work is never repeated.' };
      if (r === 'flip') return { label: 'A Workflow after all', text: 'It looked like a single job, but it chains, waits or has to undo things. That’s a process, and processes are Workflows.' };
      return { label: 'Use a Workflow', text: 'The work has a middle worth remembering: a multi-step process whose progress, waits and decisions must survive failures, so it resumes or unwinds instead of starting over or getting stuck.' };
    }
  }
}

export function hallmarkCount(a: FitAnswers, o: Outcome): string {
  if (o === 'wf' && route(a) !== 'flip') {
    const n = WORKFLOW_HALLMARKS.filter((h) => hasHallmark(a, h)).length;
    if (!n) return 'Tick the hallmarks that apply.';
    const first = WORKFLOW_HALLMARKS.slice(0, 4).some((h) => hasHallmark(a, h));
    return `${n} of 6 hallmarks. ${first ? 'Any of the first four is usually enough on its own.' : 'None of the first four yet, so check it isn’t really a single job.'}`;
  }
  if (o === 'sa') {
    const n = ACTIVITY_HALLMARKS.filter((h) => hasHallmark(a, h)).length;
    return n ? `${n} of 5 hallmarks. Any of the first three is usually enough on its own.` : 'Tick the hallmarks that apply.';
  }
  return '';
}

export function reasons(a: FitAnswers, o: Outcome): [Colour, string][] {
  if (o === 'none') return NOT_TEMPORAL.map((t): [Colour, string] => ['ink', t]);
  if (o !== 'wf' && o !== 'sa') return [];
  const r: [Colour, string][] = [['ink', 'It has to finish, and someone would notice if it didn’t. That’s the first test.']];
  if (o === 'wf') {
    const how = route(a);
    if (how === 'middle') r.push(['ink', 'It has a middle worth remembering, so its progress, waits and decisions must survive failures.']);
    if (how === 'split') r.push(['ink', 'Redoing it from scratch is costly or harmful. As Workflow steps, finished work is never repeated.']);
    if (how === 'flip') NOT_REALLY_ACTIVITY.filter((x) => isOn(a, x.id)).forEach((x) => r.push(['red', x.reason ?? x.title]));
    for (const id of ['w1', 'wp', 'we', 'wt', 'w3', 'w4', 'w5', 'w6']) if (isOn(a, id)) r.push(WORKFLOW_REASONS[id]);
  } else {
    r.push(['red', 'It’s one retryable unit with no middle: a durable job, not a process.']);
    ACTIVITY_HALLMARKS.filter((h) => isOn(a, h.id)).forEach((h) => r.push(['red', h.reason ?? h.title]));
  }
  ADD_ONS.filter((h) => isOn(a, h.id)).forEach((h) => r.push(['amber', h.reason ?? h.title]));
  return r;
}

export const warnings = (a: FitAnswers, o: Outcome): Hallmark[] =>
  o === 'wf' ? WORKFLOW_ANTIPATTERNS.filter((h) => isOn(a, h.id)) : [];

export function chips(a: FitAnswers, o: Outcome): Chip[] {
  const c: Chip[] = [];
  const e = (id: string) => effective(a, id);
  if (o === 'wf') {
    c.push({ colour: 'ink', label: 'Durable execution', href: '#durable' }, { colour: 'red', label: 'Activities', href: '#activities' });
    if (e('wt') || e('wp')) c.push({ colour: 'amber', label: 'Timers', href: '#timers' });
    if (e('we')) c.push({ colour: 'blue', label: 'Signals', href: '#signals' });
    if (e('wp')) c.push({ colour: 'blue', label: 'Human in the loop', href: '#humans' });
    if (e('w4') || e('w6')) c.push({ colour: 'green', label: 'Queries and updates', href: '#updates' });
    if (e('w3')) c.push({ colour: 'ink', label: 'Compensation', href: '#saga' });
    if (isOn(a, 'a4')) c.push({ colour: 'ink', label: 'Continue-as-new', href: '#route' });
  }
  if (o === 'sa') c.push({ colour: 'red', label: 'Standalone Activities', href: '#standalone' }, { colour: 'red', label: 'Retry policies', href: '#activities' });
  if (o === 'wf' || o === 'sa') {
    if (isOn(a, 'x1')) c.push({ colour: 'amber', label: 'Schedules', href: '#later' });
    if (isOn(a, 'x2')) c.push({ colour: 'amber', label: 'Start Delay', href: '#later' });
    if (isOn(a, 'x3')) c.push({ colour: 'ink', label: 'Nexus', href: '#later' });
  }
  return c;
}

/** Rows of the small "your path" diagram beside the questions. */
export function pathRows(a: FitAnswers, o: Outcome): PathRow[] {
  const f = a.finish;
  const m = a.middle;
  const r = a.retry;
  const y = f === 'yes';
  const n = y && m === 'no';
  const flip = o === 'wf' && n && r === 'yes';
  const fin = n && (r === 'no' || flip);
  return [
    { question: 'Must it finish?', reached: true, at: !!f, down: y, exitOn: f === 'no', kind: 'no', label: 'Not Temporal' },
    { question: 'Has a middle?', reached: y, at: y && !!m, down: n, exitOn: y && m === 'yes', kind: 'wf', label: 'Workflow' },
    { question: 'Retry from scratch?', reached: n, at: n && !!r, down: fin, exitOn: o === 'sa', kind: 'sa', label: 'Standalone Activity' },
    { reached: fin, at: fin, down: false, exitOn: fin, kind: 'wf', label: flip ? 'Workflow after all' : 'Workflow, in steps', last: true },
  ];
}
