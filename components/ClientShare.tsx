"use client";
import { useState, useTransition } from "react";
import type { Note, Share } from "@/lib/db";
import { ensureShare, resetShareToken, saveShare } from "@/app/actions";

type Props = { projectId: number; share: Share | null; notes: Pick<Note, "id" | "title">[]; shots: number; files: number };

export default function ClientShare({ projectId, share, notes, shots, files }: Props) {
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState(share?.message ?? "");
  const [noteIds, setNoteIds] = useState<number[]>(share?.note_ids ?? []);
  const [board, setBoard] = useState(share?.show_board ?? false);
  const [showFiles, setShowFiles] = useState(share?.show_files ?? true);

  if (!share) {
    return (
      <div className="card pad stack share">
        <h2>Страница для клиента</h2>
        <span className="muted small">
          Одна ссылка, по которой клиент без регистрации видит то, что ты выберешь: КП, сценарий, раскадровку, PDF. Остальной проект он не видит.
        </span>
        <div><button className="primary" disabled={pending} onClick={() => start(() => ensureShare(projectId))}>Создать страницу для клиента</button></div>
      </div>
    );
  }

  const save = (patch: Partial<{ message: string; note_ids: number[]; show_board: boolean; show_files: boolean }>) =>
    start(() => saveShare(projectId, { message, note_ids: noteIds, show_board: board, show_files: showFiles, ...patch }));

  const toggleNote = (id: number) => {
    const next = noteIds.includes(id) ? noteIds.filter((x) => x !== id) : [...noteIds, id];
    setNoteIds(next);
    save({ note_ids: next });
  };

  const link = () => `${window.location.origin}/s/${share.token}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link()); } catch { window.prompt("Ссылка для клиента:", link()); }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const nothing = !noteIds.length && !board && !showFiles;

  return (
    <div className="card pad stack share" style={{ opacity: pending ? 0.7 : 1 }}>
      <div className="row">
        <h2 className="grow">Страница для клиента</h2>
        <button className={copied ? "primary" : ""} onClick={copy}>{copied ? "Скопировано ✓" : "Скопировать ссылку"}</button>
        <a className="btn" href={`/s/${share.token}`} target="_blank" rel="noreferrer">Открыть как клиент</a>
      </div>
      <span className="muted small">Клиент открывает ссылку без регистрации и пароля и видит только то, что отмечено ниже. Всё сохраняется само.</span>

      <textarea
        value={message}
        placeholder="Обращение к клиенту (необязательно). Например: «Добрый день! Ниже КП, сценарий и раскадровка по проекту»"
        onChange={(e) => setMessage(e.target.value)}
        onBlur={() => message !== share.message && save({ message })}
      />

      <div className="share-opts">
        <span className="label">Заметки (КП, сценарий, тексты)</span>
        {notes.length === 0 && <span className="muted small">Заметок пока нет. Создай их во вкладке «Заметки».</span>}
        {notes.map((n) => (
          <label key={n.id}><input type="checkbox" checked={noteIds.includes(n.id)} onChange={() => toggleNote(n.id)} />{n.title}</label>
        ))}
        <span className="label">Ещё</span>
        <label>
          <input type="checkbox" checked={board} onChange={(e) => { setBoard(e.target.checked); save({ show_board: e.target.checked }); }} />
          Раскадровка <span className="muted small">· {shots} кадров</span>
        </label>
        <label>
          <input type="checkbox" checked={showFiles} onChange={(e) => { setShowFiles(e.target.checked); save({ show_files: e.target.checked }); }} />
          PDF‑файлы <span className="muted small">· {files} шт., загружаются ниже</span>
        </label>
      </div>
      {nothing && <span className="small danger">Ничего не выбрано: клиент увидит пустую страницу.</span>}

      <div className="row">
        <button className="ghost small muted" onClick={() => {
          if (confirm("Сделать новую ссылку? Старая перестанет работать у всех, кому ты её отправлял.")) start(() => resetShareToken(projectId));
        }}>Сменить ссылку (старая перестанет работать)</button>
      </div>
    </div>
  );
}
