const OPTIONS = ["Applied", "Under Review", "Interview", "Offered", "Rejected"];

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
        <option key={option} value={option} disabled={option === "Applied"}>
          {option}
        </option>
      ))}
    </select>
  );
}

export default StatusDropdown;