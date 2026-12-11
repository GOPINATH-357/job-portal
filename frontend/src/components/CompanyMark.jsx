const PALETTE = ["#3B4CCA", "#0F8B8D", "#B4541A", "#7A3FB8", "#2E7D32", "#C2185B", "#1F5F99"];

export default function CompanyMark({ name = "?", size = "md" }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span className={`company-mark ${size}`} style={{ background: PALETTE[hash % PALETTE.length] }} aria-hidden>
      {name.trim()[0]?.toUpperCase() || "?"}
    </span>
  );
}
