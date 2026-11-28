import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, Check,
  ChevronDown, Clock3, Code2, ExternalLink, GraduationCap, Menu,
  Search, ShieldCheck, Sparkles, X
} from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const slugify = (value = '') => value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const CURRENT_YEAR = new Date().getFullYear()
const stipendLabel = (opening) => opening.stipendType === 'PAID'
  ? `${opening.stipendAmount ? `₹${opening.stipendAmount.toLocaleString('en-IN')}` : 'Paid'} / month`
  : opening.stipendType === 'PERFORMANCE_BASED' ? 'Performance based' : 'Unpaid'
const dateLabel = (value) => value ? new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(value)) : 'Flexible start'

export function PublicHeader() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const { user } = useAuth()
  const dashboardPath = user?.role === 'SUPER_ADMIN' ? '/admin' : user?.role === 'ORG_ADMIN' ? '/admin/organization' : '/intern'
  const nav = [
    ['/internships', 'Internships'],
    ['/internships/trending', 'Trending'],
    ['/companies', 'Companies'],
    ['/domains', 'Domains'],
    ['/about', 'About']
  ]
  return (
    <header className="public-header">
      <Link to="/" className="public-brand"><span><Building2 size={21} /></span><strong>InternCloud</strong><small>CAREER NETWORK</small></Link>
      <nav className={`public-nav ${menuOpen ? 'open' : ''}`}>
        {nav.map(([to, label]) => <Link key={to} to={to} className={pathname === to ? 'active' : ''} onClick={() => setMenuOpen(false)}>{label}</Link>)}
      </nav>
      <div className="public-header-actions">
        <Link className="public-signin" to={user ? dashboardPath : '/login'}>{user ? 'My workspace' : 'Sign in'} <ArrowUpRight size={15} /></Link>
        <button className="public-mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </header>
  )
}

function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="public-footer-main">
        <div><Link to="/" className="public-brand footer-brand"><span><Building2 size={20} /></span><strong>InternCloud</strong></Link><p>Internship discovery and management, built for practical career growth.</p></div>
        <div><h3>Explore</h3><Link to="/internships">All internships</Link><Link to="/internships/trending">Trending roles</Link><a href="/#companies">Companies</a><a href="/#domains">Domains</a><Link to="/about">About InternCloud</Link></div>
        <div><h3>For candidates</h3><Link to="/login">Sign in</Link><Link to="/login">Candidate workspace</Link><a href="/#faq">FAQs</a></div>
        <div><h3>Support</h3><Link to="/#contact">Contact us</Link><p className="footer-note">For account and application questions, include your registered email and organization.</p></div>
      </div>
      <div className="public-footer-bottom"><span>© {CURRENT_YEAR} InternCloud</span><span>Professional opportunities. Clear next steps.</span></div>
    </footer>
  )
}

function CompanyMark({ name, logo, className = '' }) {
  const initials = (name || 'C').trim().split(/\s+/).filter((part) => /^[a-z0-9]/i.test(part)).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <span className={`company-mark ${className}`}>{logo ? <img src={logo} alt="" /> : initials}</span>
}

function InternshipCard({ internship, onDetails, onApply, compact = false }) {
  return (
    <article className={`internship-card ${compact ? 'compact' : ''} ${internship.premium ? 'premium' : ''}`}>
      {internship.premium && <div className="premium-ribbon"><Check size={12} /> Premium internship</div>}
      <div className="internship-card-top"><CompanyMark name={internship.organization?.name} logo={internship.organization?.logo} /><div className="internship-card-tags">{(internship.badges || []).slice(0, 2).map((badge) => <span className={`opportunity-badge ${badge.tone}`} key={badge.label}>{badge.label}</span>)}<span className="internship-domain">{internship.domain}</span></div></div>
      <h3>{internship.title}</h3>
      <p className="internship-company">{internship.organization?.name || 'Organization'} <span>·</span> {internship.organization?.industry || 'Internship'}</p>
      <div className="internship-meta"><span><Clock3 size={14} /> {internship.durationWeeks ? `${internship.durationWeeks} weeks` : 'Flexible duration'}</span><span><GraduationCap size={14} /> {stipendLabel(internship)}</span></div>
      <div className="internship-skills">{(internship.requiredSkills || []).slice(0, 3).map((skill) => <span key={skill}>{skill}</span>)}{internship.requiredSkills?.length > 3 && <span>+{internship.requiredSkills.length - 3}</span>}</div>
      <div className="internship-card-bottom"><small>{internship.availableSeats} {internship.availableSeats === 1 ? 'seat' : 'seats'} · Starts {dateLabel(internship.startDate)}</small><div><button className="text-action" onClick={() => onDetails(internship)}>View details</button><button className="apply-action" onClick={() => onApply(internship.id)}>Apply <ArrowRight size={14} /></button></div></div>
    </article>
  )
}

