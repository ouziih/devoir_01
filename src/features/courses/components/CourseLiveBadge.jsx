export default function CourseLiveBadge({ course }) {
  if (!course || course.live_status !== 'live') return null
  const count = Number(course.live_session_count) || 1
  return <span aria-label="Un live est en cours pour ce cours" className="course-live-badge">● EN DIRECT{count > 1 ? ` · ${count} lives` : ''}</span>
}
