import type { Sighting } from '@/lib/types';

export default function SightingCard({ sighting: s }: { sighting: Sighting }) {
  const reportedDate = new Date(s.reported_at);
  const dateStr = reportedDate.toISOString().slice(0, 10).replace(/-/g, '.');
  const timeStr = reportedDate.toISOString().slice(11, 16);

  const sourceLabel = s.source.replace('_', ' / ').toUpperCase();
  const stampLabel = s.is_likely_explained ? 'RESOLVED' : 'OPEN';
  const stampClass = s.is_likely_explained ? 'stamp-resolved' : 'stamp-open';

  const truncated = (s.description || '').length > 800;
  const body = truncated ? (s.description || '').slice(0, 800) + '…' : s.description || '';

  return (
    <article className="case-file">
      <div className="punch-hole punch-hole-1" />
      <div className="punch-hole punch-hole-2" />

      <header className="case-file-header">
        <div className="case-number">{s.case_number}</div>
        <div className={`stamp ${stampClass}`}>{stampLabel}</div>
      </header>

      <dl className="case-meta">
        <div className="meta-row">
          <dt>REPORTED</dt>
          <dd>{dateStr} · {timeStr}Z</dd>
        </div>
        {s.location_text && (
          <div className="meta-row">
            <dt>LOCATION</dt>
            <dd>{s.location_text.toUpperCase()}</dd>
          </div>
        )}
        {!s.location_text && (
          <div className="meta-row">
            <dt>LOCATION</dt>
            <dd>
              <span className="redact-inline" aria-label="redacted">████████████</span>
            </dd>
          </div>
        )}
        {s.shape && (
          <div className="meta-row">
            <dt>OBJECT FORM</dt>
            <dd>{s.shape.toUpperCase()}</dd>
          </div>
        )}
        {s.duration && (
          <div className="meta-row">
            <dt>DURATION</dt>
            <dd>{s.duration}</dd>
          </div>
        )}
        <div className="meta-row">
          <dt>SOURCE</dt>
          <dd>{sourceLabel}</dd>
        </div>
        {s.credibility_score > 0 && (
          <div className="meta-row">
            <dt>CRED. INDEX</dt>
            <dd>
              {String(s.credibility_score).padStart(3, '0')}
              <span className="cred-bar" aria-hidden="true">
                <span className="cred-bar-fill" style={{ width: `${Math.min(100, s.credibility_score)}%` }} />
              </span>
            </dd>
          </div>
        )}
      </dl>

      {body && (
        <div className="case-description">
          <div className="description-label">FIELD STATEMENT</div>
          <p>{body}</p>
        </div>
      )}

      {s.media_urls && s.media_urls.length > 0 && (
        <div className="case-evidence">
          <div className="description-label">EVIDENCE ATTACHED</div>
          <ul>
            {s.media_urls.map((url, i) => (
              <li key={i}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  EXHIBIT {String.fromCharCode(65 + i)} · {new URL(url).hostname}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {s.source_url && (
        <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="source-link">
          → ACCESS ORIGINAL DOCUMENT
        </a>
      )}
    </article>
  );
}
