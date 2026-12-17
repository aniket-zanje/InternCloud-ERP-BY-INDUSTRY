import {useEffect,useState} from 'react'
import {api} from '../../api/client'
export default function MentorTasks(){
 const [tasks,setTasks]=useState([]),[err,setErr]=useState('')
 const load=()=>api.get('/tasks/mentor').then(d=>setTasks(d.tasks||[])).catch(e=>setErr(e.message))
 useEffect(()=>{load()},[])
 return <><div className="ph"><h2>Manage Tasks</h2><p>Track every task assigned to your interns.</p></div>{err&&<div className="card">{err}</div>}<div className="card" style={{overflowX:'auto'}}><table style={{width:'100%',textAlign:'left'}}><thead><tr><th>Intern</th><th>Task</th><th>Priority</th><th>Due date</th><th>Status</th></tr></thead><tbody>{tasks.map(t=><tr key={t._id}><td>{t.internId?.userId?.fullName||'Intern'}</td><td>{t.title}<br/><small>{t.description}</small></td><td>{t.priority}</td><td>{t.dueDate?new Date(t.dueDate).toLocaleDateString('en-IN'):'—'}</td><td>{t.status}</td></tr>)}</tbody></table>{!tasks.length&&<p>No tasks yet. Use Assign Tasks to create one.</p>}</div></>
}
