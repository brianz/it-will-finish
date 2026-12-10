// Generates the "first sketch" of Python shown in the fit check's verdict.
// It is a starting point, not runnable code: activity functions and types are placeholders.
// Python SDK conventions used here are checked against the Temporal Python SDK:
//   workflow.execute_activity(fn, arg, start_to_close_timeout=...), workflow.sleep(timedelta),
//   workflow.wait_condition(fn, timeout=...) raising asyncio.TimeoutError,
//   client.start_activity(fn, args=[...], id=..., task_queue=..., start_to_close_timeout=...) for Standalone Activities.

import { type FitAnswers, type Preset, type PresetKey, PRESETS, effective, isOn, outcome } from './fit';

export function sketch(a: FitAnswers, presetKey: PresetKey | null): string {
  const o = outcome(a);
  const p: Partial<Preset> = presetKey ? PRESETS[presetKey] : {};
  if (o === 'sa') return activitySketch(a, p);
  if (o === 'wf') return workflowSketch(a, p);
  return '';
}

function activitySketch(a: FitAnswers, p: Partial<Preset>): string {
  const fn = p.fn ?? 'do_the_job';
  const key = p.key ?? 'do-the-job:{job_id}';
  const L = [
    'from datetime import timedelta',
    '',
    '# The same activity code a workflow would use, started from your app.',
    '# Standalone Activities are in Public Preview.',
    'handle = await client.start_activity(',
    `    ${fn},`,
    `    args=[${p.arg ?? 'job_id'}],`,
    '    # The business ID makes it addressable and deduplicated',
    `    id=f"${key}",`,
    `    task_queue="${p.taskQueue ?? 'jobs'}",`,
    '    start_to_close_timeout=timedelta(minutes=5),',
    ')',
  ];
  if (isOn(a, 's4')) L.push('', '# Anyone can check on it later by ID', 'handle = client.get_activity_handle(', `    activity_id=f"${key}")`, 'result = await handle.result()');
  if (isOn(a, 'x1')) L.push('', '# Recurring? Schedules start a Workflow on each run:', '# docs.temporal.io/schedule');
  if (isOn(a, 'x3')) L.push('', '# Offer it to other teams as a Nexus operation: docs.temporal.io/nexus');
  return L.join('\n');
}

function workflowSketch(a: FitAnswers, p: Partial<Preset>): string {
  const e = (id: string) => effective(a, id);
  const name = p.className ?? 'MyWorkflow';
  const I = '        ';
  const saga = e('w3');
  const person = e('wp');
  const event = e('we');
  const timer = e('wt');
  const talk = e('w4');
  const track = e('w6') || talk;
  // Two lines, so the call fits the narrow verdict panel.
  const act = (fn: string) => [`await workflow.execute_activity(`, `    ${fn}, job, start_to_close_timeout=MIN)`];

  const L = ['import asyncio', 'from datetime import timedelta', 'from temporalio import workflow'];
  if (saga) L.push('from temporalio.exceptions import ActivityError');
  L.push('', 'MIN = timedelta(minutes=1)', '', '@workflow.defn', `class ${name}:`, '    def __init__(self) -> None:', '        self.status = "started"');
  if (person) L.push('        self.decision: str | None = None');
  if (event) L.push('        self.event_received = False');
  if (talk) L.push('        self.details: dict = {}');
  L.push('', '    @workflow.run', '    async def run(self, job: Job) -> str:');

  // Body lines, relative to the method's indentation.
  const B: string[] = [];
  if (saga) B.push('# Register each undo first, in case the step half-succeeds', 'undo.append(undo_first_step)');
  B.push(...act('first_step'));
  if (saga) B.push('undo.append(undo_second_step)');
  B.push(...act('second_step'));
  if (event) B.push('', '# Wait for the other system. Your webhook handler', '# sends the signal.', 'await workflow.wait_condition(lambda: self.event_received)');
  if (person)
    B.push(
      '',
      '# Wait for a person; escalate after two days',
      'try:',
      '    await workflow.wait_condition(',
      '        lambda: self.decision is not None,',
      '        timeout=timedelta(days=2))',
      'except asyncio.TimeoutError:',
      ...act('escalate').map((l) => '    ' + l),
    );
  if (timer) B.push('', '# Durable timer: no worker is busy while this waits', 'await workflow.sleep(timedelta(days=30))');
  B.push('', ...act('final_step'));

  if (saga) {
    L.push(I + 'undo = []', I + 'try:');
    B.forEach((l) => L.push(l ? I + '    ' + l : ''));
    L.push(I + 'except ActivityError:', I + '    for step in reversed(undo):', I + '        await workflow.execute_activity(', I + '            step, job, start_to_close_timeout=MIN)', I + '    raise');
  } else {
    B.forEach((l) => L.push(l ? I + l : ''));
  }
  if (isOn(a, 'a4')) L.push('', I + '# Long-lived? workflow.continue_as_new(...) keeps history bounded');
  L.push('', I + 'self.status = "done"', I + 'return self.status');

  if (event) L.push('', '    @workflow.signal', '    def external_event(self) -> None:', '        self.event_received = True');
  if (person) L.push('', '    @workflow.signal', '    def decide(self, decision: str) -> None:', '        self.decision = decision');
  if (track) L.push('', '    @workflow.query', '    def get_status(self) -> str:', '        return self.status');
  if (talk)
    L.push(
      '',
      '    @workflow.update',
      '    def change(self, details: dict) -> str:',
      '        self.details.update(details)',
      '        return "changed"',
      '',
      '    @change.validator',
      '    def check_change(self, details: dict) -> None:',
      '        if self.status == "done":',
      '            raise ValueError("Too late to change")',
    );
  if (e('w6'))
    L.push(
      '',
      '# Start it with the business ID: one open run per entity',
      '# await client.start_workflow(',
      `#     ${name}.run, job,`,
      `#     id=f"${p.idPrefix ?? 'job'}-{job.id}", task_queue="${p.taskQueue ?? 'work'}")`,
    );
  if (isOn(a, 'x1')) L.push('', '# Run it on a Schedule: client.create_schedule(...)', '# with a ScheduleActionStartWorkflow action');
  if (isOn(a, 'x2')) L.push('', '# Start it later: client.start_workflow(...,', '#     start_delay=timedelta(minutes=30))');
  if (isOn(a, 'x3')) L.push('', '# Offer it to other teams as a Nexus operation: docs.temporal.io/nexus');
  return L.join('\n');
}
