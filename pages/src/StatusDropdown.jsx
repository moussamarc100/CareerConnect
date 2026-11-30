import { isForwardChange } from "./utils/statusRules";

const OPTIONS = ["Applied", "Under Review", "Interview", "Offered", "Rejected"];

// US#06-SP4: only the current status and the statuses it can move forward to can be picked,
// so a recruiter cannot send an application back (the server refuses that with 409 anyway).
function StatusDropdown({ status, disabled, onChange }) {
  return (
    <select
      className={`rt-status-select rt-${String(status).toLowerCase().replace(/\s+/g, "-")}`}
      value={status}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Application status"
    >
      {OPTIONS.map((option) => (
        <option
          key={option}
          value={option}
          disabled={option !== status && !isForwardChange(status, option)}
        >
          {option}
        </option>
      ))}
    </select>
  );
}

export default StatusDropdown;