function InternshipDetails({ internship, onClose, onApply }) {
  if (!internship) return null
  return (
    <div className="public-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="internship-detail-modal" role="dialog" aria-modal="true" aria-labelledby="internship-detail-title">
        <button className="public-modal-close" aria-label="Close details" onClick={onClose}><X size={19} /></button>
        <div className="detail-company"><CompanyMark name={internship.organization?.name} logo={internship.organization?.logo} /><div><strong>{internship.organization?.name}</strong><small>{internship.organization?.industry || 'Organization'}{internship.organization?.address ? ` · ${internship.organization.address}` : ''}</small></div></div>
        <span className="internship-domain">{internship.domain}</span>
        <h2 id="internship-detail-title">{internship.title}</h2>
        <div className="detail-facts"><span><Clock3 size={15} /> {internship.durationWeeks ? `${internship.durationWeeks} weeks` : 'Flexible duration'}</span><span><GraduationCap size={15} /> {stipendLabel(internship)}</span><span><BriefcaseBusiness size={15} /> {internship.availableSeats} openings</span></div>
        <div className="detail-section"><h3>About this internship</h3><p>{internship.description || 'The organization has not provided a detailed description yet.'}</p></div>
        <div className="detail-section"><h3>Skills and focus areas</h3><div className="internship-skills detail-skills">{(internship.requiredSkills || []).length ? internship.requiredSkills.map((skill) => <span key={skill}>{skill}</span>) : <span>Skills not specified</span>}</div></div>
        <div className="detail-footer"><small>Starts {dateLabel(internship.startDate)}{internship.endDate ? ` · Ends ${dateLabel(internship.endDate)}` : ''}</small><button className="apply-action" onClick={() => onApply(internship.id)}>Apply to this internship <ArrowRight size={15} /></button></div>
      </section>
    </div>
  )
}

function useInternshipActions() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [selected, setSelected] = useState(null)
  const onApply = (id) => navigate(`/apply/${id}`)
  return { selected, setSelected, onApply, user }
}

