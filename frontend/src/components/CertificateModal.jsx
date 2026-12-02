import { useState } from 'react'
import './CertificateModal.css'

function CertificateModal({
  isOpen,
  onClose,
  mode = 'view', // 'view' or 'issue'
  student,
  eventData,
  clubName,
  onConfirmCertify,
  onRevokeCertify
}) {
  const [awardType, setAwardType] = useState(
    student?.role === 'Volunteer'
      ? 'Certificate of Volunteering & Service'
      : student?.role === 'Winner'
      ? 'Certificate of Excellence (1st Place Winner)'
      : student?.role === 'Runner Up'
      ? 'Certificate of Merit (Runner Up)'
      : 'Certificate of Active Participation'
  )

  const [remarks, setRemarks] = useState('')

  if (!isOpen || !student) return null

  const handleIssueSubmit = (e) => {
    e.preventDefault()
    const cleanClub = clubName ? clubName.toUpperCase().replace(/[^A-Z0-9]/g, '') : 'CLUB'
    const generatedId =
      student.certificateId ||
      `FC-HIVEX-${cleanClub}-${Date.now().toString().slice(-6)}`

    onConfirmCertify({
      studentId: student.id,
      awardType,
      remarks,
      certifiedAt: new Date().toISOString(),
      certificateId: generatedId
    })
  }

  const handlePrint = () => {
    window.print()
  }

  const formattedDate = student.certifiedAt
    ? new Date(student.certifiedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })

  return (
    <div className="cert-modal-overlay fade-in" onClick={onClose}>
      <div
        className="cert-modal-container pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="cert-modal-header">
          <h3>
            {mode === 'issue'
              ? '🎖️ Issue Official Fergusson College Certificate'
              : '🏅 Official Fergusson College Verified Certificate'}
          </h3>
          <button className="cert-modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="cert-modal-body">
          {mode === 'issue' ? (
            /* CERTIFY FORM (Issue Mode) */
            <form onSubmit={handleIssueSubmit} className="certify-config-form">
              <div className="certify-student-summary">
                <div className="certify-student-avatar">
                  {student.name?.charAt(0) || 'S'}
                </div>
                <div className="certify-student-meta">
                  <h4>{student.name}</h4>
                  <p>
                    Roll No: <strong>{student.rollNumber || 'N/A'}</strong> •{' '}
                    Email: {student.email}
                  </p>
                  <p style={{ color: '#D97706', fontWeight: '700' }}>
                    Role: {student.role || 'Participant'} • Event: {eventData?.title || 'Campus Activity'}
                  </p>
                </div>
              </div>

              <div className="certify-form-group">
                <label>Select Certificate Recognition Category</label>
                <select
                  value={awardType}
                  onChange={(e) => setAwardType(e.target.value)}
                >
                  <option value="Certificate of Active Participation">
                    🎖️ Certificate of Active Participation
                  </option>
                  <option value="Certificate of Excellence (1st Place Winner)">
                    🏆 Certificate of Excellence (1st Place Winner)
                  </option>
                  <option value="Certificate of Merit (Runner Up)">
                    🥈 Certificate of Merit (2nd / Runner Up)
                  </option>
                  <option value="Certificate of Volunteering & Service">
                    🤝 Certificate of Volunteering & Community Service
                  </option>
                  <option value="Certificate of Outstanding Sportsmanship">
                    ⚽ Certificate of Outstanding Sportsmanship / Game MVP
                  </option>
                </select>
              </div>

              <div className="certify-form-group">
                <label>Special Commendation / Remarks (Optional)</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Exhibited exceptional teamwork, discipline and technical competence throughout the fest."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>

              <button type="submit" className="certify-issue-btn">
                ✅ Verify Attendance & Send Certificate to Student
              </button>
            </form>
          ) : (
            /* OFFICIAL FERGUSSON COLLEGE CERTIFICATE PREVIEW (View Mode) */
            <div className="official-certificate-frame">
              {/* DES & FERGUSSON COLLEGE EMBLEM WATERMARK */}
              <div className="cert-watermark-logo">🏛️</div>

              <div style={{ textTransform: 'uppercase', letterSpacing: '1.5px', fontSize: '11px', fontWeight: '800', color: '#B45309', marginBottom: '2px' }}>
                Deccan Education Society's
              </div>

              <h1 className="cert-org-title">
                Fergusson College (Autonomous), Pune
              </h1>
              
              <p style={{ margin: '3px 0', fontSize: '11.5px', color: '#64748B', fontWeight: '600', letterSpacing: '0.3px' }}>
                Faculty of Arts, Science and Commerce • Affiliated to SPPU • Re-accredited with 'A+' Grade by NAAC
              </p>

              <p className="cert-club-subtitle">
                Department of Student Activities • {clubName || 'Campus Student Club'}
              </p>

              <div className="cert-divider-line"></div>

              <h2 className="cert-award-type">
                {student.certificateTitle || awardType}
              </h2>

              <p className="cert-presented-text">
                This prestigious credential is proudly presented to
              </p>

              <h3 className="cert-recipient-name">{student.name}</h3>

              {student.rollNumber && (
                <div className="cert-recipient-roll">
                  Roll / USN No: {student.rollNumber} {student.year ? `• Year: ${student.year}` : ''}
                </div>
              )}

              <p className="cert-statement">
                in recognition of their meritorious contribution and dedicated participation as an active{' '}
                <strong>{student.role || 'Participant'}</strong> in the{' '}
                <strong>"{eventData?.title || 'Campus Event'}"</strong> organized by{' '}
                <strong>{clubName || 'the Club'}</strong>, Fergusson College of Arts, Science and Commerce on {eventData?.date || formattedDate}.
                {student.remarks && (
                  <span style={{ display: 'block', marginTop: '8px', fontStyle: 'italic', color: '#475569' }}>
                    "{student.remarks}"
                  </span>
                )}
              </p>

              {/* FOOTER SIGNATURES & OFFICIAL SEAL */}
              <div className="cert-footer-row">
                <div className="cert-sign-col">
                  <span className="cert-signature-art">Dr. R. K. Sharma</span>
                  <div className="cert-sign-line"></div>
                  <span className="cert-sign-label">Faculty Coordinator / Club Incharge</span>
                </div>

                <div className="cert-seal-badge">
                  <span className="cert-seal-icon">🏛️</span>
                  <span>FERGUSSON</span>
                  <span>COLLEGE</span>
                  <span style={{ fontSize: '7px' }}>PUNE • ESTD 1885</span>
                </div>

                <div className="cert-sign-col">
                  <span className="cert-signature-art">Dr. N. M. Kulkarni</span>
                  <div className="cert-sign-line"></div>
                  <span className="cert-sign-label">Principal, Fergusson College</span>
                </div>
              </div>

              <div className="cert-id-tag">
                Certificate Verification ID:{' '}
                {student.certificateId ||
                  `FC-HIVEX-${clubName?.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${student.id}`}
                {' • '}Digitally Issued & Verified: {formattedDate}
              </div>
            </div>
          )}
        </div>

        {/* MODAL FOOTER ACTIONS */}
        {mode === 'view' && (
          <div className="cert-modal-actions">
            <button
              className="cert-revoke-btn"
              onClick={() => {
                if (window.confirm(`Revoke certificate for ${student.name}?`)) {
                  onRevokeCertify(student.id)
                  onClose()
                }
              }}
            >
              ⚠️ Revoke Certificate
            </button>

            <button className="cert-print-btn" onClick={handlePrint}>
              🖨️ Print / Download PDF
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default CertificateModal
