import {useEffect,useState} from 'react'
import {api} from '../../api/client'
import {Link} from 'react-router-dom'
export default function MentorPerformance(){
 const [rows,setRows]=useState([]),[err,setErr]=useState('')
 useEffect(()=>{api.get('/mentor/interns').then(d=>setRows(d.interns||[])).catch(e=>setErr(e.message))},[])
 return <><div className="ph"><h2>Intern Performance</h2><p>Monitor task progress and attendance for every intern under your mentorship.</p></div>{err&&<div className="card">{err}</div>}<div className="card" style={{overflowX:'auto'}}><table style={{width:'100%',textAlign:'left'}}><thead><tr><th>Intern</th><th>Task completion</th><th>Pending</th><th>Submitted</th><th>Attendance</th><th>Detailed report</th></tr></thead><tbody>{rows.map(i=>{const st=i.taskStats||{};const p=st.total?Math.round(st.completed/st.total*100):0;return <tr key={i._id}><td>{i.userId?.fullName}</td><td>{p}% ({st.completed||0}/{st.total||0})</td><td>{st.pending||0}</td><td>{st.submitted||0}</td><td>{i.attendancePercent}%</td><td><Link to={`/mentor/interns/${i._id}`}>View report</Link></td></tr>})}</tbody></table>{!rows.length&&<p>No assigned interns found.</p>}</div><div className="card" style={{marginTop:16}}><b>AI score and certificate criteria</b><p>Open an intern's detailed report to view the current AI score, strengths, improvement areas and certificate eligibility.</p><small>AI scoring is currently the project's existing static demo score; it is not a newly trained AI model.</small></div></>
}
