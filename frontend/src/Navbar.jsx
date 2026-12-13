export default function Navbar({ title, user, role, onToggleMenu }) {
  return (
    <header className="app-navbar bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMenu}
          className="md:hidden rounded-lg border border-gray-300 px-2 py-1 text-gray-700"
          aria-label="Ouvrir le menu"
        >
          ☰
        </button>
        <h2 className="text-lg font-semibold text-[#173D2B]">{title}</h2>
      </div>

      <div className="text-right">
        <p className="text-sm font-medium text-gray-800">{user?.nom}</p>
        <p className="text-xs text-gray-500">{role}</p>
      </div>
    </header>
  );
}
