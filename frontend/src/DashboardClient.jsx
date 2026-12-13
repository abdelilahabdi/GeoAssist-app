export default function DashboardClient({ nom }) {
  const accesRapides = [
    {
      titre: "Mes sites",
      description: "Consulter et modifier vos sites.",
      href: "#mes-sites",
      icone: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 20V10l8-6 8 6v10" stroke="#173D2B" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 20v-6h6v6" stroke="#173D2B" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      )
    },
    {
      titre: "Mes signalements",
      description: "Suivre vos interventions par statut.",
      href: "#mes-signalements",
      icone: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3v10" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 17h.01" stroke="#173D2B" strokeWidth="3" strokeLinecap="round" />
          <path d="M5 21h14" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    },
    {
      titre: "Statistiques",
      description: "Voir les résultats par secteur et période.",
      href: "#statistiques",
      icone: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 19V9M12 19V5M19 19v-7" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    },
    {
      titre: "Nouveau site",
      description: "Ajouter un site à votre espace.",
      href: "#nouveau-site",
      icone: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    }
  ];

  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-[#10271D] p-6 text-white shadow-md">
        <h1 className="dashboard-title">Tableau de bord</h1>
        <p className="mt-2 text-white/90">
          Bienvenue {nom}. Retrouvez ici vos sites, vos signalements et vos statistiques.
        </p>
        <p className="mt-2 text-sm text-white/75">
          Gérez vos interventions techniques de proximité depuis un seul espace.
        </p>
        <a
          href="#nouveau-site"
          className="mt-4 inline-block rounded-lg bg-[#D9F99D] px-4 py-2 text-sm font-semibold text-[#10271D] hover:bg-white"
        >
          Nouveau site
        </a>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-[#173D2B]">Accès rapide</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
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
