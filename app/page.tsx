import { supabase } from '@/lib/supabase';
import type { Sighting } from '@/lib/types';
import SightingCard from '@/components/SightingCard';

export const revalidate = 60;

export default async function HomePage() {
  const { data: sightings, error } = await supabase
    .from('sightings')
    .select('*')
    .order('reported_at', { ascending: false })
    .limit(50);

  const list: Sighting[] = sightings || [];
  const now = new Date();
  const lastUpdated = `${now.toISOString().slice(0, 10).replace(/-/g, '.')} · ${now
    .toISOString()
    .slice(11, 16)}Z`;

  return (
    <main className="archive">
      <header className="archive-header">
        <div className="stamp stamp-classification">UNCLASSIFIED</div>
        <div className="archive-overline">BUREAU OF ANOMALOUS REPORTS</div>
        <h1 className="archive-title">bluebook</h1>
        <div className="archive-subtitle">
          a working archive of unidentified anomalous phenomena.
        </div>
        <div className="archive-meta">
          <span>FILE COUNT · {String(list.length).padStart(5, '0')}</span>
          <span>LAST INDEXED · {lastUpdated}</span>
          <span>VOL. I</span>
        </div>
      </header>

      <div className="redaction-bar" aria-hidden="true">
        <span className="redaction-text">REDACTED</span>
      </div>

      {error && <div className="error-notice">ERROR RETRIEVING ARCHIVE · {error.message}</div>}

      {!error && list.length === 0 && (
        <div className="empty-notice">
          <div className="empty-stamp">FILES PENDING</div>
          <p>archive empty. trigger first ingest to populate field reports.</p>
        </div>
      )}

      <section className="case-files">
        {list.map((s) => (
          <SightingCard key={s.id} sighting={s} />
        ))}
      </section>

      <footer className="archive-footer">
        <div className="footer-rule" />
        <div className="footer-stamp">END OF FILE</div>
        <div className="footer-meta">
          bluebook · distribution: public · accuracy not warranted
        </div>
      </footer>
    </main>
  );
}
