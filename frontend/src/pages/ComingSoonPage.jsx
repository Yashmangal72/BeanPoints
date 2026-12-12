// Stand-in for pages we haven't built yet, so every sidebar link works.
export default function ComingSoonPage({ title }) {
  return (
    <>
      <div className="page-head">
        <h1>{title}</h1>
        <p>This page is coming in an upcoming feature.</p>
      </div>
      <div className="card empty-card">Nothing here yet.</div>
    </>
  );
}