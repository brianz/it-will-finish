// The fit check: data and pure logic. No DOM, no Svelte, so it can be unit tested.
//
// Source: the "Workload Fit" guide (Temporal-Shaped Workloads). The sniff test is
//   0. Can it happen in the background, or does the caller need the answer in the same request? -> not Temporal.
//   1. Must it finish even if the machine dies, and would anyone notice if it didn't? No -> not Temporal.
//   2. Does it have a middle worth remembering? Yes -> Workflow.
//   3. Otherwise, is it one unit of work you can safely retry from scratch? Yes -> Standalone Activity.
//      No -> split it into Workflow steps.
// Hallmarks confirm the outcome. "Really a Workflow" checks flip a Standalone Activity to a Workflow.
// On the Workflow branch, two anti-patterns (a1, a3) question the verdict itself; the rest are warnings.

export type YesNo = 'yes' | 'no';
export type QuestionId = 'background' | 'finish' | 'middle' | 'retry';
export type Outcome = 'start' | 'pending' | 'none' | 'wf' | 'sa';
/** How a Workflow outcome was reached. */
export type Route = 'middle' | 'split' | 'flip';
export type Colour = 'ink' | 'uv' | 'red' | 'amber' | 'blue' | 'green';

export interface FitAnswers {
  background?: YesNo;
  finish?: YesNo;
  middle?: YesNo;
  retry?: YesNo;
  /** Ids of every ticked hallmark, add-on and anti-pattern. */
  on: string[];
}

/**
 * A worked example behind "Show me an example", drawn as a tiny line of stations:
 * step = a plain step, wait = time passes before it (dashed line in), fail = it breaks, twice = it ran twice
 * (harm), done = it finished, shrug = it was lost and nobody minds.
 */
export type ExampleKind = 'step' | 'wait' | 'fail' | 'twice' | 'done' | 'shrug';
export interface Example {
  title: string;
  steps: [string, ExampleKind][];
  caption: string;
}

export interface Question {
  /** Short, so the question is the whole screen. */
  title: string;
  options: [YesNo, string][];
  /** One example of each answer, shown only when the reader asks for one. */
  examples: Record<YesNo, Example>;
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
  /** The example button's text. */
  short: string;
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
  /** The question this row asks, for the step the reader is on. */
  id?: QuestionId;
  /** This row's question is the one on screen. */
  current: boolean;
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
  uv: 'var(--uv)',
  red: 'var(--red)',
  amber: 'var(--amber)',
  blue: 'var(--blue)',
  green: 'var(--green)',
};

