import './Metodologija.css'

const AQI_CATEGORIES = [
  { range: '0 – 50',   label: 'Dobar',                       color: '#00e400', text: '#000',
    desc: 'Kvalitet zraka je zadovoljavajući. Rizik po zdravlje je minimalan.' },
  { range: '51 – 100', label: 'Umjereno zagađen',            color: '#ffff00', text: '#7a6000',
    desc: 'Prihvatljiv kvalitet zraka. Osjetljive osobe mogu osjetiti blage efekte.' },
  { range: '101 – 150',label: 'Nezdrav za osjetljive grupe', color: '#ff7e00', text: '#000',
    desc: 'Djeca, stariji i osobe s respiratornim bolestima trebaju ograničiti boravak na otvorenom.' },
  { range: '151 – 200',label: 'Nezdrav',                     color: '#ff0000', text: '#fff',
    desc: 'Svi mogu osjetiti zdravstvene efekte. Preporučuje se smanjenje fizičke aktivnosti napolju.' },
  { range: '201 – 300',label: 'Vrlo nezdrav',                color: '#8f3f97', text: '#fff',
    desc: 'Upozorenje za hitno stanje. Svi bi trebali izbjegavati boravak na otvorenom.' },
  { range: '301+',     label: 'Opasan',                      color: '#7e0023', text: '#fff',
    desc: 'Hitno upozorenje. Ostanite u zatvorenom i zatvorite sve prozore i vrata.' },
]

const POLLUTANTS = [
  {
    name: 'PM10',
    full: 'Lebdeće čestice (≤10 µm)',
    unit: 'µg/m³',
    limits: { satna: '—', dnevna: '50', godišnja: '40' },
    desc: 'Čestice promjera manjeg od 10 mikrometara koje prodiru duboko u dišne puteve. Nastaju sagorijevanjem, industrijskim procesima i prometom.',
    color: '#e67e22',
  },
  {
    name: 'PM2.5',
    full: 'Fine lebdeće čestice (≤2,5 µm)',
    unit: 'µg/m³',
    limits: { satna: '—', dnevna: '25', godišnja: '25' },
    desc: 'Najtoksičnije čestice koje prolaze direktno u krvotok. Izvor: sagorijevanje uglja, drveta, dizel motori.',
    color: '#c0392b',
  },
  {
    name: 'NO₂',
    full: 'Dušikov dioksid',
    unit: 'µg/m³',
    limits: { satna: '200', dnevna: '40', godišnja: '40' },
    desc: 'Plin koji nastaje sagorijevanjem goriva u motorima i industrijskim postrojenjima. Iritira dišne puteve i doprinosi nastanku prizemnog ozona.',
    color: '#8e44ad',
  },
  {
    name: 'O₃',
    full: 'Prizemni ozon',
    unit: 'µg/m³',
    limits: { satna: '120', dnevna: '120', godišnja: '120' },
    desc: 'Nastaje fotohemijskim reakcijama NOx i VOC u prisustvu sunčeve svjetlosti. Izaziva iritaciju očiju i pluća.',
    color: '#27ae60',
  },
  {
    name: 'SO₂',
    full: 'Sumpor dioksid',
    unit: 'µg/m³',
    limits: { satna: '350', dnevna: '125', godišnja: '20' },
    desc: 'Nastaje sagorijevanjem sumpornih goriva (ugalj, naftni derivati) u termoelektranama i industriji. Uzrokuje kisele kiše.',
    color: '#d4ac0d',
  },
  {
    name: 'CO',
    full: 'Ugljični monoksid',
    unit: 'mg/m³',
    limits: { satna: '10', dnevna: '10', godišnja: '10' },
    desc: 'Bezbojan i bezmirisni plin koji nastaje nepotpunim sagorijevanjem. Smanjuje sposobnost krvi da prenosi kisik.',
    color: '#2980b9',
  },
]

