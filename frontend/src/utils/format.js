export function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function scoreColor(score) {
  if (score === null || score === undefined) return '#8E8EA6'
  if (score >= 80) return '#16A085'
  if (score >= 60) return '#D97706'
  return '#DC2626'
}

export function scoreLabel(score) {
  if (score === null || score === undefined) return 'Not Scored'
  if (score >= 85) return 'Strong Resume'
  if (score >= 70) return 'Good Foundation'
  if (score >= 50) return 'Needs Refinement'
  return 'Major Gaps Found'
}

export function prettySectionName(key) {
  const map = {
    contact_and_structure: 'Contact & Structure',
    professional_summary: 'Professional Summary',
    technical_skills: 'Technical Skills',
    soft_skills: 'Soft Skills',
    education: 'Education',
    projects: 'Projects',
    experience: 'Experience',
    achievements: 'Achievements',
    clarity_and_impact: 'Clarity & Impact',
    formatting_readability: 'Formatting & Readability',
  }
  return map[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
