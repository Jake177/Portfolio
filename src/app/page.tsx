import Image from 'next/image'
import certificationBadge from '../../public/images/aws-solutions-architect-associate.png'
import cloudPractitionerBadge from '../../public/images/aws-cloud-practitioner.png'
import generativeAiBadge from '../../public/images/aws-generative-ai-developer-professional.png'
import HomeExperience from './HomeExperience'
import Icon from '../components/Icon'
import { profile } from '../data/profile'
import styles from './home.module.css'

export default function Home() {
  return (
    <HomeExperience>
      <div className={`site-shell ${styles.content}`}>
        <section className="content-section" id="services" aria-labelledby="services-title">
          <h2 id="services-title" data-fade>What I can help with<span className="pink-period">.</span></h2>
          <div className={styles.serviceList}>
            <article data-fade>
              <h3>Business systems &amp; automation</h3>
              <p>I connect the systems your team already uses and automate routine work, from keeping records in sync to routing expense claims and calculating sales commissions.</p>
            </article>
            <article data-fade data-delay="70">
              <h3>Websites &amp; web apps</h3>
              <p>I design and build customer-facing websites and internal web apps. I handle the interface, the systems behind it and the updates you need after launch.</p>
            </article>
            <article data-fade data-delay="140">
              <h3>Mobile Apps</h3>
              <p>I turn your app idea into a working prototype so you can try the core features early. I then build and test the app, help you release it and support future updates.</p>
            </article>
          </div>
        </section>
        <hr className="section-divider" data-fade aria-hidden="true" />
        <section className="content-section" id="approach" aria-labelledby="approach-title">
          <div className="section-intro" data-fade>
            <h2 id="approach-title">From the first chat<br />to the day-to-day<span className="pink-period">.</span></h2>
          </div>
          <ol className={styles.process}>
            <li data-fade><h3>Understand &amp; plan</h3><p>We look at your current process, what gets in the way, and what a useful solution would look like. Then I design the approach around your needs and budget.</p></li>
            <li data-fade data-delay="70"><h3>Build &amp; deliver</h3><p>I build a working prototype so you can try it on a familiar task. Your feedback shapes the next version. I test each change, and we walk through the finished workflow together before launch.</p></li>
            <li data-fade data-delay="140"><h3>Maintain &amp; improve</h3><p>After delivery, I can help you monitor, maintain, and scale your system as your business grows.</p></li>
          </ol>
        </section>
        <hr className="section-divider" data-fade aria-hidden="true" />
        <section className="philosophy content-section" id="philosophy-title" aria-label={`About ${profile.handle}`}>
          <div className="philosophy-profile" data-fade>
            <div className="profile-details">
              <h2>{profile.handle}</h2>
              <p className="profile-role">{profile.role}</p>
              <p className="profile-location">{profile.location}</p>
              <ul className="certifications" aria-label="AWS certifications">
                <li><Image src={cloudPractitionerBadge} width={100} height={100} alt="AWS Certified Cloud Practitioner – Foundational" unoptimized /></li>
                <li><Image src={certificationBadge} width={100} height={100} alt="AWS Certified Solutions Architect – Associate" unoptimized /></li>
                <li><Image src={generativeAiBadge} width={100} height={100} alt="AWS Certified Generative AI Developer – Professional" unoptimized /></li>
              </ul>
              <nav className="profile-links" aria-label={`Connect with ${profile.handle}`}>
                <a className="contact-button" href={profile.github} target="_blank" rel="noopener noreferrer">GitHub <Icon name="arrow" /></a>
                <a className="contact-button" href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <Icon name="arrow" /></a>
              </nav>
            </div>
          </div>
          <blockquote data-fade data-delay="70">Humans are great, but we make mistakes. If something else can do the job more reliably, <span>why not use it?</span></blockquote>
        </section>
        <hr className="section-divider" data-fade aria-hidden="true" />
        <footer className="site-footer"><span>© {new Date().getFullYear()} {profile.handle}</span><span>A little curiosity. A lot of possibility. <span className="footer-star" aria-hidden="true"><Icon name="asterisk" /></span></span></footer>
      </div>
    </HomeExperience>
  )
}
