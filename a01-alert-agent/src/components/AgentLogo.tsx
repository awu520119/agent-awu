export default function AgentLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className="agent-logo" fill="none">
      <defs>
        <linearGradient
          id="agent-logo-bg"
          x1="4"
          y1="3"
          x2="36"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#292B30" />
          <stop offset="1" stopColor="#08090B" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="12" fill="url(#agent-logo-bg)" />
      <circle cx="20" cy="20" r="11.5" stroke="white" strokeOpacity=".42" />
      <circle cx="20" cy="20" r="6.5" stroke="white" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="2.2" fill="#D7D9DE" />
      <path
        d="M20 5v8m15 7h-8M20 35v-8M5 20h8"
        stroke="white"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path d="m26.8 13.2 3-3" stroke="#D7D9DE" strokeWidth="2" strokeLinecap="round" />
      <circle cx="30" cy="10" r="1.8" fill="#D7D9DE" />
    </svg>
  );
}
