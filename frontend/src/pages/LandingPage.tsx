import './LandingPage.css'

function LandingPage() {
  return (
    <div className="landing-page">
      {/* Header */}
      <header className="header">
        <div className="container">
          <h1 className="logo">UIST - Universite Internationale des Sciences et Technologies</h1>
          <nav className="nav">
            <a href="/login" className="btn-primary">Connexion</a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container">
          <h2>Excellence Academique en Cote d'Ivoire</h2>
          <p className="subtitle">
            Decouvrez un environnement d'apprentissage innovant avec des formations 
            de qualite en Licence, Master et BTS
          </p>
          <div className="hero-buttons">
            <a href="/login" className="btn-primary btn-large">Espace Etudiant / Personnel</a>
          </div>
        </div>
      </section>

      {/* Presentation Universite */}
      <section className="about">
        <div className="container">
          <h3>A Propos de l'UIST</h3>
          <p className="about-text">
            L'Universite Internationale des Sciences et Technologies est un etablissement 
            d'enseignement superieur prive, reconnu par l'Etat de Cote d'Ivoire. 
            Avec plusieurs campus situes a Abidjan (Plateau, Yopougon) et a Bouake, 
            nous offrons des formations dans les domaines du numerique, du droit, 
            de la gestion et des technologies.
          </p>
          <div className="stats-grid">
            <div className="stat-item">
              <h4>3</h4>
              <p>Campus</p>
            </div>
            <div className="stat-item">
              <h4>5+</h4>
              <p>Filieres</p>
            </div>
            <div className="stat-item">
              <h4>Licence / Master / BTS</h4>
              <p>Diplomes</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filieres */}
      <section className="filieres">
        <div className="container">
          <h3>Nos Filieres</h3>
          <div className="filieres-grid">
            <div className="filiere-card">
              <h4>DAWM</h4>
              <p>Developpement d'Applications Web et Mobiles</p>
              <span className="diplome">Licence</span>
            </div>
            <div className="filiere-card">
              <h4>RGL</h4>
              <p>Reseaux et Genie Logiciel</p>
              <span className="diplome">Master</span>
            </div>
            <div className="filiere-card">
              <h4>DRT</h4>
              <p>Droit</p>
              <span className="diplome">Licence</span>
            </div>
            <div className="filiere-card">
              <h4>GEC</h4>
              <p>Gestion des Entreprises et Commerce</p>
              <span className="diplome">Licence</span>
            </div>
            <div className="filiere-card">
              <h4>BTS Informatique</h4>
              <p>Technologies de l'Information</p>
              <span className="diplome">BTS</span>
            </div>
          </div>
        </div>
      </section>

      {/* Fonctionnalites Systeme */}
      <section className="system-features">
        <div className="container">
          <h3>Notre Systeme de Gestion</h3>
          <p className="section-intro">
            Une plateforme numerique complete pour accompagner les etudiants 
            et le personnel tout au long de l'annee academique
          </p>
          <div className="features-grid">
            <div className="feature-card">
              <h4>Gestion Academique</h4>
              <p>Consultation des maquettes pedagogiques, des UE et ECUE, 
                 et suivi du parcours etudiant</p>
            </div>
            <div className="feature-card">
              <h4>Notes et Bulletins</h4>
              <p>Acces aux notes, generation des bulletins semestriels 
                 et annuels, et PV de jury</p>
            </div>
            <div className="feature-card">
              <h4>Scolarite</h4>
              <p>Gestion des inscriptions, fiches d'inscription, 
                 et dossiers etudiants</p>
            </div>
            <div className="feature-card">
              <h4>Finances</h4>
              <p>Suivi des paiements, frais de scolarite, 
                 et generation des recus</p>
            </div>
            <div className="feature-card">
              <h4>Emploi du Temps</h4>
              <p>Consultation des emplois du temps par classe 
                 et par enseignant</p>
            </div>
            <div className="feature-card">
              <h4>Bibliotheque</h4>
              <p>Acces aux ressources pedagogiques et documents 
                 de cours en ligne</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="contact">
        <div className="container">
          <h3>Nos Campus</h3>
          <div className="campus-grid">
            <div className="campus-card">
              <h4>Campus Plateau</h4>
              <p>Abidjan, Cote d'Ivoire</p>
            </div>
            <div className="campus-card">
              <h4>Campus Yopougon</h4>
              <p>Abidjan, Cote d'Ivoire</p>
            </div>
            <div className="campus-card">
              <h4>Campus Bouake</h4>
              <p>Bouake, Cote d'Ivoire</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>&copy; 2026 UIST - Universite Internationale des Sciences et Technologies</p>
          <p className="version">Systeme de Gestion Universitaire - Version 1.0</p>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
