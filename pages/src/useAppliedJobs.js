import { useCallback, useEffect, useState } from "react";

// Which jobs has the logged-in job seeker already applied to?
// (A withdrawn application does not count, the user may apply again.)
function useAppliedJobs() {
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());

  useEffect(() => {
    let cancelled = false;

    async function loadApplied() {
      try {
        const response = await fetch("/api/applications/me", { credentials: "same-origin" });
        if (!response.ok) {
          return;
        }
        const result = await response.json();
        if (!cancelled) {
          setAppliedJobIds(
            new Set(
              result.applications
                .filter((application) => application.status !== "Withdrawn")
                .map((application) => application.jobId)
            )
          );
        }
      } catch {
        // The buttons simply start as "Apply" if this fails (the server still blocks duplicates).
      }
    }

    loadApplied();
    return () => {
      cancelled = true;
    };
  }, []);

  // Called right after a successful application so the button updates without a reload.
  const markApplied = useCallback((jobId) => {
    setAppliedJobIds((prev) => new Set(prev).add(jobId));
  }, []);

  return { appliedJobIds, markApplied };
}

export default useAppliedJobs;
