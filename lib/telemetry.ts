// Minimal telemetry/logging scaffold
// Configure TELEMETRY_WRITE_KEY in CI or environment to enable sending real events.

type Event = {
  name: string;
  properties?: Record<string, unknown>;
};

export function initTelemetry() {
  const key = process.env.TELEMETRY_WRITE_KEY || '';
  if (!key) {
    console.info('[telemetry] TELEMETRY_WRITE_KEY not set — running in noop mode');
    return;
  }
  // Placeholder: initialize real telemetry client here (e.g., Segment, Sentry, Datadog)
  console.info('[telemetry] initialized (placeholder)');
}

export function trackEvent(e: Event) {
  const key = process.env.TELEMETRY_WRITE_KEY || '';
  if (!key) {
    console.debug('[telemetry] (noop) event:', e.name, e.properties || {});
    return;
  }
  // Placeholder: send event to provider
  console.debug('[telemetry] would send event:', e.name);
}
