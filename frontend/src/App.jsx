import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import "./App.css";
import Layout from "./Layout";
//import SecteurSelect from "./SecteurSelect";
import MesSites from "./MesSites";
import EspaceTechnicien from "./EspaceTechnicien";
import MesSignalements from "./MesSignalements";
import NouveauSite from "./NouveauSite";
import StatistiquesSecteurs from "./StatistiquesSecteurs";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [session, setSession] = useState(null);
  const [verification, setVerification] = useState(true);
  const [versionSites, setVersionSites] = useState(0);



  useEffect(() => {
  let active = true;

  async function restaurerSession() {
    try {
      const token = sessionStorage.getItem("geoassist_token");
      if (!token) return;

      const response = await fetch("/api/auth/me", {
        headers: { Authorization: "Bearer " + token }
      });

      if (!active) return;

      if (response.status === 401) {
        sessionStorage.removeItem("geoassist_token");
        setMessage("Session expirée ou invalide. Reconnectez-vous.");
        return;
      }

      if (!response.ok) {
        setMessage("Impossible de vérifier la session. Réessayez.");
        return;
      }

      const user = await response.json();
      if (active) setSession({ token, user });
    } catch {
      if (active) setMessage("Impossible de joindre le serveur.");
    } finally {
      if (active) setVerification(false);
    }
  }

  restaurerSession();

  return () => {
    active = false;
  };
}, []);





  async function handleSubmit(event) {
  event.preventDefault();
  setMessage("Connexion en cours…");

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    if (response.status === 401) {
      setMessage("E-mail ou mot de passe incorrect.");
      return;
    }

    if (!response.ok) {
      setMessage("La connexion a échoué. Réessaie.");
      return;
    }

    const data = await response.json();
    sessionStorage.setItem("geoassist_token", data.token);
    setSession(data);
    setPassword("");
    setMessage("");
  } catch {
    setMessage("Impossible de joindre le serveur.");
  }
}

function handleLogout() {
  sessionStorage.removeItem("geoassist_token");
  setSession(null);
  setMessage("");
}



if (verification) {
  return <p>Vérification de la session…</p>;
}








  let page = (
    <div className="login-page flex flex-col md:flex-row">
      <section className="md:w-1/2 bg-[#10271D] text-white p-8 flex flex-col justify-center text-left">
        <div className="max-w-md mx-auto w-full">
          <div className="flex items-center gap-2">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" stroke="#D9F99D" strokeWidth="2" />
              <circle cx="12" cy="12" r="3" fill="#D9F99D" />
              <path
                d="M12 3v3M12 18v3M3 12h3M18 12h3"
                stroke="#D9F99D"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <p className="text-base font-bold text-[#D9F99D]">GeoAssist</p>
          </div>
          <h1 className="login-title mt-2 mb-4">
            Vos interventions. Plus proches. Mieux organisées.
          </h1>
          <p className="mt-2 mb-6 text-white/80">
            Interventions techniques de proximité. Gérez vos sites, signalez des
            pannes et suivez vos interventions facilement.
          </p>
          <div className="mt-8 h-2 w-16 bg-[#D9F99D] rounded"></div>
        </div>
      </section>

      <section className="md:w-1/2 bg-[#F4F6F8] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-md p-8">
          <h2 className="login-form-title text-2xl font-bold text-left">
            Connexion
          </h2>
          <p className="text-gray-600 mt-1 mb-6 text-left">
            Accédez à votre espace GeoAssist.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-1 text-left"
                htmlFor="email"
              >
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#173D2B]"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-1 text-left"
                htmlFor="password"
              >
                Mot de passe
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#173D2B]"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#173D2B] text-white py-2 rounded-lg hover:bg-[#10271D]"
            >
              Se connecter
            </button>
          </form>

          <p role="status" className="mt-4 text-sm text-red-600 text-left">
            {message}
          </p>
        </div>
      </section>
    </div>
  );

  let chemin = "/login";

  if (session) {
    const role = session.user.role;
    chemin = "/" + role;

    const titre = role === "client" ? "Espace client" : "Espace technicien";

    page = (
      <Layout user={session.user} role={role} title={titre} onLogout={handleLogout}>
        {role === "technicien" && (
          <>
            <section id="vue-ensemble" className="mb-6">
              <h1 className="text-2xl font-bold text-[#173D2B]">{titre}</h1>
              <p className="text-gray-600">Bienvenue {session.user.nom}</p>
            </section>
            <EspaceTechnicien key={session.token} token={session.token} />
          </>
        )}

        {role === "client" && (
          <>
            <section id="vue-ensemble" className="mb-6">
              <h1 className="text-2xl font-bold text-[#173D2B]">{titre}</h1>
              <p className="text-gray-600">Bienvenue {session.user.nom}</p>
            </section>
            <section id="mes-sites" className="mb-6">
              <MesSites key={versionSites} token={session.token} />
            </section>
            <section id="mes-signalements" className="mb-6">
              <MesSignalements token={session.token} />
            </section>
            <section id="statistiques" className="mb-6">
              <StatistiquesSecteurs token={session.token} />
            </section>
            <section id="nouveau-site" className="mb-6">
              <NouveauSite
                token={session.token}
                onCree={() => setVersionSites((version) => version + 1)}
              />
            </section>
          </>
        )}
      </Layout>
    );
  }

  return (
    <Routes>
      <Route path={chemin} element={page} />
      <Route path="*" element={<Navigate to={chemin} replace />} />
    </Routes>
  );
}

export default App;