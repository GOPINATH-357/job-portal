import { Check } from "lucide-react";
import { PIPELINE, STATUS } from "../utils/format";

/** Visual tracker: shows how far along the hiring path an application is. */
export default function StatusPipeline({ status }) {
  const closed = status === "REJECTED" || status === "WITHDRAWN";
  const reached = closed ? -1 : PIPELINE.indexOf(status);
  const steps = PIPELINE.filter((s) => s !== "HIRED" || status === "HIRED");

  return (
    <ol className={`pipeline ${closed ? "is-closed" : ""}`}>
      {steps.map((s, i) => {
        const state = i < reached ? "done" : i === reached ? "current" : "todo";
        return (
          <li key={s} className={`pipe-step ${state}`}>
            <span className="pipe-dot">{state === "done" && <Check size={12} strokeWidth={3} />}</span>
            <span className="pipe-label">{STATUS[s].label}</span>
          </li>
        );
      })}
    </ol>
  );
}
