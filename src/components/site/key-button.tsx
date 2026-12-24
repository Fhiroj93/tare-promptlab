"use client";

import dynamic from "next/dynamic";
import { useAiSession } from "@/lib/ai/session";
import { openKeyDesk, useKeyDesk } from "@/lib/shop/key-desk";
import { shortName } from "@/lib/shop/names";

// Most visitors never open it, so it is not part of the first load.
const KeyDesk = dynamic(() => import("./key-desk").then((module) => module.KeyDesk), { ssr: false });

export function KeyButton() {
  const session = useAiSession();
  const { isOpen } = useKeyDesk();
  return (
    <>
      <button type="button" className="rail-link" onClick={() => openKeyDesk()}>
        {session ? `Key: ${shortName(session)}` : "Your key"}
      </button>
      {isOpen && <KeyDesk />}
    </>
  );
}
