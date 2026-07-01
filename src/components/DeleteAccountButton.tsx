"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteAccountButton({ accountId }: { accountId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Supprimer définitivement ce compte et tout son historique ?")) return;
    setLoading(true);
    await fetch(`/api/accounts/${accountId}`, { method: "DELETE" });
    router.push("/comptes");
    router.refresh();
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="text-sm text-red-400 transition hover:text-red-300 disabled:opacity-50"
    >
      {loading ? "Suppression..." : "Supprimer le compte"}
    </button>
  );
}
