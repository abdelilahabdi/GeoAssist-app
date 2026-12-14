import { useState } from "react";

const menus = {
  client: [
    { label: "Vue d'ensemble", href: "#vue-ensemble" },
    { label: "Mes sites", href: "#mes-sites" },
    { label: "Mes signalements", href: "#mes-signalements" },
    { label: "Statistiques", href: "#statistiques" },
    { label: "Nouveau site", href: "#nouveau-site" }
  ],
  technicien: [
    { label: "Vue d'ensemble", href: "#vue-ensemble" },
    { label: "Position et disponibilité", href: "#position" },
    { label: "Interventions à proximité", href: "#interventions-proches" },
    { label: "Mes missions", href: "#mes-missions" }
  ]
};

export default function Sidebar({ role, user, onLogout, menuOuvert, onFermer }) {
  const [actif, setActif] = useState(window.location.hash || "#vue-ensemble");
  const liens = menus[role] || [];

  return (
    <aside
      className={
        "app-sidebar w-full md:w-64 md:shrink-0 bg-[#10271D] text-white p-4 " +
        (menuOuvert ? "flex flex-col" : "hidden md:flex md:flex-col")
      }
    >
      <div className="flex items-center gap-2 mb-6">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#D9F99D" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" fill="#D9F99D" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="#D9F99D" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="text-base font-bold text-[#D9F99D]">GeoAssist</span>
      </div>

      <p className="text-sm font-semibold">{user?.nom}</p>
      <p className="text-xs text-white/70 mb-6">{role}</p>

      <nav className="space-y-2 flex-1">
        {liens.map((lien) => (
          <a
            key={lien.href}
            href={lien.href}
            onClick={() => {
              setActif(lien.href);
              onFermer();
            }}
            className={
              "block rounded-lg px-3 py-2 text-sm " +
              (actif === lien.href ? "bg-white/10 text-[#D9F99D]" : "text-white/80 hover:bg-white/5")
            }
          >
            {lien.label}
          </a>
        ))}
      </nav>

      <button
        type="button"
        onClick={onLogout}
        className="mt-auto w-full rounded-lg bg-[#173D2B] px-3 py-2 text-sm text-white hover:bg-[#10271D]"
      >
        Se déconnecter
      </button>
    </aside>
  );
}
