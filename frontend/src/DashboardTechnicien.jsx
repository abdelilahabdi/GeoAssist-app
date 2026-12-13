export default function DashboardTechnicien({ nom }) {
  const accesRapides = [
    {
      titre: "Position et disponibilité",
      description: "Gérer votre disponibilité et votre position.",
      href: "#position",
      icone: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#173D2B" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" fill="#173D2B" />
        </svg>
      )
    },
    {
      titre: "Interventions à proximité",
      description: "Rechercher les interventions proches de vous.",
      href: "#interventions-proches",
      icone: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3v10" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 17h.01" stroke="#173D2B" strokeWidth="3" strokeLinecap="round" />
          <path d="M5 21h14" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    },
    {
      titre: "Mes missions",
      description: "Suivre vos missions en cours et terminées.",
      href: "#mes-missions",
      icone: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 19V9M12 19V5M19 19v-7" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    }
  ];

  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-[#10271D] p-6 text-white shadow-md">
        <h1 className="dashboard-title">Tableau de bord</h1>
        <p className="mt-2 text-white/90">
          Bienvenue {nom}. Gérez votre disponibilité, votre position et vos missions.
        </p>
        <p className="mt-2 text-sm text-white/75">
          Interventions techniques de proximité pour les techniciens.
        </p>
        <a
          href="#interventions-proches"
          className="mt-4 inline-block rounded-lg bg-[#D9F99D] px-4 py-2 text-sm font-semibold text-[#10271D] hover:bg-white"
        >
          Rechercher une intervention
        </a>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-[#173D2B]">Accès rapide</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {accesRapides.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="block rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="mb-3">{item.icone}</div>
              <h3 className="font-semibold text-[#173D2B]">{item.titre}</h3>
              <p className="mt-1 text-sm text-gray-600">{item.description}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
