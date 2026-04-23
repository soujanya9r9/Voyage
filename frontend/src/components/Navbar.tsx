import { motion, useScroll, useTransform } from "framer-motion";
import { BookmarkCheck, Sparkles } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Logo from "./Logo";

export default function Navbar() {
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 80], [0, 1]);
  const location = useLocation();
  const isLanding = location.pathname === "/";

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40"
    >
      <motion.div
        style={{ opacity: isLanding ? opacity : 1 }}
        className="absolute inset-0 border-b border-tea-500/15"
        // lightweight teal glass — no aggressive blur, stays snappy
      >
        <div className="absolute inset-0 bg-[#003135]/85" style={{ backdropFilter: "blur(8px)" }} />
      </motion.div>
      <nav className="relative max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
        <Link to="/" className="group">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <NavLink
            to="/plan"
            className={({ isActive }) =>
              `btn-ghost ${isActive ? "text-ink-50 bg-sun-500/10" : ""}`
            }
          >
            <Sparkles size={14} className="text-sun-400" />
            Plan a trip
          </NavLink>
          <NavLink
            to="/saved"
            className={({ isActive }) =>
              `btn-ghost ${isActive ? "text-ink-50 bg-sun-500/10" : ""}`
            }
          >
            <BookmarkCheck size={14} />
            Saved
          </NavLink>
          <Link
            to="/plan"
            className="btn-primary ml-2 hidden sm:inline-flex text-[13px] !py-2 !px-4"
          >
            New itinerary
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}
