import { Link } from "react-router-dom";
import "../styles/branding.css";

export default function BrandLogo({
  variant = "header",
}) {
  return (
    <Link
      to="/"
      className={`ls-brand-logo ls-brand-logo--${variant}`}
      aria-label="LocalSetu Home"
    >
      <img
        src="/branding/localsetu-header.png"
        alt="LocalSetu — Connect, Access, Grow"
        className="ls-brand-logo-image"
      />
    </Link>
  );
}