export default function PublicHome() {
  const navigate = useNavigate()
  const { selected, setSelected, onApply } = useInternshipActions()
  const [companies, setCompanies] = useState([])
  const [domains, setDomains] = useState([])
  const [trending, setTrending] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [searchDomain, setSearchDomain] = useState('')
  const [error, setError] = useState('')
  const [expandedDomain, setExpandedDomain] = useState(null)
  const [domainOpenings, setDomainOpenings] = useState({})
  const [domainLoading, setDomainLoading] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/public/companies'),
      api.get('/public/domains'),
      api.get('/public/internships?sort=trending&limit=6')
    ]).then(([companyData, domainData, trendingData]) => {
      setCompanies(companyData.companies)
      setDomains(domainData.domains)
      setTrending(trendingData.internships)
    }).catch((err) => setError(err.message)).finally(() => setLoading(false))
  }, [])

  const searchSubmit = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()
    if (search.trim()) params.set('search', search.trim())
    if (searchDomain) params.set('domain', searchDomain)
    navigate(`/internships${params.size ? `?${params}` : ''}`)
  }

  const toggleDomain = async (name) => {
    if (expandedDomain === name) {
      setExpandedDomain(null)
      return
    }
    setExpandedDomain(name)
    if (domainOpenings[name]) return
    setDomainLoading(name)
    try {
      const data = await api.get(`/public/internships?domain=${encodeURIComponent(name)}&sort=trending&limit=3`)
      setDomainOpenings((current) => ({ ...current, [name]: data.internships }))
    } catch (err) {
      setError(err.message)
    } finally {
      setDomainLoading('')
    }
  }

  return <div className="public-site">
    <PublicHeader />
    <main>
      <section className="public-hero">
        <div className="hero-content">
          <span className="public-eyebrow"><Sparkles size={14} /> Career opportunities, thoughtfully curated</span>
          <h1>Find an internship<br /><em>that moves you forward.</em></h1>
          <p>Explore open roles from organizations building real-world experience across technology, design, business, and more.</p>
          <form className="internship-search" onSubmit={searchSubmit}>
            <label><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Role, skill, or company" aria-label="Search internships" /></label>
            <label className="search-domain"><Code2 size={17} /><select value={searchDomain} onChange={(event) => setSearchDomain(event.target.value)} aria-label="Filter by domain"><option value="">All domains</option>{domains.map((domain) => <option key={domain.name}>{domain.name}</option>)}</select><ChevronDown size={15} /></label>
            <button type="submit">Search roles <ArrowRight size={16} /></button>
          </form>
          <div className="hero-proof"><span><Check size={14} /></span> Verified organizations <i /> Real open positions <i /> Direct application tracking</div>
        </div>
        <div className="hero-side" aria-hidden="true"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-symbol"><GraduationCap size={62} strokeWidth={1.3} /></div><div className="hero-float float-one"><Building2 size={17} /><span>Company opportunities</span></div><div className="hero-float float-two"><BriefcaseBusiness size={17} /><span>Practical experience</span></div></div>
      </section>

      <section className="public-section trending-section" id="trending">
        <div className="section-heading"><div><span className="public-eyebrow">IN DEMAND</span><h2>Trending internships</h2><p>Popular open roles based on candidate applications.</p></div><Link to="/internships/trending" className="section-link">View all trending <ArrowRight size={15} /></Link></div>
        {loading ? <div className="internship-grid">{Array.from({ length: 3 }, (_, i) => <div className="internship-skeleton" key={i} />)}</div> : <div className="internship-grid">{trending.slice(0, 6).map((internship) => <InternshipCard key={internship.id} internship={internship} onDetails={setSelected} onApply={onApply} />)}</div>}
        {!loading && !trending.length && <div className="public-empty">New internships will appear here as organizations publish them.</div>}
      </section>

      <section className="public-section company-section" id="companies">
        <div className="section-heading"><div><span className="public-eyebrow">EMPLOYER NETWORK</span><h2>Explore by company</h2><p>Browse open internships from active organizations.</p></div><Link to="/companies" className="section-link">View all companies <ArrowRight size={15} /></Link></div>
        {error && <div className="public-error">{error}</div>}
        <div className="company-grid">{loading ? Array.from({ length: 5 }, (_, i) => <div className="company-skeleton" key={i} />) : companies.slice(0, 8).map((company, index) => {
          const largestOpenings = Math.max(...companies.map((item) => item.internshipCount), 0)
          const hasUniqueLead = companies.some((item) => item.internshipCount < largestOpenings)
          return <Link className="company-tile" to={`/companies/${encodeURIComponent(company.code)}`} key={company.id}><CompanyMark name={company.name} logo={company.logo} className={`mark-${index % 5}`} /><span><strong>{company.name}</strong><small>{company.internshipCount} open {company.internshipCount === 1 ? 'role' : 'roles'}</small></span><span className="company-badges">{company.internshipCount > 0 && <i>Hiring</i>}{hasUniqueLead && company.internshipCount === largestOpenings && <i className="best-company">Most roles</i>}</span><ArrowUpRight size={16} /></Link>
        })}</div>
        {!loading && !companies.length && <div className="public-empty">No organizations currently have open internships.</div>}
      </section>

      <section className="domain-band" id="domains"><div className="public-section domain-section"><div className="section-heading"><div><span className="public-eyebrow">FIND YOUR DIRECTION</span><h2>Browse by domain</h2><p>Expand a field to preview current openings.</p></div><Link to="/domains" className="section-link">View all domains <ArrowRight size={15} /></Link></div><div className="domain-grid">{domains.slice(0, 8).map((domain, index) => <button type="button" aria-expanded={expandedDomain === domain.name} onClick={() => toggleDomain(domain.name)} className={`domain-tile ${expandedDomain === domain.name ? 'expanded' : ''}`} key={domain.name}><span className={`domain-icon domain-${index % 5}`}><Code2 size={19} /></span><span><strong>{domain.name}</strong><small>{domain.count} open {domain.count === 1 ? 'role' : 'roles'}</small></span><ChevronDown size={16} /></button>)}</div>{expandedDomain && <div className="domain-expanded"><div className="domain-expanded-head"><div><span className="public-eyebrow">CURRENT OPENINGS</span><h3>{expandedDomain}</h3></div><Link to={`/internships/domain/${encodeURIComponent(slugify(expandedDomain))}`} className="section-link">View all in this domain <ArrowRight size={14} /></Link></div>{domainLoading === expandedDomain ? <div className="domain-loading">Loading current roles…</div> : domainOpenings[expandedDomain]?.length ? <div className="internship-grid domain-opening-grid">{domainOpenings[expandedDomain].map((internship) => <InternshipCard key={internship.id} compact internship={internship} onDetails={setSelected} onApply={onApply} />)}</div> : <div className="domain-loading">No currently open internships in this domain.</div>}</div>}{!domains.length && !loading && <div className="public-empty">Domains will appear when internships are published.</div>}</div></section>

      <section className="public-section about-section" id="about"><div className="about-mark"><ShieldCheck size={25} /></div><div><span className="public-eyebrow">ABOUT INTERN CLOUD</span><h2>Better internship experiences start with clarity.</h2><p>InternCloud connects candidates with organizations and supports the full internship journey: discovery, applications, assignments, attendance, mentorship, and progress tracking.</p></div><Link to="/about" className="about-cta">How it works <ArrowUpRight size={16} /></Link></section>

      <section className="public-section faq-section" id="faq"><div className="section-heading"><div><span className="public-eyebrow">HELP CENTER</span><h2>Frequently asked questions</h2></div></div><div className="faq-grid"><details><summary>How do I apply for an internship?<ChevronDown size={16} /></summary><p>Open a role, review its requirements, then sign in with your candidate account to submit an application.</p></details><details><summary>Can I apply to more than one role?<ChevronDown size={16} /></summary><p>Yes. You can apply to multiple open internships, but only once to each individual role.</p></details><details><summary>How can I track my application?<ChevronDown size={16} /></summary><p>After signing in, use your candidate workspace to review your application and internship activity.</p></details><details><summary>Who can help with account access?<ChevronDown size={16} /></summary><p>Contact the administrator of the organization associated with your candidate account.</p></details></div></section>

      <section className="contact-strip" id="contact"><div><span className="public-eyebrow">NEED ASSISTANCE?</span><h2>We’re here to help you take the next step.</h2><p>For sign-in and application support, contact your organization administrator.</p></div><Link to="/login" className="contact-button">Go to sign in <ArrowRight size={16} /></Link></section>
    </main>
    <PublicFooter />
    <InternshipDetails internship={selected} onClose={() => setSelected(null)} onApply={onApply} />
  </div>
}