function Metodologija() {
  return (
    <div className="met-page">

      {/* Hero */}
      <div className="met-hero">
        <h1 className="met-hero-title">Metodologija i o sistemu</h1>
        <p className="met-hero-sub">
          Kako se prikupljaju podaci o kvalitetu zraka, na koji način se računa Indeks kvaliteta
          zraka (IKZ) i šta znače granične vrijednosti zagađivača.
        </p>
      </div>

      <div className="met-content">

        {/* 1. Prikupljanje podataka */}
        <section className="met-section">
          <div className="met-section-label">01</div>
          <h2 className="met-section-title">Kako se prikupljaju podaci?</h2>
          <p className="met-text">
            Sistem za praćenje kvaliteta zraka Zeničko-dobojskog kantona oslanja se na mrežu
            automatskih mjernih stanica (AMS) raspoređenih u ključnim zonama kantona. Svaka
            stanica kontinuirano mjeri koncentracije zagađivača u zraku.
          </p>

          <div className="met-flow">
            <div className="met-flow-step">
              <div className="met-flow-icon">📡</div>
              <div className="met-flow-label">Mjerne stanice</div>
              <div className="met-flow-desc">Automatski senzori mjere PM10, PM2.5, NO₂, O₃, SO₂ i CO svake minute</div>
            </div>
            <div className="met-flow-arrow">→</div>
            <div className="met-flow-step">
              <div className="met-flow-icon">⚙</div>
              <div className="met-flow-label">Automatski kolektor</div>
              <div className="met-flow-desc">Backend servis prikuplja nova mjerenja sa stanica svakih 5 minuta</div>
            </div>
            <div className="met-flow-arrow">→</div>
            <div className="met-flow-step">
              <div className="met-flow-icon">🗄</div>
              <div className="met-flow-label">Baza podataka</div>
              <div className="met-flow-desc">Mjerenja se upisuju u sigurnu bazu i prolaze kroz proces validacije</div>
            </div>
            <div className="met-flow-arrow">→</div>
            <div className="met-flow-step">
              <div className="met-flow-icon">✔</div>
              <div className="met-flow-label">Validacija</div>
              <div className="met-flow-desc">Stručno osoblje provjerava i odobrava sumnjiva mjerenja</div>
            </div>
            <div className="met-flow-arrow">→</div>
            <div className="met-flow-step">
              <div className="met-flow-icon">📊</div>
              <div className="met-flow-label">Prikaz javnosti</div>
              <div className="met-flow-desc">Podaci su dostupni u realnom vremenu na ovoj platformi</div>
            </div>
          </div>
        </section>

        {/* 2. Što se mjeri */}
        <section className="met-section">
          <div className="met-section-label">02</div>
          <h2 className="met-section-title">Koji zagađivači se prate?</h2>
          <p className="met-text">
            Sistem prati šest ključnih zagađivača definianih EU Direktivom 2008/50/EC i
            Pravilnikom o graničnim vrijednostima kvaliteta zraka (Sl. novine FBiH 1/12).
          </p>

          <div className="met-poll-grid">
            {POLLUTANTS.map(p => (
              <div key={p.name} className="met-poll-card">
                <div className="met-poll-header">
                  <span className="met-poll-name" style={{ color: p.color }}>{p.name}</span>
                  <span className="met-poll-unit">{p.unit}</span>
                </div>
                <div className="met-poll-full">{p.full}</div>
                <p className="met-poll-desc">{p.desc}</p>
                <div className="met-poll-limits">
                  <span className="met-limit-item"><strong>Satna GV:</strong> {p.limits.satna}</span>
                  <span className="met-limit-item"><strong>Dnevna GV:</strong> {p.limits.dnevna}</span>
                  <span className="met-limit-item"><strong>Godišnja GV:</strong> {p.limits.godišnja}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="met-note">
            GV = Granična vrijednost prema BiH Pravilniku o kvalitetu zraka. Vrijednosti su izražene u µg/m³ (CO u mg/m³).
          </p>
        </section>

        {/* 3. Računanje IKZ */}
        <section className="met-section">
          <div className="met-section-label">03</div>
          <h2 className="met-section-title">Kako se računa Indeks kvaliteta zraka (IKZ)?</h2>
          <p className="met-text">
            IKZ (engl. AQI — Air Quality Index) je jedinstveni broj koji na jednostavan način
            prikazuje ukupan kvalitet zraka. Metodologija korištena u ovom sistemu prati EPA
            (US Environmental Protection Agency) sub-indeksnu linearnu interpolaciju, prilagođenu
            šestokategorijskom sistemu prema BiH federalnom pravilniku.
          </p>

          <div className="met-formula-box">
            <div className="met-formula-title">Formula za računanje sub-indeksa po zagađivaču</div>
            <div className="met-formula">
              IKZ<sub>p</sub> = ((IKZ<sub>Hi</sub> − IKZ<sub>Lo</sub>) / (BP<sub>Hi</sub> − BP<sub>Lo</sub>)) × (C<sub>p</sub> − BP<sub>Lo</sub>) + IKZ<sub>Lo</sub>
            </div>
            <div className="met-formula-legend">
              <span><strong>C<sub>p</sub></strong> — izmjerena koncentracija zagađivača</span>
              <span><strong>BP<sub>Hi</sub>, BP<sub>Lo</sub></strong> — gornja i donja granica koncentracije za dati opseg</span>
              <span><strong>IKZ<sub>Hi</sub>, IKZ<sub>Lo</sub></strong> — gornja i donja vrijednost IKZ za dati opseg</span>
            </div>
            <p className="met-formula-note">
              Konačni IKZ stanice je <strong>maksimalni sub-indeks</strong> svih izmjerenih zagađivača —
              jer kvalitet zraka određuje najlošiji izmjereni parametar.
            </p>
          </div>
        </section>

        {/* 4. Kategorije IKZ */}
        <section className="met-section">
          <div className="met-section-label">04</div>
          <h2 className="met-section-title">Kategorije Indeksa kvaliteta zraka</h2>
          <p className="met-text">
            Na osnovu izračunatog IKZ, kvalitet zraka se svrstava u jednu od šest kategorija
            prema BiH federalnom pravilniku i metodologiji usklađenoj s europskim standardima.
          </p>

          <div className="met-cat-table">
            <div className="met-cat-header">
              <span>IKZ vrijednost</span>
              <span>Kategorija</span>
              <span>Opis</span>
            </div>
            {AQI_CATEGORIES.map(cat => (
              <div key={cat.label} className="met-cat-row">
                <span
                  className="met-cat-range"
                  style={{ background: cat.color, color: cat.text }}
                >
                  {cat.range}
                </span>
                <span className="met-cat-label" style={{ color: cat.color === '#ffff00' ? '#7a6000' : cat.color }}>
                  {cat.label}
                </span>
                <span className="met-cat-desc">{cat.desc}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 5. O sistemu */}
        <section className="met-section">
          <div className="met-section-label">05</div>
          <h2 className="met-section-title">O sistemu</h2>
          <div className="met-about-grid">
            <div className="met-about-card">
              <div className="met-about-icon">🏛</div>
              <h3>Operater sistema</h3>
              <p>
                Sistemom upravlja Institut za ekologiju i prirodne resurse Zeničko-dobojskog
                kantona u saradnji s nadležnim organima Federacije BiH.
              </p>
            </div>
            <div className="met-about-card">
              <div className="met-about-icon">📍</div>
              <h3>Pokrivenost</h3>
              <p>
                Mreža obuhvata više od 10 automatskih mjernih stanica raspoređenih u
                Zenici, Kaknju, Visokom, Maglaju, Tešnju i okolnim općinama.
              </p>
            </div>
            <div className="met-about-card">
              <div className="met-about-icon">📋</div>
              <h3>Pravni okvir</h3>
              <p>
                Sistem je usklađen s EU Direktivom 2008/50/EC o kvalitetu ambijentalnog
                zraka i Pravilnikom o graničnim vrijednostima (Sl. novine FBiH 1/12).
              </p>
            </div>
            <div className="met-about-card">
              <div className="met-about-icon">🔄</div>
              <h3>Ažuriranje podataka</h3>
              <p>
                Podaci se osvježavaju svakih 5 minuta. Dnevne i mjesečne statistike
                računaju se automatski na osnovu validiranih mjerenja.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  )
}

export default Metodologija
