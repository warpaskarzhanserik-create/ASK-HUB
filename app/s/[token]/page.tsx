/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { marked } from "marked";
import { db, type ClientFile, type Note, type Project, type Share, type Shot } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { formatSize } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ASK", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };

export default async function ClientPage({ params }: Props) {
  const { token } = await params;
  if (!/^[\w-]{6,40}$/.test(token)) notFound();
  const sql = await db();
  const [share] = await sql<Share[]>`select * from shares where token = ${token}`;
  if (!share) notFound();
  const pid = share.project_id;
  const [[project], notes, shots, files] = await Promise.all([
    sql<Project[]>`select * from projects where id = ${pid}`,
    share.note_ids.length
      ? sql<Note[]>`select * from notes where project_id = ${pid} and id = any(${share.note_ids})`
      : Promise.resolve([] as Note[]),
    share.show_board ? sql<Shot[]>`select * from shots where project_id = ${pid} order by position, id` : Promise.resolve([] as Shot[]),
    share.show_files ? sql<ClientFile[]>`select * from files where project_id = ${pid} order by created_at desc` : Promise.resolve([] as ClientFile[]),
  ]);
  if (!project) notFound();
  // keep the order the notes were ticked in
  notes.sort((a, b) => share.note_ids.indexOf(a.id) - share.note_ids.indexOf(b.id));
  const total = shots.reduce((s, x) => s + (parseFloat(x.duration.replace(",", ".")) || 0), 0);
  const sections = [
    ...notes.map((n) => ({ key: `n${n.id}`, title: n.title })),
    ...(shots.length ? [{ key: "board", title: "Раскадровка" }] : []),
    ...(files.length ? [{ key: "files", title: "Документы" }] : []),
  ];

  return (
    <>
      <header className="top">
        <span className="brand" aria-label="ASK"><Logo variant="star" size={24} /></span>
        <div className="crumbs"><strong>{project.name}</strong></div>
        <span className="top-meta">Ambition · Strategy · Knowledge</span>
      </header>
      <main className="wrap client">
        <section className="page-title">
          <span className="label">Для клиента · {new Date().toLocaleDateString("ru-RU")}</span>
          <h1>{project.name}</h1>
          {share.message && <p className="client-msg">{share.message}</p>}
          {sections.length > 1 && (
            <nav className="client-toc">
              {sections.map((s, i) => (
                <a key={s.key} href={`#${s.key}`}><span>{String(i + 1).padStart(2, "0")}</span>{s.title}</a>
              ))}
            </nav>
          )}
        </section>

        {sections.length === 0 && <p className="empty">Здесь пока ничего нет.</p>}

        {notes.map((n) => (
          <section key={n.id} id={`n${n.id}`} className="client-sec">
            <h2>{n.title}</h2>
            <div className="md" dangerouslySetInnerHTML={{ __html: marked.parse(n.body || "", { async: false, gfm: true, breaks: true }) as string }} />
          </section>
        ))}

        {shots.length > 0 && (
          <section id="board" className="client-sec">
            <h2>Раскадровка <span className="muted small">· {shots.length} кадров{total ? ` · ~${Math.round(total)} сек` : ""}</span></h2>
            <div className="shots">
              {shots.map((s, i) => (
                <div key={s.id} className="card shot">
                  <div className="shot-img ro">
                    <span className="big-n">{String(i + 1).padStart(2, "0")}</span>
                    {s.image_url && <img src={s.image_url} alt="" />}
                  </div>
                  <div className="shot-body ro">
                    {s.scene && <strong>{s.scene}</strong>}
                    {(s.shot_size || s.duration) && (
                      <span className="muted small">{[s.shot_size, s.duration && `${s.duration} сек`].filter(Boolean).join(" · ")}</span>
                    )}
                    {s.description && <p>{s.description}</p>}
                    {s.camera && <p className="small"><span className="muted">Камера: </span>{s.camera}</p>}
                    {s.sound && <p className="small"><span className="muted">Звук: </span>{s.sound}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {files.length > 0 && (
          <section id="files" className="client-sec">
            <h2>Документы</h2>
            <div className="cfiles">
              {files.map((f) => (
                <div key={f.id} className="cfile">
                  <span className="cfile-ico">PDF</span>
                  <div className="cfile-main">
                    <a href={`/f/${f.token}`} target="_blank" rel="noreferrer" className="cfile-name">{f.name}</a>
                    <span className="muted small">{formatSize(Number(f.size))}</span>
                  </div>
                  <div className="row cfile-acts">
                    <a className="btn" href={`/f/${f.token}`} target="_blank" rel="noreferrer">Открыть</a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
