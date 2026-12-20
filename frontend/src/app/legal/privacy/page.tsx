export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-500">
        <strong>Template Notice:</strong> Legal review is required before production launch.
      </div>
      <h1 className="text-3xl font-bold">Privacy Policy (Template)</h1>
      <p className="text-sm text-muted-foreground">
        Alpha Intern collects only the account details required to authenticate your placement preparation workspace
        (name, email, optional phone number, learning progress, and security session logs).
      </p>
      <section className="space-y-2 text-sm text-muted-foreground">
        <h2 className="text-lg font-semibold text-foreground">Security &amp; Session Metadata</h2>
        <p>
          IP addresses and user-agent strings may be recorded in active session records and security audit logs to
          detect unauthorized access and refresh-token reuse. Retention is configurable via platform policy.
        </p>
      </section>
    </div>
  );
}