export function AboutPage() {
  return <div className="public-site"><PublicHeader /><main className="about-page">
    <div className="directory-crumb"><Link to="/">Home</Link><span>/</span><span>About InternCloud</span></div>
    <section className="about-hero"><span className="public-eyebrow">ABOUT INTERN CLOUD</span><h1>A more structured<br /><em>internship experience.</em></h1><p>InternCloud brings opportunity discovery, people, and internship operations into one clear workflow, helping candidates and organizations work from the same source of information.</p><Link className="apply-action" to="/internships">Explore open internships <ArrowRight size={15} /></Link></section>
    <section className="about-purpose"><div><span className="public-eyebrow">OUR APPROACH</span><h2>Real work. Clear expectations. Useful feedback.</h2></div><p>Good internships connect learning to meaningful work. The platform is designed to make expectations visible, keep communication organized, and give every participant a reliable view of progress.</p></section>
    <section className="about-roles"><div className="section-heading"><div><span className="public-eyebrow">ONE WORKSPACE, CLEAR RESPONSIBILITIES</span><h2>Built around the people doing the work</h2></div></div><div className="about-role-grid">
      <article><span><Building2 size={20} /></span><small>ORGANIZATION ADMINISTRATORS</small><h3>Set the program up well</h3><p>Publish opportunities, manage access, assign mentors, and keep organization activity visible.</p><ul><li>Role and candidate management</li><li>Opening and application oversight</li><li>Organization-level reporting</li></ul></article>
      <article><span><BriefcaseBusiness size={20} /></span><small>MENTORS</small><h3>Guide practical progress</h3><p>Keep weekly work clear and help interns understand what to improve and what comes next.</p><ul><li>Tasks and submission reviews</li><li>Attendance and feedback</li><li>Progress and evaluation records</li></ul></article>
      <article><span><GraduationCap size={20} /></span><small>CANDIDATES &amp; INTERNS</small><h3>Know your next step</h3><p>Discover opportunities, submit applications, and follow your internship activity in one workspace.</p><ul><li>Search by company, skill, and domain</li><li>Track applications and assigned work</li><li>Review attendance and outcomes</li></ul></article>
    </div></section>
    <section className="about-workflow"><div className="section-heading"><div><span className="public-eyebrow">THE WORKFLOW</span><h2>From discovery to completion</h2></div></div><div className="workflow-steps"><article><span>01</span><h3>Discover</h3><p>Review open roles, requirements, duration, and stipend information.</p></article><i><ArrowRight size={17} /></i><article><span>02</span><h3>Apply</h3><p>Submit an application through your candidate account.</p></article><i><ArrowRight size={17} /></i><article><span>03</span><h3>Work together</h3><p>Coordinate tasks, mentoring, attendance, and review cycles.</p></article><i><ArrowRight size={17} /></i><article><span>04</span><h3>Show progress</h3><p>Keep evaluations and internship outcomes organized and visible.</p></article></div></section>
    <section className="about-principles"><div><span className="public-eyebrow">WORK CULTURE</span><h2>Professional habits, built into the process</h2><p>Clear ownership, respectful communication, timely feedback, and documented progress help teams create a better experience for everyone.</p></div><div className="principle-list"><div><Check size={16} /><span><strong>Clarity</strong><small>Expectations and responsibilities are visible.</small></span></div><div><Check size={16} /><span><strong>Consistency</strong><small>Work and feedback stay connected over time.</small></span></div><div><Check size={16} /><span><strong>Accountability</strong><small>Applications and operational updates are recorded.</small></span></div></div></section>
    <section className="contact-strip"><div><span className="public-eyebrow">READY TO EXPLORE?</span><h2>Find an opportunity that fits your next step.</h2><p>Browse current openings from organizations in the InternCloud network.</p></div><Link to="/internships" className="contact-button">Browse internships <ArrowRight size={16} /></Link></section>
  </main><PublicFooter /></div>
}

