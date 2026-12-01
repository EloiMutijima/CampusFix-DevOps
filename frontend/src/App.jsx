import { useEffect, useMemo, useState } from 'react';

const emptyForm = { title: '', location: '', category: 'Electrical', description: '' };

function App() {
  const [issues, setIssues] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadIssues() {
    try {
      setError('');
      const response = await fetch('/api/issues');
      if (!response.ok) throw new Error('Could not load reports. Is the backend running?');
      const data = await response.json();
      setIssues(data.issues || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadIssues(); }, []);

  const stats = useMemo(() => ({
    total: issues.length,
    pending: issues.filter(i => i.status === 'Pending').length,
    progress: issues.filter(i => i.status === 'In Progress').length,
    resolved: issues.filter(i => i.status === 'Resolved').length
  }), [issues]);

  async function submitIssue(event) {
    event.preventDefault();
    setNotice('');
    try {
      const response = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to submit report.');
      setForm(emptyForm);
      setNotice('Your maintenance issue has been reported.');
      await loadIssues();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateStatus(issue, status) {
    try {
      const response = await fetch(`/api/issues/${issue.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!response.ok) throw new Error('Could not update issue status.');
      await loadIssues();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">C</span> CampusFix</a>
        <span className="top-note">A better campus starts with you</span>
      </header>

      <main className="container">
        <section className="hero">
          <div>
            <p className="eyebrow">CAMPUS CARE PORTAL</p>
            <h1>See a problem?<br /><span>Let's fix it.</span></h1>
            <p className="hero-copy">Report maintenance issues around campus and follow their progress, all in one place.</p>
          </div>
          <div className="hero-art" aria-hidden="true"><div className="art-circle">✓</div><div className="art-card">Your campus,<br /><strong>well cared for.</strong></div></div>
        </section>

        <section className="stats-grid" aria-label="Issue summary">
          <Stat label="Total reports" value={stats.total} />
          <Stat label="Pending" value={stats.pending} />
          <Stat label="In progress" value={stats.progress} />
          <Stat label="Resolved" value={stats.resolved} />
        </section>

        <div className="content-grid">
          <section className="panel form-panel">
            <div className="section-heading"><div><p className="eyebrow">MAKE A DIFFERENCE</p><h2>Report an issue</h2></div><span className="heading-icon">＋</span></div>
            <form onSubmit={submitIssue}>
              <label>Issue title<input required value={form.title} onChange={e => setForm({...form, title:e.target.value})} placeholder="e.g. Broken classroom window" /></label>
              <label>Location<input required value={form.location} onChange={e => setForm({...form, location:e.target.value})} placeholder="e.g. Block A, Room 12" /></label>
              <label>Category<select value={form.category} onChange={e => setForm({...form, category:e.target.value})}><option>Electrical</option><option>Plumbing</option><option>Furniture</option><option>Cleaning</option><option>Internet</option><option>Other</option></select></label>
              <label>Description<textarea required rows="4" value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Describe the problem..." /></label>
              <button className="submit-button" type="submit">Submit report <span>→</span></button>
            </form>
            {notice && <p className="notice">{notice}</p>}
            {error && <p className="error">{error}</p>}
          </section>

          <section className="panel reports-panel">
            <div className="section-heading"><div><p className="eyebrow">CAMPUS UPDATES</p><h2>Recent reports</h2></div><button className="refresh" onClick={loadIssues} title="Refresh reports">↻</button></div>
            {loading ? <p className="muted">Loading reports...</p> : issues.length === 0 ? <p className="muted">No reports yet. Be the first to report an issue.</p> :
              <div className="issue-list">{issues.map(issue => <article className="issue-card" key={issue.id}>
                <div className="issue-top"><span className="category">{issue.category}</span><Status status={issue.status} /></div>
                <h3>{issue.title}</h3><p className="location">⌖ {issue.location}</p><p className="description">{issue.description}</p>
                <div className="issue-footer"><span>Report #{issue.id}</span><select aria-label={`Update status for ${issue.title}`} value={issue.status} onChange={e => updateStatus(issue,e.target.value)}><option>Pending</option><option>In Progress</option><option>Resolved</option></select></div>
              </article>)}</div>
            }
          </section>
        </div>
        <footer>CampusFix <span>·</span> Building a campus we are proud of.</footer>
      </main>
    </div>
  );
}

function Stat({ label, value }) {
  return <div className="stat-card"><span>{label}</span><strong>{value}</strong></div>;
}
function Status({ status }) {
  const cls = status.toLowerCase().replace(' ', '-');
  return <span className={`status ${cls}`}>{status}</span>;
}

export default App;