export const QUESTIONS: Record<QuestionId, Question> = {
  background: {
    title: 'Can it happen in the background?',
    options: [
      ['yes', 'Yes'],
      ['no', 'No'],
    ],
    examples: {
      yes: {
        title: 'Approving a loan',
        steps: [['Apply', 'step'], ['Run checks', 'step'], ['Overnight', 'wait'], ['Decision by email', 'done']],
        caption: 'The applicant is waiting, but the answer can come tomorrow.',
      },
      no: {
        title: 'A search box',
        steps: [['Keystroke', 'step'], ['Results in 50 ms', 'done']],
        caption: 'It has to answer in the same request. If it fails, they just type again.',
      },
    },
  },
  finish: {
    title: 'Does it have to finish?',
    options: [
      ['yes', 'Yes'],
      ['no', 'No'],
    ],
    examples: {
      yes: {
        title: 'A paid-for order',
        steps: [['Paid', 'step'], ['Server crashes', 'fail'], ['Still ships', 'done']],
        caption: 'It has to get there anyway, and the customer would notice if it didn’t.',
      },
      no: {
        title: 'A page-view counter',
        steps: [['Count views', 'step'], ['A few lost', 'fail'], ['Nobody notices', 'shrug']],
        caption: 'Losing a few now and then is fine.',
      },
    },
  },
  middle: {
    title: 'Does it have a middle?',
    options: [
      ['yes', 'Yes'],
      ['no', 'No'],
    ],
    examples: {
      yes: {
        title: 'Several steps in a row',
        steps: [['Write to the database', 'step'], ['Read it back', 'step'], ['Run some logic', 'step'], ['Call an API', 'step'], ['Write the result', 'done']],
        caption: 'Each step depends on the one before.',
      },
      no: {
        title: 'One database write',
        steps: [['Start', 'step'], ['Write one row', 'done']],
        caption: 'A start and an end, and nothing in between.',
      },
    },
  },
  retry: {
    title: 'If it fails halfway, can you safely run it all again?',
    options: [
      ['yes', 'Yes'],
      ['no', 'No'],
    ],
    examples: {
      yes: {
        title: 'Sending a welcome email',
        steps: [['Send', 'fail'], ['Send again', 'done']],
        caption: 'Run it again and nothing bad happens.',
      },
      no: {
        title: 'Charge, then book a courier',
        steps: [['Charge the card', 'step'], ['Book the courier', 'fail'], ['Run it all again', 'twice']],
        caption: 'Run it all again and the card is charged twice.',
      },
    },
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
  { id: 's2', title: 'Retrying the whole thing is safe and affordable', desc: 'It’s idempotent (a second run changes nothing) or deduplicated by ID, and redoing it is cheap.', reason: 'Retrying it whole is safe, so a retry policy is all the recovery it needs.' },
  { id: 's3', title: 'It must not be silently dropped', desc: 'It needs automatic retries, timeouts and heartbeats (regular check-ins that show a long job is still alive), not best effort.', reason: 'It must not be dropped: retries, timeouts and heartbeats are built in.' },
  { id: 's4', title: 'Someone tracks it by ID', desc: 'Is it done, what did it return, why did it fail, can I cancel it?', reason: 'Someone tracks it: get its result, describe, cancel or terminate it by Activity ID.' },
  { id: 's5', title: 'You’d otherwise reach for a job queue plus add-ons', desc: 'Celery, Sidekiq, BullMQ or SQS workers, plus your own retry, dedupe and status tracking.', reason: 'It replaces a job queue plus homemade retry, dedupe and status tracking.' },
];

/** Ticking any of these turns a Standalone Activity answer into a Workflow. */
export const NOT_REALLY_ACTIVITY: Hallmark[] = [
  { id: 'b1', title: 'Your code starts B when A finishes, or polls A', desc: 'That’s a Workflow written by hand.', reason: 'Your code chains or polls jobs. That’s a Workflow you’d be writing by hand.' },
  { id: 'b2', title: 'It waits for a person, an event or a timer', desc: 'Waiting in the middle needs a Workflow.', reason: 'It waits in the middle, which a single job can’t do durably.' },
  { id: 'b4', title: 'A failure must undo something elsewhere', desc: 'Undoing earlier steps (compensation) is modelled in a Workflow.', reason: 'A failure must undo work elsewhere, and compensation lives in a Workflow.' },
];

export const ADD_ONS: Hallmark[] = [
  { id: 'x1', title: 'It repeats on a calendar or interval', desc: 'Nightly reconciliation, monthly billing, a periodic partner sync.', reason: 'It repeats: a Schedule starts each run, with pause, backfill and overlap policies.' },
  { id: 'x2', title: 'It should begin once, later', desc: 'Start a report in 30 minutes, or a maintenance job tonight.', reason: 'It starts once, later: with Start Delay nothing has to stay alive or keep a table of pending starts.' },
  { id: 'x3', title: 'Other teams or non-Temporal apps need to call it', desc: 'Through a stable contract, without knowing how your side is built: its Workflow types, task queues or namespace.', reason: 'Other callers need it: Nexus gives them a stable service contract.' },
];

export const WORKFLOW_ANTIPATTERNS: Hallmark[] = [
  { id: 'a1', title: 'It’s really one activity inside a workflow', desc: 'You’re paying for orchestration you don’t use. Split it into meaningful steps, or use a Standalone Activity.' },
  { id: 'a2', title: 'One workflow per record in a stream or batch', desc: 'If the records have no middle, orchestrate the pipeline (batches, checkpoints, backfills), not each event.' },
  { id: 'a3', title: 'The caller waits for a reply and already handles failure', desc: 'Temporal adds latency here without adding safety. Put it behind the request instead.' },
  { id: 'a4', title: 'Workflow state doubles as the database', desc: 'Workflows hold the state of work in progress. Business records and analytics belong in your datastore; keep long-lived workflows bounded with Continue-As-New, which starts the workflow afresh with a new history and carries its state over.' },
  { id: 'a5', title: 'Large files or payloads flow through the workflow', desc: 'Pass references (object keys, IDs), not payloads. Temporal orchestrates the data movement; it isn’t the pipe.' },
];

/** For a "not Temporal" verdict: what to reach for instead. */
export const NOT_TEMPORAL_INSTEAD: string[] = [
  'The caller’s own retry, when it waits for the answer and can simply ask again.',
  'A job queue or a cron job, when an occasional lost run doesn’t matter and nobody needs to see each one.',
  'A stream processor, for high-volume events where you care about the totals, not each event.',
];

/** For a "not Temporal" verdict: the signs that the answer has changed. */
export const NOT_TEMPORAL_CHANGES: string[] = [
  'Someone notices, or it costs money, when a run goes missing.',
  'The work grows a middle: a wait, an approval, or a step to undo.',
  'You find yourself building retries, status tables or dead-letter queues by hand.',
];

export const PRESETS = {
  order: { label: 'Order fulfillment', short: 'Order fulfillment', className: 'OrderFulfillment', idPrefix: 'order', taskQueue: 'orders', answers: { background: 'yes', finish: 'yes', middle: 'yes', on: ['w1', 'wp', 'we', 'wt', 'w3', 'w4', 'w6'] } },
  agent: { label: 'AI agent with tools', short: 'AI agent', className: 'AgentRun', idPrefix: 'agent-run', taskQueue: 'agents', answers: { background: 'yes', finish: 'yes', middle: 'yes', on: ['w1', 'wp', 'w4', 'w6'] } },
  recon: { label: 'Nightly reconciliation', short: 'Reconciliation', className: 'NightlyReconciliation', idPrefix: 'recon', taskQueue: 'finance', answers: { background: 'yes', finish: 'yes', middle: 'yes', on: ['w1', 'w5', 'x1', 'a5'] } },
  email: { label: 'Welcome email', short: 'Welcome email', fn: 'send_welcome_email', key: 'send-welcome-email:{user_id}', arg: 'user_id', taskQueue: 'emails', answers: { background: 'yes', finish: 'yes', middle: 'no', retry: 'yes', on: ['s1', 's2', 's3', 's4', 's5'] } },
  quote: { label: 'Shared pricing service', short: 'Pricing service', fn: 'calculate_quote', key: 'calculate-quote:{request.id}', arg: 'request', taskQueue: 'pricing', answers: { background: 'yes', finish: 'yes', middle: 'no', retry: 'yes', on: ['s1', 's2', 's3', 'x3'] } },
  clicks: { label: 'Clickstream events', short: 'Clickstream', answers: { background: 'yes', finish: 'no', on: [] } },
  auto: { label: 'Search autocomplete', short: 'Autocomplete', answers: { background: 'no', on: [] } },
} satisfies Record<string, Preset>;

export type PresetKey = keyof typeof PRESETS;
export const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[];

export function isPresetKey(k: unknown): k is PresetKey {
  return typeof k === 'string' && k in PRESETS;
}

/** An example's name for use mid-sentence: "the order fulfillment example", but "the AI agent with tools example". */
export const exampleName = (k: PresetKey): string => {
  const l = PRESETS[k].label;
  return /^[A-Z]{2}/.test(l) ? l : l[0].toLowerCase() + l.slice(1);
};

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
  if (!a.background) return 'start';
  if (a.background === 'no') return 'none';
  if (!a.finish) return 'pending';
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
export const onActivityPath = (a: FitAnswers): boolean =>
  a.background === 'yes' && a.finish === 'yes' && a.middle === 'no' && a.retry === 'yes';

/** Not Temporal because the caller needs the answer in the same request (rather than because a lost run is fine). */
export const isSync = (a: FitAnswers): boolean => a.background === 'no';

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

export interface Verdict {
  label: string;
  /** One sentence: what the verdict means. This is what the fit check page shows. */
  short: string;
  /** The longer explanation, used in the copied summary. */
  text: string;
  /** True when a ticked anti-pattern questions the verdict itself; the warnings then lead. */
  caution?: boolean;
}

export function verdict(a: FitAnswers, o: Outcome): Verdict {
  if (o === 'wf' && isOn(a, 'a3'))
    return {
      label: 'Check the fit first',
      short: 'The caller already waits and handles failure, so a Workflow would add latency, not safety.',
      text: 'The caller waits for the reply and already handles failure, so a Workflow adds latency without adding safety. Keep that request as it is, and use a Workflow only for work that has to finish after the caller has gone.',
      caution: true,
    };
  if (o === 'wf' && isOn(a, 'a1'))
    return {
      label: 'Maybe a Standalone Activity',
      short: 'If it’s really one activity, run it on its own and skip the orchestration.',
      text: 'If it’s really one activity, a Workflow is orchestration you don’t use. Run it as a Standalone Activity, or split it into steps that each mean something.',
      caution: true,
    };
  switch (o) {
    case 'start':
      return { label: 'Start with the first question', short: 'Everything else depends on whether it can happen in the background.', text: 'Everything else depends on whether the work can happen in the background.' };
    case 'pending':
      return { label: 'Keep going', short: 'One more answer decides it.', text: 'One more answer decides between a Workflow and a Standalone Activity.' };
    case 'none':
      if (isSync(a))
        return {
          label: 'You don’t need Temporal for this',
          short: 'Keep it in the request: Temporal would add latency here without adding safety.',
          text: 'The caller needs the answer in the same request, and if it fails they simply ask again. Keep it in the request: Temporal would add latency without adding safety. If the request also starts work that has to finish later, that part is a Temporal job.',
        };
      return { label: 'You probably don’t need Temporal', short: 'Losing a run now and then is fine, so you’d be paying for a guarantee you don’t need.', text: 'You said losing a run now and then is fine. Temporal’s promise is that the work finishes, so here you’d be paying for a guarantee you don’t need.' };
    case 'sa':
      return { label: 'Use a Standalone Activity', short: 'One job that must finish. Start it from your app, with retries and tracking built in.', text: 'One unit of work that must reliably complete, with retries, timeouts, deduplication and visibility. Think durable job, not process.' };
    case 'wf': {
      const r = route(a);
      if (r === 'split') return { label: 'Use a Workflow', short: 'It has a middle after all: split it into steps so finished work never runs twice.', text: 'Redoing it from scratch is costly or harmful, so it has a middle after all: split it into steps, and finished work is never repeated.' };
      if (r === 'flip') return { label: 'A Workflow after all', short: 'It chains, waits or undoes things, and that makes it a process.', text: 'It looked like a single job, but it chains, waits or has to undo things. That’s a process, and processes are Workflows.' };
      return { label: 'Use a Workflow', short: 'It has steps worth remembering, so Temporal keeps its progress for you.', text: 'The work has a middle worth remembering: a multi-step process whose progress, waits and decisions must survive failures, so it resumes or unwinds instead of starting over or getting stuck.' };
    }
  }
}

export function hallmarkCount(a: FitAnswers, o: Outcome): string {
  if (o === 'wf' && route(a) !== 'flip') {
    const n = WORKFLOW_HALLMARKS.filter((h) => hasHallmark(a, h)).length;
    if (!n) return 'Tick the hallmarks that apply.';
    const first = WORKFLOW_HALLMARKS.slice(0, 4).some((h) => hasHallmark(a, h));
    return first ? `${n} of 6 hallmarks.` : `${n} of 6 hallmarks, none of them the first four, so check it isn’t really a single job.`;
  }
  if (o === 'sa') {
    const n = ACTIVITY_HALLMARKS.filter((h) => hasHallmark(a, h)).length;
    return n ? `${n} of 5 hallmarks.` : 'Tick the hallmarks that apply.';
  }
  return '';
}

export function reasons(a: FitAnswers, o: Outcome): [Colour, string][] {
  if (o === 'none' && isSync(a)) return SYNC_INSTEAD.map((b): [Colour, string] => ['ink', `${b.title}: ${b.line}`]);
  if (o === 'none') return NOT_TEMPORAL_INSTEAD.map((t): [Colour, string] => ['ink', t]);
  if (o !== 'wf' && o !== 'sa') return [];
  const r: [Colour, string][] = [['ink', 'It can happen in the background, it has to finish, and someone would notice if it didn’t.']];
  if (o === 'wf') {
    const how = route(a);
    if (how === 'middle') r.push(['ink', 'It has a middle worth remembering, so its progress, waits and decisions must survive failures.']);
    if (how === 'split') r.push(['ink', 'Redoing it from scratch is costly or harmful, so it has a middle after all. As Workflow steps, finished work is never repeated.']);
    if (how === 'flip') NOT_REALLY_ACTIVITY.filter((x) => isOn(a, x.id)).forEach((x) => r.push(['red', x.reason ?? x.title]));
    for (const id of ['w1', 'wp', 'we', 'wt', 'w3', 'w4', 'w5', 'w6']) if (isOn(a, id)) r.push(WORKFLOW_REASONS[id]);
  } else {
    r.push(['red', 'It’s one retryable unit with no middle: a durable job, not a process.']);
    ACTIVITY_HALLMARKS.filter((h) => isOn(a, h.id)).forEach((h) => r.push(['red', h.reason ?? h.title]));
  }
  ADD_ONS.filter((h) => isOn(a, h.id)).forEach((h) => r.push(['amber', h.reason ?? h.title]));
  return r;
}

/** What would turn a "not Temporal" verdict into a Temporal one. Empty for every other outcome. */
export const changes = (o: Outcome, a?: FitAnswers): string[] => (o !== 'none' ? [] : a && isSync(a) ? [SYNC_TURN] : NOT_TEMPORAL_CHANGES);

export const warnings = (a: FitAnswers, o: Outcome): Hallmark[] =>
  o === 'wf' ? WORKFLOW_ANTIPATTERNS.filter((h) => isOn(a, h.id)) : [];

export function chips(a: FitAnswers, o: Outcome): Chip[] {
  const c: Chip[] = [];
  const e = (id: string) => effective(a, id);
  if (o === 'none') return [{ colour: 'uv', label: 'Durable execution', href: '#durable' }];
  if (o === 'wf') {
    c.push({ colour: 'uv', label: 'Durable execution', href: '#durable' }, { colour: 'red', label: 'Activities', href: '#activities' });
    if (e('wt') || e('wp')) c.push({ colour: 'amber', label: 'Timers', href: '#timers' });
    if (e('we')) c.push({ colour: 'blue', label: 'Signals', href: '#signals' });
    if (e('wp')) c.push({ colour: 'blue', label: 'Human in the loop', href: '#humans' });
    if (e('w4') || e('w6')) c.push({ colour: 'green', label: 'Queries and updates', href: '#updates' });
    if (e('w3')) c.push({ colour: 'uv', label: 'Compensation', href: '#saga' });
    if (isOn(a, 'a4')) c.push({ colour: 'uv', label: 'Continue-As-New', href: '#route' });
  }
  if (o === 'wf' && isOn(a, 'a1')) c.push({ colour: 'red', label: 'Standalone Activities', href: '#standalone' });
  if (o === 'sa') c.push({ colour: 'red', label: 'Standalone Activities', href: '#standalone' }, { colour: 'red', label: 'Retry policies', href: '#activities' });
  if (o === 'wf' || o === 'sa') {
    if (isOn(a, 'x1')) c.push({ colour: 'amber', label: 'Schedules', href: '#later' });
    if (isOn(a, 'x2')) c.push({ colour: 'amber', label: 'Start Delay', href: '#later' });
    if (isOn(a, 'x3')) c.push({ colour: 'ink', label: 'Nexus', href: '#later' });
  }
  return c;
}

/** A plain-text version of the verdict that a reader can paste into chat or a doc. Empty until there is a verdict. */
export function summary(a: FitAnswers, o: Outcome): string {
  if (o === 'start' || o === 'pending') return '';
  const v = verdict(a, o);
  const lines = [`Is it Temporal-shaped? ${v.label}`, '', v.text];
  const w = warnings(a, o);
  const r = reasons(a, o);
  const c = chips(a, o);
  if (w.length) lines.push('', 'Watch out:', ...w.map((x) => `- ${x.title}. ${x.desc}`));
  if (r.length) lines.push('', o === 'none' ? 'What to use instead:' : 'Why:', ...r.map(([, t]) => `- ${t}`));
  const ch = changes(o, a);
  if (ch.length) lines.push('', 'What would change the answer:', ...ch.map((t) => `- ${t}`));
  else if (c.length) lines.push('', `What you’ll use: ${c.map((x) => x.label).join(', ')}.`);
  return lines.join('\n');
}

export const isBlank = (a: FitAnswers): boolean => !a.background && !a.finish && !a.middle && !a.retry && a.on.length === 0;

/** Every id a reader can tick. Anything else in saved or shared answers is dropped. */
export const ANSWER_IDS: ReadonlySet<string> = new Set(
  [...WORKFLOW_HALLMARKS, ...ACTIVITY_HALLMARKS, ...NOT_REALLY_ACTIVITY, ...ADD_ONS, ...WORKFLOW_ANTIPATTERNS].flatMap((h) =>
    h.sub ? h.sub.map(([id]) => id) : [h.id],
  ),
);

const QUESTION_IDS: QuestionId[] = ['background', 'finish', 'middle', 'retry'];
const isYesNo = (v: unknown): v is YesNo => v === 'yes' || v === 'no';

/** Checks answers that came from storage or a link. Returns a clean copy, or null if the shape is wrong. */
export function sanitize(x: unknown): FitAnswers | null {
  if (!x || typeof x !== 'object') return null;
  const src = x as Record<string, unknown>;
  const a: FitAnswers = {
    on: Array.isArray(src.on) ? [...new Set(src.on.filter((id): id is string => typeof id === 'string' && ANSWER_IDS.has(id)))] : [],
  };
  for (const q of QUESTION_IDS) if (isYesNo(src[q])) a[q] = src[q];
  // Answers saved or shared before the background question existed: anyone who answered went on, so they said yes.
  if (!a.background && a.finish) a.background = 'yes';
  return a;
}

/**
 * Answers as a short, URL-safe string for a share link: "yyy-.w1.wp" means background yes, finish yes,
 * middle yes, retry unanswered, w1 and wp ticked. Links from before the background question have three letters.
 */
export function encodeAnswers(a: FitAnswers): string {
  const c = (v?: YesNo) => (v === 'yes' ? 'y' : v === 'no' ? 'n' : '-');
  return [c(a.background) + c(a.finish) + c(a.middle) + c(a.retry), ...a.on].join('.');
}

export function decodeAnswers(s: string): FitAnswers | null {
  const [head = '', ...ids] = s.split('.');
  if (!/^[yn-]{3,4}$/.test(head)) return null;
  const raw: Record<string, unknown> = { on: ids };
  const qs = head.length === 3 ? QUESTION_IDS.slice(1) : QUESTION_IDS;
  qs.forEach((q, i) => {
    if (head[i] !== '-') raw[q] = head[i] === 'y' ? 'yes' : 'no';
  });
  return sanitize(raw);
}

/** What the fit check keeps in localStorage: the answers on screen, which example they are (if any), and the reader's own answers set aside while an example or shared link is showing. */
export interface SavedFit {
  A: FitAnswers;
  cur: PresetKey | null;
  stash: FitAnswers | null;
}

export const STORE_KEY = 'iwf-fit3';
/** The previous key. Its default state was the Order example, so only answers the reader made themselves carry over. */
export const OLD_STORE_KEY = 'iwf-fit2';

export function restoreSaved(current: unknown, old: unknown): SavedFit | null {
  if (current && typeof current === 'object') {
    const s = current as Record<string, unknown>;
    const A = sanitize(s.A);
    if (!A) return null;
    const stash = sanitize(s.stash);
    return { A, cur: isPresetKey(s.cur) ? s.cur : null, stash: stash && !isBlank(stash) ? stash : null };
  }
  if (old && typeof old === 'object') {
    const s = old as Record<string, unknown>;
    if (isPresetKey(s.cur)) return null;
    const A = sanitize(s.A);
    return A && !isBlank(A) ? { A, cur: null, stash: null } : null;
  }
  return null;
}

/** Rows of the route map: the four questions as stations, each with its exit, then the last stop. */
export function pathRows(a: FitAnswers, o: Outcome, step: Step = currentStep(a)): PathRow[] {
  const b = a.background;
  const f = a.finish;
  const m = a.middle;
  const r = a.retry;
  const bg = b === 'yes';
  const y = bg && f === 'yes';
  const n = y && m === 'no';
  const flip = o === 'wf' && n && r === 'yes';
  const fin = n && (r === 'no' || flip);
  return [
    { question: SHORT.background, id: 'background', current: step === 'background', reached: true, at: !!b, down: bg, exitOn: b === 'no', kind: 'no', label: 'Not Temporal' },
    { question: SHORT.finish, id: 'finish', current: step === 'finish', reached: bg, at: bg && !!f, down: y, exitOn: bg && f === 'no', kind: 'no', label: 'Not Temporal' },
    { question: SHORT.middle, id: 'middle', current: step === 'middle', reached: y, at: y && !!m, down: n, exitOn: y && m === 'yes', kind: 'wf', label: 'Workflow' },
    { question: SHORT.retry, id: 'retry', current: step === 'retry', reached: n, at: n && !!r, down: fin, exitOn: o === 'sa', kind: 'sa', label: 'Standalone Activity' },
    { current: false, reached: fin, at: fin, down: false, exitOn: fin, kind: 'wf', label: flip ? 'Workflow after all' : 'Workflow', last: true },
  ];
}

// ---- The step-by-step flow (the /fit/ page) ----

/** Short names for the questions: the stations on the route map. */
export const SHORT: Record<QuestionId, string> = {
  background: 'In the background?',
  finish: 'Has to finish?',
  middle: 'Has a middle?',
  retry: 'Safe to run again?',
};

export type Step = QuestionId | 'verdict';
const ORDER: QuestionId[] = ['background', 'finish', 'middle', 'retry'];

/** True once the answers reach a verdict (not Temporal, Workflow or Standalone Activity). */
export const isDecided = (a: FitAnswers): boolean => ['none', 'wf', 'sa'].includes(outcome(a));

/** The questions on the reader's path so far, in order: always the first, then whichever the answers lead to. */
export function stepsOnPath(a: FitAnswers): QuestionId[] {
  const s: QuestionId[] = ['background'];
  if (a.background === 'yes') s.push('finish');
  if (a.background === 'yes' && a.finish === 'yes') s.push('middle');
  if (a.background === 'yes' && a.finish === 'yes' && a.middle === 'no') s.push('retry');
  return s;
}

/** Where the flow is: the first unanswered question on the path, or the verdict. */
export function currentStep(a: FitAnswers): Step {
  if (isDecided(a)) return 'verdict';
  return stepsOnPath(a).find((q) => !a[q]) ?? 'background';
}

/** The step before this one, for Back: the previous question on the path, or the last question from the verdict. */
export function previousStep(a: FitAnswers, step: Step): QuestionId | null {
  const path = stepsOnPath(a);
  if (step === 'verdict') return path[path.length - 1];
  const i = path.indexOf(step);
  return i > 0 ? path[i - 1] : null;
}

/** True if this step can be shown for these answers: a question on the path, or the verdict once decided. */
export const isValidStep = (a: FitAnswers, step: unknown): step is Step =>
  step === 'verdict' ? isDecided(a) : stepsOnPath(a).includes(step as QuestionId);

/** Answer a question. Later questions are cleared, so a changed answer always re-walks the tree. Ticks are kept. */
export function answerStep(a: FitAnswers, id: QuestionId, value: YesNo): FitAnswers {
  const next: FitAnswers = { ...a, on: [...a.on], [id]: value };
  for (const q of ORDER.slice(ORDER.indexOf(id) + 1)) delete next[q];
  return next;
}

/** "Question 2" for the step on screen, for screen readers. */
export const stepNumber = (a: FitAnswers, step: QuestionId): number => stepsOnPath(a).indexOf(step) + 1;

// ---- The verdict's big ideas ----

export interface Benefit {
  title: string;
  line: string;
  colour: Colour;
  /** The tour chapter that shows it, as an in-page anchor on the home page. Absent for not-Temporal alternatives. */
  href?: string;
}

const WORKFLOW_BENEFITS: Benefit[] = [
  { title: 'Progress survives crashes', line: 'Each finished step is recorded. If a worker dies, another picks up where it stopped.', colour: 'uv', href: '#durable' },
  { title: 'Retries you don’t write', line: 'Failed calls retry with backoff, and finished steps never run again.', colour: 'red', href: '#activities' },
  { title: 'It can wait, durably', line: 'For a person, a callback or a month-long timer, with no worker busy.', colour: 'amber', href: '#timers' },
  { title: 'You can see and steer it', line: 'Find it by its business ID, then query, signal or update it while it runs.', colour: 'green', href: '#updates' },
];

/**
 * The three or four big ideas behind each outcome: what Temporal gives this job, each linking to the chapter of
 * the tour that shows it. Fixed per outcome, so the verdict is the same for everyone who gets it.
 * For "not Temporal", they're what to use instead.
 */
export function benefits(o: Outcome, a?: FitAnswers): Benefit[] {
  if (o === 'wf') return WORKFLOW_BENEFITS;
  if (o === 'none' && a && isSync(a)) return SYNC_INSTEAD;
  if (o === 'sa')
    return [
      { title: 'A durable job, not a process', line: 'One activity, started from your app, that keeps retrying until it succeeds or times out.', colour: 'red', href: '#standalone' },
      { title: 'Retries and timeouts built in', line: 'Backoff, timeouts and heartbeats come with it. No retry tables to build.', colour: 'red', href: '#activities' },
      { title: 'No accidental duplicates', line: 'Start it with a business ID, and a repeat start is caught.', colour: 'red', href: '#standalone' },
      { title: 'Look it up by ID', line: 'Get its result, check on it or cancel it from anywhere.', colour: 'red', href: '#standalone' },
    ];
  if (o === 'none')
    return [
      { title: 'The caller’s own retry', line: 'When it waits for the answer and can simply ask again.', colour: 'ink' },
      { title: 'A queue or a cron job', line: 'When a lost run now and then doesn’t matter.', colour: 'ink' },
      { title: 'A stream processor', line: 'For high-volume events where you care about the totals.', colour: 'ink' },
    ];
  return [];
}

/** For "not Temporal" because the caller needs the answer in the same request: what to do instead. */
const SYNC_INSTEAD: Benefit[] = [
  { title: 'Keep it in the request', line: 'Answer from your API. If it fails, the caller simply asks again.', colour: 'ink' },
  { title: 'Hand off what has to finish', line: 'If the request also starts work that must finish later, start a Workflow and reply straight away.', colour: 'uv', href: '#durable' },
];

/** For "not Temporal": the one-line version of what would change the answer. */
export const NOT_TEMPORAL_TURN = 'It becomes a Temporal job when someone notices a missing run, or the work grows a wait or a step to undo.';
export const SYNC_TURN = 'It becomes a Temporal job when the answer can come later, or the request starts work that has to finish.';

/** Where the reader could still end up, for the three destinations shown above the questions. */
export type Destination = 'none' | 'wf' | 'sa';
export type DestinationState = 'open' | 'out' | 'here';
export function destinations(a: FitAnswers): Record<Destination, DestinationState> {
  const o = outcome(a);
  if (o === 'none' || o === 'wf' || o === 'sa') {
    const here = o;
    return { none: here === 'none' ? 'here' : 'out', wf: here === 'wf' ? 'here' : 'out', sa: here === 'sa' ? 'here' : 'out' };
  }
  return { none: a.background === 'yes' && a.finish === 'yes' ? 'out' : 'open', wf: 'open', sa: 'open' };
}

/**
 * The answers as they stood when the reader reached this step: on a question, that question and the ones after
 * it are not answered yet. The route map draws from this, so going Back rewinds it.
 */
export function answersBefore(a: FitAnswers, step: Step): FitAnswers {
  if (step === 'verdict') return a;
  const b: FitAnswers = { ...a, on: [...a.on] };
  for (const q of ORDER.slice(ORDER.indexOf(step))) delete b[q];
  return b;
}
