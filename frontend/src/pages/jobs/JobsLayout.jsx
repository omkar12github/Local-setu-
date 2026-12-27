import {
  NavLink,
  Outlet,
} from "react-router-dom";

import {
  SavedJobsProvider,
} from "../../components/jobs/SaveJobButton";

export default function JobsLayout() {
  return (
    <SavedJobsProvider>

      <nav
        className="ls-career-navigation"
        aria-label="Career navigation"
      >

        <NavLink to="/jobs" end>
          Discover Jobs
        </NavLink>

        <NavLink to="/jobs/listings">
          All Vacancies
        </NavLink>

        <NavLink to="/jobs/saved">
          Saved Jobs
        </NavLink>

        <NavLink to="/jobs/applications">
          My Applications
        </NavLink>

      </nav>

      <Outlet />

    </SavedJobsProvider>
  );
}