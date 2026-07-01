import Link from "next/link";

const links = [
  { href: "/", label: "Tableau de bord" },
  { href: "/comptes", label: "Comptes" },
  { href: "/import", label: "Import CSV" },
];

export default function Nav() {
  return (
    <header className="border-b border-neutral-800 bg-neutral-950">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-white">
          Mon Patrimoine
        </Link>
        <nav className="flex items-center gap-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-neutral-300 transition hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <form method="POST" action="/api/auth/logout">
            <button
              type="submit"
              className="text-sm text-neutral-500 transition hover:text-neutral-300"
            >
              Déconnexion
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
