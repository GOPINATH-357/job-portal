import { STATUS } from "../utils/format";

export default function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, tone: "grey" };
  return <span className={`badge badge-${s.tone}`}>{s.label}</span>;
}
