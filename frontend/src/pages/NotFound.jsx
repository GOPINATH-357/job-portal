import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import EmptyState from "../components/EmptyState";

export default function NotFound() {
  return (
    <div className="container page">
      <EmptyState icon={Compass} title="This page doesn't exist" text="The link may be broken or the page was moved."
        action={<Link to="/jobs" className="btn btn-primary">Browse jobs</Link>} />
    </div>
  );
}
