"use client";

import type { Fix, Note } from "@/lib/review/types";

interface Props {
  notes: readonly Note[];
  open: string | null;
  onOpen: (id: string | null) => void;
  onTake: (note: Note, fix: Fix) => void;
}

/** What the rules found. Pointing at a note shows its place in the text. */
export function Notes({ notes, open, onOpen, onTake }: Props) {
  return (
    <ul className="notes">
      {notes.map((note) => (
        <li key={note.id} data-open={note.id === open || undefined} onPointerEnter={() => onOpen(note.id)} onFocus={() => onOpen(note.id)}>
          <h3>
            {note.title}
            <span>{note.points ? `${note.points} points` : "no points"}</span>
          </h3>
          <p>{note.why}</p>
          <div>
            {note.fixes.map((fix) => (
              <button key={fix.label} type="button" onClick={() => onTake(note, fix)}>
                {fix.label}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