export function CompaniesPage() {
  const [companies, setCompanies] = useState([])
  const [search, setSearch] = useState('')
  const [industry, setIndustry] = useState('')
  const [sort, setSort] = useState('roles')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/public/companies').then((data) => setCompanies(data.companies)).finally(() => setLoading(false))
  }, [])

  const industries = [...new Set(companies.map((company) => company.industry).filter(Boolean))].sort()
  const visible = companies
    .filter((company) => (!industry || company.industry === industry) && `${company.name} ${company.code} ${company.industry}`.toLowerCase().includes(search.toLowerCase()))
    .sort((left, right) => sort === 'name' ? left.name.localeCompare(right.name) : right.internshipCount - left.internshipCount)

  return <div className="public-site"><PublicHeader /><main className="catalog-page">
    <div className="directory-crumb"><Link to="/">Home</Link><span>/</span><span>Companies</span></div>
    <section className="catalog-hero"><div><span className="public-eyebrow">EMPLOYER NETWORK</span><h1>Discover organizations<br />building practical experience.</h1><p>Explore companies publishing open internships across technology, design, business, and specialist domains.</p></div><div className="catalog-hero-stat"><strong>{companies.length}</strong><span>active companies</span><small>{companies.reduce((total, company) => total + company.internshipCount, 0)} open internships</small></div></section>
    <section className="catalog-toolbar"><label><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search companies or industries" /></label><label><select value={industry} onChange={(event) => setIndustry(event.target.value)}><option value="">All industries</option>{industries.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={15} /></label><label><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="roles">Most open roles</option><option value="name">Company name</option></select><ChevronDown size={15} /></label></section>
    {loading ? <div className="company-catalog-grid">{Array.from({ length: 6 }, (_, index) => <div className="company-skeleton" key={index} />)}</div> : visible.length ? <div className="company-catalog-grid">{visible.map((company, index) => <Link className="company-catalog-card" to={`/companies/${encodeURIComponent(company.code)}`} key={company.id}><div className="catalog-card-head"><CompanyMark name={company.name} logo={company.logo} className={`mark-${index % 5}`} /><span className="hiring-badge">{company.internshipCount} open</span></div><h2>{company.name}</h2><p>{company.industry || 'Organization'}</p><div className="catalog-card-footer"><span><BriefcaseBusiness size={14} /> {company.internshipCount} {company.internshipCount === 1 ? 'internship' : 'internships'}</span><strong>View company <ArrowRight size={14} /></strong></div></Link>)}</div> : <div className="directory-empty"><Building2 size={28} /><h2>No companies found</h2><p>Try a different company or industry filter.</p></div>}
  </main><PublicFooter /></div>
}

