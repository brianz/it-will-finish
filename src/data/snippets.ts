// Static Python snippets shown beside the demos. Keep them correct for the
// Temporal Python SDK: these are what readers will copy.

export const durableWorkflow = `MIN = timedelta(minutes=1)  # every activity needs a timeout

@workflow.defn
class OrderWorkflow:
    @workflow.run
    async def run(self, order: Order) -> str:
        # Each call is a checkpoint. A crash resumes here,
        # not from the top.
        await workflow.execute_activity(
            charge_card, order, start_to_close_timeout=MIN)
        await workflow.execute_activity(
            reserve_stock, order, start_to_close_timeout=MIN)
        await workflow.execute_activity(
            book_courier, order, start_to_close_timeout=MIN)
        await workflow.execute_activity(
            send_receipt, order, start_to_close_timeout=MIN)
        return "done"`;

export const retryPolicy = `await workflow.execute_activity(
    charge_card,
    order,
    # The limit for each attempt
    start_to_close_timeout=timedelta(seconds=30),
    retry_policy=RetryPolicy(
        initial_interval=timedelta(seconds=1),
        backoff_coefficient=2.0,
        maximum_interval=timedelta(seconds=100),
        maximum_attempts=0,  # 0 means no limit
        non_retryable_error_types=["CardDeclined"],
    ),
)`;

export const standaloneActivity = `handle = await client.start_activity(
    send_welcome_email,
    args=[user_id],
    # The business ID makes it addressable and deduplicated
    id=f"send-welcome-email:{user_id}",
    task_queue="emails",
    start_to_close_timeout=timedelta(seconds=30),
)

# Later, from anywhere: is it done, and what did it return?
handle = client.get_activity_handle(
    activity_id=f"send-welcome-email:{user_id}")
result = await handle.result()`;

export const signalWorkflow = `MIN = timedelta(minutes=1)

@workflow.signal
def courier_picked_up(self) -> None:
    self.picked_up = True

# ...inside run()
await workflow.execute_activity(
    request_pickup, order, start_to_close_timeout=MIN)
await workflow.wait_condition(lambda: self.picked_up)
await workflow.execute_activity(
    send_tracking_email, order, start_to_close_timeout=MIN)`;

export const signalWebhook = `handle = client.get_workflow_handle(f"order-{order_id}")
await handle.signal(OrderWorkflow.courier_picked_up)`;

export const approval = `MIN = timedelta(minutes=1)

@workflow.signal
def decide(self, decision: str) -> None:
    self.decision = decision

# ...inside run()
try:
    await workflow.wait_condition(
        lambda: self.decision is not None,
        timeout=timedelta(hours=48))
except asyncio.TimeoutError:
    await workflow.execute_activity(
        page_team_lead, order, start_to_close_timeout=MIN)
    await workflow.wait_condition(
        lambda: self.decision is not None)

if self.decision == "reject":
    await workflow.execute_activity(
        email_cancellation, order, start_to_close_timeout=MIN)
    return "cancelled"`;

export const updatesAndQueries = `@workflow.query
def get_status(self) -> str:
    return self.status

@workflow.signal
def add_gift_note(self, note: str) -> None:
    self.gift_note = note

@workflow.update
def change_address(self, address: str) -> str:
    self.address = address
    return "Address changed. Arrives Friday."

@change_address.validator
def check_address(self, address: str) -> None:
    if self.picked_up:
        raise ValueError("Already picked up")

# From your app or support tool
status = await handle.query(OrderWorkflow.get_status)
reply = await handle.execute_update(
    OrderWorkflow.change_address, "12 Elm St")`;

export const saga = `from temporalio.exceptions import ActivityError

MIN = timedelta(minutes=1)

# ...inside run()
undo = []
try:
    # Register each undo first, in case the step half-succeeds
    undo.append(refund_card)
    await workflow.execute_activity(
        charge_card, order, start_to_close_timeout=MIN)
    undo.append(release_stock)
    await workflow.execute_activity(
        reserve_stock, order, start_to_close_timeout=MIN)
    await workflow.execute_activity(
        book_courier, order, start_to_close_timeout=MIN)
except ActivityError:
    for step in reversed(undo):
        await workflow.execute_activity(
            step, order, start_to_close_timeout=MIN)
    raise`;

export const schedule = `await client.create_schedule(
    "nightly-reconciliation",
    Schedule(
        action=ScheduleActionStartWorkflow(
            ReconcileWorkflow.run,
            id="reconcile",
            task_queue="finance",
        ),
        spec=ScheduleSpec(
            cron_expressions=["0 2 * * *"],
            time_zone_name="America/Chicago",
        ),
        policy=SchedulePolicy(
            overlap=ScheduleOverlapPolicy.SKIP,
            catchup_window=timedelta(hours=6),
        ),
    ),
)

await client.start_workflow(
    MaintenanceWorkflow.run,
    id="maintenance-db-7",
    task_queue="ops",
    start_delay=timedelta(hours=8),
)`;
