import { useState } from "react";
import { X } from "lucide-react";

/** Type a skill, press Enter or comma to add it as a chip. */
export default function SkillInput({ value = [], onChange, placeholder = "Type a skill and press Enter", id }) {
  const [text, setText] = useState("");

  const add = (raw) => {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    const next = [...value];
    parts.forEach((p) => {
      if (!next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
    });
    onChange(next);
    setText("");
  };

  const onKeyDown = (e) => {
    if ((e.key === "Enter" || e.key === ",") && text.trim()) {
      e.preventDefault();
      add(text);
    } else if (e.key === "Backspace" && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="skill-input" onClick={() => document.getElementById(id)?.focus()}>
      {value.map((s) => (
        <span key={s} className="chip chip-removable">
          {s}
          <button type="button" onClick={() => onChange(value.filter((v) => v !== s))} aria-label={`Remove ${s}`}>
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => text.trim() && add(text)}
        placeholder={value.length ? "" : placeholder}
      />
    </div>
  );
}