export function DomainsPage() {
  const navigate = useNavigate()
  const [domains, setDomains] = useState([])
  const [selected, setSelected] = useState('')
  const [internships, setInternships] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    api.get('/public/domains').then((data) => {
      setDomains(data.domains)
      if (data.domains.length) setSelected(data.domains[0].name)
    }).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selected) return
    api.get(`/public/internships?domain=${encodeURIComponent(selected)}&sort=trending&limit=30`).then((data) => setInternships(data.internships))
  }, [selected])

  const filtered = internships.filter((internship) => `${internship.title} ${internship.organization?.name} ${internship.requiredSkills?.join(' ')}`.toLowerCase().includes(search.toLowerCase()))
  const activeDomain = domains.find((domain) => domain.name === selected)

  return <div className="public-site"><PublicHeader /><main className="catalog-page">
    <div className="directory-crumb"><Link to="/">Home</Link><span>/</span><span>Domains</span></div>
    <section className="catalog-hero domains-hero"><div><span className="public-eyebrow">EXPLORE YOUR DIRECTION</span><h1>Find the right field<br />for your next experience.</h1><p>Choose a domain to view the skills, companies, and open internship roles associated with it.</p></div><div className="catalog-hero-stat"><strong>{domains.length}</strong><span>career domains</span><small>{domains.reduce((total, domain) => total + domain.count, 0)} open roles</small></div></section>
    {loading ? <div className="domain-catalog-grid">{Array.from({ length: 6 }, (_, index) => <div className="company-skeleton" key={index} />)}</div> : <>
      <div className="domain-catalog-grid">{domains.map((domain, index) => <button type="button" className={`domain-catalog-card ${selected === domain.name ? 'active' : ''}`} onClick={() => setSelected(domain.name)} key={domain.name}><span className={`domain-icon domain-${index % 5}`}><Code2 size={20} /></span><div><strong>{domain.name}</strong><small>{domain.count} open {domain.count === 1 ? 'role' : 'roles'}</small></div><ChevronDown size={16} /></button>)}</div>
      {selected && <section className="domain-results"><div className="domain-results-head"><div><span className="public-eyebrow">SELECTED DOMAIN</span><h2>{selected}</h2><p>{activeDomain?.count || 0} open {activeDomain?.count === 1 ? 'internship' : 'internships'} available</p></div><Link to={`/internships/domain/${encodeURIComponent(slugify(selected))}`} className="section-link">Open full domain page <ArrowRight size={14} /></Link></div><label className="domain-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search roles or companies in this domain" /></label>{filtered.length ? <div className="internship-grid">{filtered.map((internship) => <InternshipCard key={internship.id} internship={internship} onDetails={setDetail} onApply={(id) => navigate(`/apply/${id}`)} />)}</div> : <div className="directory-empty"><BriefcaseBusiness size={26} /><h2>No matching roles</h2><p>Try another search within this domain.</p></div>}</section>}
    </>}
  </main><PublicFooter /><InternshipDetails internship={detail} onClose={() => setDetail(null)} onApply={(id) => navigate(`/apply/${id}`)} /></div>
}

