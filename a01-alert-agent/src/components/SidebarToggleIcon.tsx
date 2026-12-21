export default function SidebarToggleIcon({ reversed = false }: { reversed?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`sidebar-toggle-icon${reversed ? ' reversed' : ''}`}
      viewBox="0 0 24 24"
      fill="none"
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="M9 5v14" />
    </svg>
  );
}
