import "server-only";
import { requireTeam } from "@/features/zrm/access";
import { homeDb } from "@/lib/db";

export const DECK_REPORT_PATH = "/portal/analytics/deck";

interface DeckReportRow {
  email: string;
  visits: number;
  last_seen: Date;
  active_ms: number;
  slides: { slide: string; ms: number }[];
}

export async function loadDeckReport(): Promise<DeckReportRow[]> {
  await requireTeam(DECK_REPORT_PATH);
  return await homeDb().query(`
    with sessions as (
      select id, lower(btrim(email)) as email, created_at from deck_sessions
    ), activity as (
      select s.email, i.*, max(i.ended_ms) over (
        partition by s.email order by i.started_ms, i.ended_ms desc, i.session_id, i.event_id
        rows between unbounded preceding and 1 preceding
      ) as prior_end
      from sessions s join deck_intervals i on i.session_id = s.id
    ), slide_time as (
      -- Even across tabs/slides, credit only the tail not covered by any earlier interval.
      select email, slide_id, sum(greatest(0, ended_ms - greatest(started_ms, prior_end))) as ms
      from activity group by email, slide_id
    ), totals as (
      select email, sum(ms)::float8 as active_ms,
        jsonb_agg(jsonb_build_object('slide', slide_id, 'ms', ms) order by ms desc, slide_id) as slides
      from slide_time group by email
    ), visits as (
      select email, count(distinct (session_id, visit_id))::int as visits, max(received_at) as last_event
      from activity group by email
    )
    select s.email, coalesce(v.visits, 0) as visits, greatest(s.submitted, v.last_event) as last_seen,
      coalesce(t.active_ms, 0) as active_ms, coalesce(t.slides, '[]'::jsonb) as slides
    from (select email, max(created_at) as submitted from sessions group by email) s
    left join visits v using (email) left join totals t using (email)
    order by last_seen desc, s.email
  `, [], { fetchOptions: { cache: "no-store" } }) as DeckReportRow[];
}