export function PublicListings() {
  const { companyCode, domainSlug } = useParams()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const [companies, setCompanies] = useState([])
  const [internships, setInternships] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [domainOverride, setDomainOverride] = useState(() => searchParams.get('domain'))
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [sort, setSort] = useState(companyCode || domainSlug ? 'newest' : 'trending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [domains, setDomains] = useState([])
  const { onApply } = useInternshipActions()
  const viewType = companyCode ? 'company' : domainSlug ? 'domain' : pathname.endsWith('/trending') ? 'trending' : 'all'
  const company = companyCode ? companies.find((item) => item.code.toLowerCase() === decodeURIComponent(companyCode).toLowerCase()) || null : null
  const routeDomain = domainSlug ? domains.find((item) => slugify(item.name) === decodeURIComponent(domainSlug).toLowerCase())?.name || decodeURIComponent(domainSlug).replace(/-/g, ' ') : ''
  const selectedDomain = domainOverride === null ? routeDomain : domainOverride

  useEffect(() => {
    Promise.all([api.get('/public/companies'), api.get('/public/domains')]).then(([companyData, domainData]) => {
      setCompanies(companyData.companies)
      setDomains(domainData.domains)
    }).catch((err) => setError(err.message))
  }, [])

  useEffect(() => { setSearch(searchParams.get('search') || '') }, [searchParams])
  useEffect(() => {
    if (companyCode && !companies.length) return
    if (companyCode && !company) {
      setInternships([])
      setTotal(0)
      setLoading(false)
      return
    }
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '9', sort, search })
    if (selectedDomain) params.set('domain', selectedDomain)
    if (company) params.set('company', company.id)
    api.get(`/public/internships?${params}`).then((data) => {
      setInternships(data.internships)
      setTotal(data.total)
    }).catch((err) => setError(err.message)).finally(() => setLoading(false))
  }, [companyCode, companies.length, company, selectedDomain, page, sort, search])

  const title = companyCode ? company?.name || 'Company internships' : domainSlug ? selectedDomain || 'Domain internships' : viewType === 'trending' ? 'Trending internships' : 'All internships'
  const pages = Math.ceil(total / 9)
  return <div className="public-site"><PublicHeader /><main className="directory-main">
    <div className="directory-crumb"><Link to="/">Home</Link><span>/</span><span>{title}</span></div>
    {companyCode && company && <section className="directory-company"><CompanyMark name={company.name} logo={company.logo} /><div><span className="public-eyebrow">COMPANY OPPORTUNITIES</span><h1>{company.name}</h1><p>{company.industry || 'Organization'} · {company.internshipCount} open internships</p></div>{company.website && <a href={company.website} target="_blank" rel="noreferrer" className="company-website">Company site <ExternalLink size={14} /></a>}</section>}
    <div className="directory-heading"><div><span className="public-eyebrow">{viewType === 'trending' ? 'POPULAR WITH CANDIDATES' : domainSlug ? 'EXPLORE A SPECIALTY' : 'OPEN OPPORTUNITIES'}</span><h1>{title}</h1><p>{total} available {total === 1 ? 'internship' : 'internships'} matched</p></div></div>
    <section className="directory-filters"><label><Search size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search roles, skills, or companies" /></label><label className="directory-select"><select value={selectedDomain} onChange={(event) => { setDomainOverride(event.target.value); setPage(1) }}><option value="">All domains</option>{domains.map((item) => <option value={item.name} key={item.name}>{item.name}</option>)}</select><ChevronDown size={15} /></label><label className="directory-select"><select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}><option value="trending">Trending</option><option value="newest">Newest</option><option value="stipend">Highest stipend</option></select><ChevronDown size={15} /></label></section>
    {error && <div className="public-error">{error}</div>}
    {loading ? <div className="internship-grid">{Array.from({ length: 6 }, (_, index) => <div className="internship-skeleton" key={index} />)}</div> : internships.length ? <div className="internship-grid">{internships.map((internship) => <InternshipCard key={internship.id} internship={internship} onDetails={setSelected} onApply={onApply} />)}</div> : <div className="directory-empty"><BriefcaseBusiness size={28} /><h2>No internships found</h2><p>Try a different search or clear one of the filters.</p><button className="public-outline-button" onClick={() => { setSearch(''); setDomainOverride(''); setSort('trending') }}>Clear filters</button></div>}
    {pages > 1 && <div className="directory-pagination"><button disabled={page <= 1} onClick={() => { setPage((value) => value - 1); window.scrollTo(0, 0) }}>Previous</button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => { setPage((value) => value + 1); window.scrollTo(0, 0) }}>Next</button></div>}
  </main><PublicFooter /><InternshipDetails internship={selected} onClose={() => setSelected(null)} onApply={onApply} /></div>
}

