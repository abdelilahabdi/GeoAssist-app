import { useEffect, useState } from "react";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [session, setSession] = useState(null);
  const [verification, setVerification] = useState(true);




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



if (session) {
  const titre = session.user.role === "client"
    ? "Espace client"
    : "Espace technicien";

  return (
    <main>
      <h1>{titre}</h1>
      <p>Bienvenue {session.user.nom}</p>
      <button onClick={handleLogout}>
        Se déconnecter
      </button>
    </main>
  );
}

  return (
    <main>
      <h1>Connexion à GeoAssist</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        <button type="submit">Se connecter</button>
      </form>
      <p role="status">{message}</p>
    </main>
  );
}

export default App;