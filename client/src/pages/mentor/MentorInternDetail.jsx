import {useEffect,useState} from 'react'
import {useParams,Link} from 'react-router-dom'
import {api} from '../../api/client'
export default function MentorInternDetail(){
 const {internId}=useParams(); const [d,setD]=useState(null),[err,setErr]=useState('')
 useEffect(()=>{api.get(`/mentor/interns/${internId}`).then(setD).catch(e=>setErr(e.message))},[internId])
 if(err)return <div className="card">{err}</div>; if(!d)return <p>Loading intern profile…</p>
 const u=d.intern.userId||{}
 return <><div className="ph"><Link to="/mentor/interns">← My Interns</Link><h2>{u.fullName||'Intern'} – Profile & Performance</h2><p>{u.email} · {d.intern.domain||'General'} · {d.intern.internshipStatus}</p></div>
 <div className="grid g4">{[['Task completion',`${d.metrics.taskCompletion}%`],['Attendance',`${d.metrics.attendancePercent}%`],['AI score',d.metrics.aiScore],['Total tasks',d.tasks.length]].map(([k,v])=><div className="card stat" key={k}><div><b>{v}</b><span>{k}</span></div></div>)}</div>
 <div className="grid g2" style={{marginTop:18}}><div className="card"><h3>Internship details</h3><p>Start: {new Date(d.intern.startDate).toLocaleDateString()}</p><p>End: {new Date(d.intern.endDate).toLocaleDateString()}</p><p>Project: {d.intern.projectTitle||'—'}</p><p>Department: {d.intern.department||'—'}</p></div><div className="card"><h3>Certificate eligibility</h3>{d.certificate.criteria.map(c=><p key={c.label}>{c.met?'✓':'○'} {c.label}</p>)}</div></div>
 <div className="card" style={{marginTop:18}}><h3>Task history</h3>{d.tasks.map(t=><p key={t._id}>{t.title} — <b>{t.status}</b> — Due {new Date(t.dueDate).toLocaleDateString()}</p>)}{!d.tasks.length&&<p>No tasks assigned.</p>}</div>
 <div className="card" style={{marginTop:18}}><h3>Attendance records</h3>{d.attendance.map(a=><p key={a._id}>{new Date(a.attendanceDate).toLocaleDateString()} — {a.status} {a.remarks?`— ${a.remarks}`:''}</p>)}{!d.attendance.length&&<p>No attendance marked.</p>}</div>
 <div className="card" style={{marginTop:18}}><h3>AI performance analysis</h3><b>{d.ai.score}/100 · {d.ai.level}</b><p>{d.ai.message}</p><p><b>Strengths:</b> {d.ai.strengths.join(' · ')}</p><p><b>Improvements:</b> {d.ai.improvements.join(' · ')}</p><small>Note: AI score currently uses the project's existing static demo scoring service.</small></div>
 </>}