export function ApplyPage() {
  const { openingId } = useParams()
  const { user } = useAuth()
  const [internship, setInternship] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  useEffect(() => { api.get(`/public/internships/${openingId}`).then((data) => setInternship(data.internship)).catch((err) => setError(err.message)).finally(() => setLoading(false)) }, [openingId])
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post(`/public/internships/${openingId}/apply`, { body: { coverLetter: event.currentTarget.coverLetter.value, resumeUrl: event.currentTarget.resumeUrl.value } })
      setSubmitted(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  if (loading) return <div className="public-site"><PublicHeader /><main className="apply-main"><div className="internship-skeleton" /></main><PublicFooter /></div>
  return <div className="public-site"><PublicHeader /><main className="apply-main">
    <div className="directory-crumb"><Link to="/">Home</Link><span>/</span><Link to="/internships">Internships</Link><span>/</span><span>Apply</span></div>
    {error && !internship ? <div className="directory-empty"><h2>Internship unavailable</h2><p>{error}</p><Link className="public-outline-button" to="/internships">Browse internships</Link></div> : submitted ? <section className="application-success"><span><Check size={26} /></span><span className="public-eyebrow">APPLICATION RECEIVED</span><h1>You’re on your way.</h1><p>Your application for <strong>{internship.title}</strong> at {internship.organization?.name} has been submitted. Track updates in your candidate workspace.</p><div><Link className="apply-action" to="/intern">Go to my workspace <ArrowRight size={15} /></Link><Link className="text-action" to="/internships">Browse more roles</Link></div></section> : <section className="apply-layout">
      <div className="apply-intro"><span className="public-eyebrow">CANDIDATE APPLICATION</span><h1>Apply for this internship</h1><p>Submit your interest directly to the organization. Your details are recorded in your candidate account.</p><article className="apply-role-card"><div className="detail-company"><CompanyMark name={internship.organization?.name} logo={internship.organization?.logo} /><div><strong>{internship.organization?.name}</strong><small>{internship.organization?.industry}</small></div></div><h2>{internship.title}</h2><span className="internship-domain">{internship.domain}</span><div className="detail-facts"><span><Clock3 size={14} /> {internship.durationWeeks || 'Flexible'} weeks</span><span><GraduationCap size={14} /> {stipendLabel(internship)}</span></div></article></div>
      <form className="apply-form" onSubmit={submit}><h2>Application details</h2><div className="apply-identity"><span>{(user?.fullName || 'Candidate').split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div><strong>{user?.fullName}</strong><small>{user?.email}</small></div><ShieldCheck size={17} /></div>{error && <div className="public-error">{error}</div>}<label>Short introduction<textarea name="coverLetter" rows="6" maxLength="2000" placeholder="Tell the organization what interests you about this role and what you hope to contribute." /></label><label>Resume link <small>Optional</small><input type="url" name="resumeUrl" placeholder="https://..." /></label><p className="apply-privacy"><ShieldCheck size={15} /> Your application is shared with this organization for recruitment purposes.</p><button className="apply-submit" disabled={busy}>{busy ? 'Submitting...' : 'Submit application'} <ArrowRight size={16} /></button></form>
    </section>}
  </main><PublicFooter /></div>
}
