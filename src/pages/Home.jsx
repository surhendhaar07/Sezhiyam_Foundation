import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationModal from '../components/DonationModal';
import {
  fetchCollection,
  DEFAULT_PROJECTS,
  DEFAULT_TEAM,
  DEFAULT_NALAM,
  DEFAULT_NEWS,
  DEFAULT_LOCATIONS
} from '../data/store';

export default function Home({ onNavigateAdmin }) {
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [projects, setProjects] = useState(DEFAULT_PROJECTS);
  const [team, setTeam] = useState(DEFAULT_TEAM);
  const [nalamList, setNalamList] = useState(DEFAULT_NALAM);
  const [newsList, setNewsList] = useState(DEFAULT_NEWS);
  const [activeTeamIndex, setActiveTeamIndex] = useState(0);

  useEffect(() => {
    async function loadData() {
      try {
        const p = await fetchCollection('projects', DEFAULT_PROJECTS);
        const t = await fetchCollection('team', DEFAULT_TEAM);
        const n = await fetchCollection('nalam', DEFAULT_NALAM);
        const nw = await fetchCollection('news', DEFAULT_NEWS);
        if (p) setProjects(p);
        if (t) setTeam(t);
        if (n) setNalamList(n);
        if (nw) setNewsList(nw);
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    }
    loadData();
  }, []);

  // Compute dynamic stats
  const totalBeneficiaries = projects.reduce((acc, p) => {
    const num = parseInt(String(p.beneficiaries || '0').replace(/[^0-9]/g, ''), 10) || 0;
    return acc + num;
  }, 0) + 1200; // include Nalam base

  const currentLeader = team && team.length > 0 ? team[activeTeamIndex % team.length] : {
    name: 'Mr.Rubeswaran A',
    role: 'Founder & Chairman',
    bio: 'The visionary behind Sezhiyam Foundation, dedicated to building a compassionate society through community service, social responsibility, and meaningful change.',
    image: 'images/uploads/team-rubeswaran.jpg'
  };

  const handlePrevTeam = () => {
    setActiveTeamIndex((prev) => (prev === 0 ? team.length - 1 : prev - 1));
  };

  const handleNextTeam = () => {
    setActiveTeamIndex((prev) => (prev + 1) % team.length);
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-charcoal font-sans selection:bg-gold selection:text-forest-dark">
      <Navbar onOpenDonation={() => setIsDonationOpen(true)} currentPage="home" />

      <main className="flex-grow">
        {/* ================= 1. HERO SECTION (1:1 VERCEL MATCH) ================= */}
        <section id="hero" className="relative overflow-hidden bg-forest">
          <div className="absolute inset-0">
            <img
              alt="Community service"
              className="object-cover w-full h-full"
              src="/images/uploads/hero-banner.jpg"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-forest-dark/95 via-forest-dark/80 to-forest/50"></div>
          </div>
          <div className="relative mx-auto max-w-[1400px] px-6 lg:px-12 py-24 md:py-32 lg:py-40">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gold-soft/20 backdrop-blur border border-gold/40 rounded-full text-gold text-xs font-semibold tracking-wider uppercase">
                <span className="h-2 w-2 rounded-full bg-gold animate-pulse"></span>
                Welcome to SEZHIYAM FOUNDATION
              </div>
              <h1 className="mt-6 font-serif font-bold text-cream text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.05]">
                Shaping Tamil Nadu with <span className="text-gold italic">Heart</span> &amp; Purpose
              </h1>
              <p className="mt-6 text-cream/85 text-base md:text-lg leading-relaxed max-w-2xl">
                Together, We Can Create a Better Tomorrow
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => setIsDonationOpen(true)}
                  className="group inline-flex items-center gap-2 px-7 py-4 bg-gold text-forest-dark font-semibold rounded-full hover:bg-cream transition-colors shadow-lg cursor-pointer"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="lucide lucide-heart h-5 w-5"
                  >
                    <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"></path>
                  </svg>
                  Donate Now
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="lucide lucide-arrow-right h-4 w-4 group-hover:translate-x-1 transition-transform"
                  >
                    <path d="M5 12h14"></path>
                    <path d="m12 5 7 7-7 7"></path>
                  </svg>
                </button>
                <a
                  className="group inline-flex items-center gap-3 px-7 py-4 bg-white/10 backdrop-blur border border-cream/30 text-cream font-semibold rounded-full hover:bg-cream hover:text-forest-dark transition-colors"
                  href="#projects"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="lucide lucide-play h-4 w-4"
                  >
                    <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path>
                  </svg>
                  Explore Our Work
                </a>
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-cream/60 uppercase tracking-widest font-semibold">
                <span>✓ Registered NGO</span>
                <span>✓ Transparent Financials</span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 2. IMPACT METRICS STRIP ================= */}
        <section className="bg-cream-dark py-14 md:py-20 border-b border-cream-border/30">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 md:gap-8">
              {/* Stat 1 */}
              <div className="text-center">
                <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-soft text-forest mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"></path>
                  </svg>
                </div>
                <p className="font-serif font-bold text-forest text-3xl md:text-4xl lg:text-4xl leading-none">
                  2024
                </p>
                <p className="mt-2 text-xs uppercase tracking-widest text-charcoal-muted font-semibold leading-snug">
                  Established Year
                </p>
              </div>

              {/* Stat 2 */}
              <div className="text-center">
                <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-soft text-forest mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                    <path d="M16 3.128a4 4 0 0 1 0 7.744"></path>
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                  </svg>
                </div>
                <p className="font-serif font-bold text-forest text-3xl md:text-4xl lg:text-4xl leading-none">
                  {totalBeneficiaries.toLocaleString()}+
                </p>
                <p className="mt-2 text-xs uppercase tracking-widest text-charcoal-muted font-semibold leading-snug">
                  Beneficiaries Reached
                </p>
              </div>

              {/* Stat 3 */}
              <div className="text-center">
                <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-soft text-forest mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <path d="M6 3h12"></path>
                    <path d="M6 8h12"></path>
                    <path d="m6 13 8.5 8"></path>
                    <path d="M6 13h3"></path>
                    <path d="M9 13c6.667 0 6.667-10 0-10"></path>
                  </svg>
                </div>
                <p className="font-serif font-bold text-forest text-3xl md:text-4xl lg:text-4xl leading-none">
                  ₹25L+
                </p>
                <p className="mt-2 text-xs uppercase tracking-widest text-charcoal-muted font-semibold leading-snug">
                  Funds Mobilized
                </p>
              </div>

              {/* Stat 4 */}
              <div className="text-center">
                <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-soft text-forest mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <path d="M10 12h4"></path>
                    <path d="M10 8h4"></path>
                    <path d="M14 21v-3a2 2 0 0 0-4 0v3"></path>
                    <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"></path>
                    <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"></path>
                  </svg>
                </div>
                <p className="font-serif font-bold text-forest text-3xl md:text-4xl lg:text-4xl leading-none">
                  {projects.length}+
                </p>
                <p className="mt-2 text-xs uppercase tracking-widest text-charcoal-muted font-semibold leading-snug">
                  Projects Completed
                </p>
              </div>

              {/* Stat 5 */}
              <div className="text-center col-span-2 md:col-span-1">
                <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-soft text-forest mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                    <path d="M16 3.128a4 4 0 0 1 0 7.744"></path>
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                  </svg>
                </div>
                <p className="font-serif font-bold text-forest text-3xl md:text-4xl lg:text-4xl leading-none">
                  85+
                </p>
                <p className="mt-2 text-xs uppercase tracking-widest text-charcoal-muted font-semibold leading-snug">
                  Active Volunteers
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 3. ABOUT SECTION ================= */}
        <section id="about" className="bg-cream py-20 md:py-28">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              {/* Photo composition */}
              <div className="relative">
                <div className="relative aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl">
                  <img
                    alt="Sezhiyam volunteers"
                    className="object-cover w-full h-full"
                    src="/images/uploads/about.jpg"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -bottom-8 -right-4 md:-right-8 w-40 md:w-52 aspect-square rounded-2xl overflow-hidden shadow-2xl border-4 border-cream">
                  <img
                    alt="Community moment"
                    className="object-cover w-full h-full"
                    src="/images/uploads/impact-05.png"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -top-4 -left-4 bg-gold text-forest-dark rounded-2xl px-5 py-3 shadow-xl max-w-[140px]">
                  <p className="font-serif text-lg md:text-xl font-bold leading-tight text-center">
                    2+ Years
                  </p>
                  <p className="text-[10px] font-sans font-bold uppercase tracking-wider text-center">
                    Of Ground Impact
                  </p>
                </div>
              </div>

              {/* Text content */}
              <div>
                <span className="inline-block px-4 py-1.5 bg-leaf-soft text-forest text-xs font-semibold tracking-widest uppercase rounded-full">
                  About Us
                </span>
                <h2 className="mt-5 font-serif font-bold text-forest text-3xl md:text-4xl lg:text-5xl leading-tight">
                  <span>Building a Better Future Through </span>
                  <em className="text-gold not-italic font-serif italic">Compassion</em>
                </h2>
                <div className="mt-6 text-charcoal-muted leading-relaxed text-base space-y-4">
                  <p>
                    Sezhiyam Foundation is a social service organization dedicated to uplifting underserved communities and creating opportunities for a better tomorrow. What began as Makkalil Oruvan Foundation continues its journey as Sezhiyam Foundation, carrying forward the same commitment to compassion, service, and meaningful change.
                  </p>
                  <p>
                    Through community welfare initiatives, educational support, health-related activities, livelihood development, and youth participation, we strive to address real community needs with care and responsibility. We believe that even a small act of kindness can create a lasting difference when people come together for a common purpose.
                  </p>
                </div>

                <ul className="mt-7 space-y-3">
                  {[
                    'Community Empowerment',
                    'Education for All',
                    'Health and Well-being',
                    'Sustainable Livelihoods',
                    'Youth Volunteering'
                  ].map((pillar) => (
                    <li key={pillar} className="flex items-start gap-3">
                      <span className="grid place-items-center h-6 w-6 rounded-full bg-leaf-soft text-forest shrink-0 mt-0.5">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-3.5 w-3.5"
                        >
                          <path d="M20 6 9 17l-5-5"></path>
                        </svg>
                      </span>
                      <span className="text-charcoal font-medium">{pillar}</span>
                    </li>
                  ))}
                </ul>

                <a
                  className="mt-9 inline-flex items-center gap-2 px-7 py-3.5 bg-forest text-cream text-sm font-semibold rounded-full hover:bg-forest-dark transition-colors shadow-sm"
                  href="#projects"
                >
                  Explore Our Work
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d="M5 12h14"></path>
                    <path d="m12 5 7 7-7 7"></path>
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 4. VISION, MISSION & VALUES ================= */}
        <section id="vision" className="bg-cream py-20 md:py-24">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="inline-block px-4 py-1.5 bg-leaf-soft text-forest text-xs font-semibold tracking-widest uppercase rounded-full">
                What Drives Us
              </span>
              <h2 className="mt-5 font-serif font-bold text-forest text-3xl md:text-4xl lg:text-5xl leading-tight">
                Our Vision, Mission &amp; <em className="text-gold">Values</em>
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 md:gap-6">
              {/* Vision Card */}
              <div className="relative group bg-white rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30">
                <div className="absolute top-0 left-8 right-8 h-1 bg-gold rounded-b-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="grid place-items-center h-14 w-14 rounded-2xl bg-forest text-cream group-hover:bg-gold group-hover:text-forest-dark transition-colors">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-7 w-7"
                  >
                    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </div>
                <h3 className="mt-5 font-serif font-bold text-xl md:text-2xl text-forest">
                  Our Vision
                </h3>
                <p className="mt-3 text-charcoal-muted leading-relaxed text-sm">
                  To build an inclusive and empowered society where every individual has access to education, healthcare, dignity, equal opportunities, and the resources needed to live a better life.
                </p>
              </div>

              {/* Mission Card */}
              <div className="relative group bg-white rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30">
                <div className="absolute top-0 left-8 right-8 h-1 bg-gold rounded-b-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="grid place-items-center h-14 w-14 rounded-2xl bg-forest text-cream group-hover:bg-gold group-hover:text-forest-dark transition-colors">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-7 w-7"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="6"></circle>
                    <circle cx="12" cy="12" r="2"></circle>
                  </svg>
                </div>
                <h3 className="mt-5 font-serif font-bold text-xl md:text-2xl text-forest">
                  Our Mission
                </h3>
                <p className="mt-3 text-charcoal-muted leading-relaxed text-sm">
                  To identify community needs and deliver meaningful, transparent, and sustainable initiatives in education, health, social welfare, livelihood development, and youth empowerment by bringing together volunteers and responsible partners.
                </p>
              </div>

              {/* Values Card */}
              <div className="relative group bg-white rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30">
                <div className="absolute top-0 left-8 right-8 h-1 bg-gold rounded-b-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="grid place-items-center h-14 w-14 rounded-2xl bg-forest text-cream group-hover:bg-gold group-hover:text-forest-dark transition-colors">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-7 w-7"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
                  </svg>
                </div>
                <h3 className="mt-5 font-serif font-bold text-xl md:text-2xl text-forest">
                  Our Values
                </h3>
                <p className="mt-3 text-charcoal-muted leading-relaxed text-sm">
                  Compassion, Integrity, Respect, Sustainability, and Community First — foundational principles guiding every decision, project, and volunteer mobilization across Tamil Nadu.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 5. MEET OUR TEAM ================= */}
        <section id="team" className="bg-cream-dark py-20 md:py-28">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-block px-4 py-1.5 bg-leaf-soft text-forest text-xs font-semibold tracking-widest uppercase rounded-full">
                Our People
              </span>
              <h2 className="mt-5 font-serif font-bold text-forest text-3xl md:text-4xl lg:text-5xl leading-tight">
                Meet Our <em className="text-gold">Team</em>
              </h2>
              <p className="mt-4 text-charcoal-muted">
                The dedicated individuals leading Sezhiyam Foundation's mission.
              </p>
            </div>

            <div className="relative max-w-5xl mx-auto">
              <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-cream-border/30">
                <div className="grid md:grid-cols-2">
                  <div className="relative aspect-square md:aspect-auto md:min-h-[500px] bg-forest-soft overflow-hidden">
                    <img
                      alt={currentLeader.name}
                      className="object-cover w-full h-full transition-transform duration-500"
                      src={currentLeader.image || '/images/uploads/team-rubeswaran.jpg'}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest/30 to-transparent md:bg-gradient-to-r"></div>
                  </div>
                  <div className="p-8 md:p-12 flex flex-col justify-center">
                    <span className="inline-block w-fit px-4 py-1.5 bg-gold-soft text-gold-dark text-xs font-bold tracking-widest uppercase rounded-full">
                      {currentLeader.role || 'Leadership'}
                    </span>
                    <h3 className="mt-5 font-serif font-bold text-3xl md:text-4xl text-forest leading-tight">
                      {currentLeader.name}
                    </h3>
                    <p className="mt-5 text-charcoal-muted leading-relaxed">
                      {currentLeader.bio ||
                        'Dedicated to community service, transparent philanthropy, and bringing grassroots empowerment across Tamil Nadu.'}
                    </p>
                    <div className="mt-9 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={handlePrevTeam}
                          aria-label="Previous Team Member"
                          className="grid place-items-center h-12 w-12 rounded-full bg-forest text-cream hover:bg-gold hover:text-forest-dark transition-colors cursor-pointer"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-5 w-5"
                          >
                            <path d="m15 18-6-6 6-6"></path>
                          </svg>
                        </button>
                        <button
                          onClick={handleNextTeam}
                          aria-label="Next Team Member"
                          className="grid place-items-center h-12 w-12 rounded-full bg-forest text-cream hover:bg-gold hover:text-forest-dark transition-colors cursor-pointer"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-5 w-5"
                          >
                            <path d="m9 18 6-6-6-6"></path>
                          </svg>
                        </button>
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                        {activeTeamIndex + 1} of {team.length}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 6. LATEST FROM THE FIELD (NEWS & EVENTS) ================= */}
        <section id="news" className="bg-cream-dark py-16 md:py-20 border-t border-cream-border/30">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
              <div>
                <span className="inline-block px-4 py-1.5 bg-leaf-soft text-forest text-xs font-semibold tracking-widest uppercase rounded-full">
                  News &amp; Events
                </span>
                <h2 className="mt-4 font-serif font-bold text-forest text-2xl md:text-3xl lg:text-4xl leading-tight max-w-2xl">
                  Latest From the Field
                </h2>
              </div>
              <a
                className="inline-flex items-center gap-2 px-5 py-2.5 border-2 border-forest text-forest text-sm font-semibold rounded-full hover:bg-forest hover:text-cream transition-colors self-start md:self-auto"
                href="#projects"
              >
                View All
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M5 12h14"></path>
                  <path d="m12 5 7 7-7 7"></path>
                </svg>
              </a>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {newsList.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all hover:-translate-y-1 flex flex-col border border-cream-border/30"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-forest-soft">
                    <img
                      alt={item.title}
                      className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                      src={item.image || '/images/uploads/about.jpg'}
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 bg-white/90 backdrop-blur rounded-full text-xs font-semibold text-forest">
                      {item.tag || item.date || 'Update'}
                    </span>
                  </div>
                  <div className="p-6 flex flex-col flex-grow">
                    <h3 className="font-serif font-bold text-lg text-forest group-hover:text-gold transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-charcoal-muted leading-relaxed line-clamp-3">
                      {item.description || item.excerpt}
                    </p>
                    <div className="mt-4 pt-4 border-t border-cream-border/30 flex items-center justify-between text-xs text-charcoal-muted">
                      <span>{item.date}</span>
                      <span className="font-semibold text-forest flex items-center gap-1">
                        Read Story →
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= 7. WHERE YOUR SUPPORT MAKES A DIFFERENCE (PROJECTS) ================= */}
        <section id="projects" className="bg-cream-dark py-20 md:py-28 border-t border-cream-border/30">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="inline-block px-4 py-1.5 bg-leaf-soft text-forest text-xs font-semibold tracking-widest uppercase rounded-full">
                Our Projects
              </span>
              <h2 className="mt-5 font-serif font-bold text-forest text-3xl md:text-4xl lg:text-5xl leading-tight">
                Where Your Support <em className="text-gold">Makes a Difference</em>
              </h2>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((proj, idx) => (
                <div
                  key={proj.title + idx}
                  className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all hover:-translate-y-1 flex flex-col border border-cream-border/30"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-forest-soft">
                    <img
                      alt={proj.fullTitle || proj.title}
                      className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                      src={proj.cover || '/images/uploads/impact-07.jpg'}
                    />
                    <span className="absolute top-4 left-4 px-3 py-1.5 bg-gold text-forest-dark text-xs font-bold rounded-full shadow">
                      No. {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="absolute top-4 right-4 px-3 py-1 bg-white/90 backdrop-blur rounded-full text-xs font-semibold text-forest">
                      {proj.status || 'Active'}
                    </span>
                  </div>
                  <div className="p-7 flex flex-col flex-grow">
                    <p className="text-xs uppercase tracking-widest text-gold font-bold">
                      {proj.category || 'Welfare'}
                    </p>
                    <h3 className="mt-2 font-serif font-bold text-xl md:text-2xl text-forest leading-snug">
                      {proj.fullTitle || proj.title}
                    </h3>
                    <div className="mt-4 pt-4 border-t border-cream-border/30 grid grid-cols-2 gap-3 text-xs text-charcoal-muted">
                      <div>
                        <span className="block font-semibold text-charcoal">Beneficiaries</span>
                        <span className="text-forest font-bold text-sm">{proj.beneficiaries}</span>
                      </div>
                      <div>
                        <span className="block font-semibold text-charcoal">Funds Used</span>
                        <span className="text-gold-dark font-bold text-sm">{proj.fundsUsed}</span>
                      </div>
                    </div>
                    <div className="mt-6 pt-2">
                      <button
                        onClick={() => setIsDonationOpen(true)}
                        className="w-full py-3 bg-forest-soft hover:bg-forest text-forest hover:text-cream rounded-full text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2"
                      >
                        <i className="fas fa-heart text-gold"></i> Support This Initiative
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= 8. CELEBRATING WITH THOSE WHO NEED IT MOST (NALAM) ================= */}
        <section id="nalam" className="bg-cream py-20 md:py-28">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
              <div>
                <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-gold-soft text-gold-dark text-xs font-semibold tracking-widest uppercase rounded-full">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="lucide lucide-party-popper h-3.5 w-3.5"
                  >
                    <path d="M5.8 11.3 2 22l10.7-3.79"></path>
                    <path d="M4 3h.01"></path>
                    <path d="M22 8h.01"></path>
                    <path d="M15 2h.01"></path>
                    <path d="M22 20h.01"></path>
                  </svg>
                  NALAM
                </span>
                <h2 className="mt-5 font-serif font-bold text-forest text-3xl md:text-4xl lg:text-5xl leading-tight max-w-2xl">
                  Celebrating with Those Who Need It <em className="text-gold">Most</em>
                </h2>
              </div>
              <button
                onClick={() => setIsDonationOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 border-2 border-forest text-forest font-semibold rounded-full hover:bg-forest hover:text-cream transition-colors self-start md:self-auto cursor-pointer"
              >
                Support NALAM
              </button>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
              {nalamList.map((edition, idx) => (
                <div
                  key={edition.title + idx}
                  className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30 flex flex-col"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-forest-soft">
                    <img
                      alt={edition.title}
                      className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                      src={edition.image || '/images/uploads/nalam-01.png'}
                    />
                    <span className="absolute top-4 left-4 px-4 py-1.5 bg-forest text-cream text-xs font-bold rounded-full shadow">
                      {edition.status || 'Active Edition'}
                    </span>
                  </div>
                  <div className="p-8 flex flex-col flex-grow">
                    <h3 className="font-serif font-bold text-2xl md:text-3xl text-forest leading-snug">
                      {edition.title}
                    </h3>
                    <p className="mt-3 text-charcoal-muted leading-relaxed text-sm">
                      {edition.description}
                    </p>
                    <div className="mt-6 pt-5 border-t border-cream-border/30 flex items-center justify-between">
                      <div>
                        <span className="block text-xs uppercase tracking-wider text-charcoal-muted font-semibold">
                          Beneficiaries / Reach
                        </span>
                        <span className="text-forest font-serif font-bold text-lg">
                          {edition.screenings || '1,200+ Screenings'}
                        </span>
                      </div>
                      <button
                        onClick={() => setIsDonationOpen(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-gold text-forest-dark text-xs uppercase tracking-wider font-bold rounded-full hover:bg-forest hover:text-cream transition-colors cursor-pointer"
                      >
                        Donate
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= 9. SPECIALISED DIVISIONS (WINGS) ================= */}
        <section id="wings" className="bg-cream py-20 md:py-28 border-t border-cream-border/30">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="inline-block px-4 py-1.5 bg-leaf-soft text-forest text-xs font-semibold tracking-widest uppercase rounded-full">
                Our Wings
              </span>
              <h2 className="mt-5 font-serif font-bold text-forest text-3xl md:text-4xl lg:text-5xl leading-tight">
                Specialised <em className="text-gold">Divisions</em>
              </h2>
              <p className="mt-4 text-charcoal-muted">
                Four focused teams, one unified mission — serving communities with purpose.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 md:gap-8">
              {/* Wing 1 */}
              <div className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30 p-8">
                <div className="flex items-start gap-5">
                  <div className="grid place-items-center h-16 w-16 rounded-2xl bg-forest text-cream shrink-0 group-hover:bg-gold group-hover:text-forest-dark transition-colors">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-8 w-8"
                    >
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"></path>
                      <path d="M6 6h10"></path>
                      <path d="M6 10h10"></path>
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-2xl text-forest">Education Wing</h3>
                    <p className="mt-2 text-sm text-charcoal-muted leading-relaxed">
                      Bridging educational barriers by supplying school kits, funding basic tuitions, establishing village libraries, and encouraging children to pursue high-aspiring careers.
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-forest uppercase tracking-wider">
                      <span>✓ School Stationery</span> · <span>✓ Merit Scholarships</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Wing 2 */}
              <div className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30 p-8">
                <div className="flex items-start gap-5">
                  <div className="grid place-items-center h-16 w-16 rounded-2xl bg-forest text-cream shrink-0 group-hover:bg-gold group-hover:text-forest-dark transition-colors">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-8 w-8"
                    >
                      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-2xl text-forest">Women Empowerment Wing</h3>
                    <p className="mt-2 text-sm text-charcoal-muted leading-relaxed">
                      Fostering economic independence and financial literacy through vocational tailoring workshops, self-help groups, and micro-livelihood mentorship for rural homemakers.
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-forest uppercase tracking-wider">
                      <span>✓ Tailoring Skills</span> · <span>✓ Financial Literacy</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Wing 3 */}
              <div className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30 p-8">
                <div className="flex items-start gap-5">
                  <div className="grid place-items-center h-16 w-16 rounded-2xl bg-forest text-cream shrink-0 group-hover:bg-gold group-hover:text-forest-dark transition-colors">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-8 w-8"
                    >
                      <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"></path>
                      <path d="m8.5 8.5 7 7"></path>
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-2xl text-forest">Medical &amp; Health Wing</h3>
                    <p className="mt-2 text-sm text-charcoal-muted leading-relaxed">
                      Delivering essential diagnostic healthcare, eye checkups, emergency medical relief supplies, and preventative wellness consultations to remote communities.
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-forest uppercase tracking-wider">
                      <span>✓ Health Checkups</span> · <span>✓ Free Medicine Support</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Wing 4 */}
              <div className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border border-cream-border/30 p-8">
                <div className="flex items-start gap-5">
                  <div className="grid place-items-center h-16 w-16 rounded-2xl bg-forest text-cream shrink-0 group-hover:bg-gold group-hover:text-forest-dark transition-colors">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-8 w-8"
                    >
                      <path d="M12 2v20"></path>
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-2xl text-forest">Skill Development Wing</h3>
                    <p className="mt-2 text-sm text-charcoal-muted leading-relaxed">
                      Empowering graduates and rural youth with technical capability, communication readiness, employability skills, and environmental tree-planting drives.
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-forest uppercase tracking-wider">
                      <span>✓ Career Readiness</span> · <span>✓ Green Villages</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 10. ACROSS TAMIL NADU (WHERE WE WORK) ================= */}
        <section id="reach" className="bg-cream py-20 md:py-28 border-t border-cream-border/30">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-block px-4 py-1.5 bg-leaf-soft text-forest text-xs font-semibold tracking-widest uppercase rounded-full">
                Where We Work
              </span>
              <h2 className="mt-5 font-serif font-bold text-forest text-3xl md:text-4xl lg:text-5xl leading-tight">
                Across <em className="text-gold">Tamil Nadu</em>
              </h2>
            </div>

            <div className="grid lg:grid-cols-5 gap-8 items-start">
              {/* Regional Cards */}
              <div className="lg:col-span-3 grid sm:grid-cols-2 gap-4">
                {[
                  {
                    city: 'Chennai & Suburbs',
                    desc: 'Headquarters & core disaster mobilization hub',
                    beneficiaries: '3,800+'
                  },
                  {
                    city: 'Kanchipuram District',
                    desc: 'Clean water pipelines & rural primary schools',
                    beneficiaries: '2,100+'
                  },
                  {
                    city: 'Chengalpattu',
                    desc: 'Elderly welfare, medical checkups & food drives',
                    beneficiaries: '1,200+'
                  },
                  {
                    city: 'Tiruvallur & Beyond',
                    desc: 'Youth skill development & environment drives',
                    beneficiaries: '1,050+'
                  }
                ].map((loc) => (
                  <div
                    key={loc.city}
                    className="bg-white rounded-3xl p-6 shadow-sm border border-cream-border/30 hover:border-gold transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="h-3 w-3 rounded-full bg-forest animate-pulse"></span>
                      <span className="text-xs font-bold text-gold uppercase tracking-wider">
                        {loc.beneficiaries}
                      </span>
                    </div>
                    <h4 className="font-serif font-bold text-lg text-forest">{loc.city}</h4>
                    <p className="mt-2 text-xs text-charcoal-muted leading-relaxed">{loc.desc}</p>
                  </div>
                ))}
              </div>

              {/* Active Hub Card */}
              <div className="lg:col-span-2 bg-forest-soft rounded-3xl p-8 border border-forest/10">
                <h3 className="font-serif font-bold text-2xl text-forest flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6 text-gold"
                  >
                    <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  Tamil Nadu Network
                </h3>
                <p className="mt-4 text-charcoal-muted leading-relaxed text-sm">
                  With over 85 passionate on-ground volunteers, we reach deep into rural and suburban Tamil Nadu, responding swiftly to local community challenges.
                </p>
                <div className="mt-6 space-y-3 pt-4 border-t border-forest/10 text-xs font-semibold text-forest">
                  <div className="flex items-center justify-between">
                    <span>District Hubs</span>
                    <span className="font-bold">4 Major Clusters</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Registered Volunteers</span>
                    <span className="font-bold">85+ Active</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Audit Status</span>
                    <span className="font-bold text-gold-dark">100% Verified</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 11. FOLLOW US ON SOCIAL MEDIA ================= */}
        <section className="bg-cream py-16 md:py-20">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <div className="bg-forest rounded-3xl p-8 md:p-12 overflow-hidden relative shadow-xl">
              <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gold/10 blur-3xl"></div>
              <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-leaf/20 blur-3xl"></div>
              <div className="relative grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5">
                  <span className="inline-block px-4 py-1.5 bg-gold text-forest-dark text-xs font-semibold tracking-widest uppercase rounded-full">
                    Stay Connected
                  </span>
                  <h2 className="mt-5 font-serif font-bold text-cream text-3xl md:text-4xl leading-tight">
                    Follow Us on <em className="text-gold">Social Media</em>
                  </h2>
                  <p className="mt-4 text-cream/75 leading-relaxed">
                    Get the latest updates, event photos, and stories from the field directly on your feed.
                  </p>
                </div>
                <div className="lg:col-span-7">
                  <div className="flex flex-wrap gap-4">
                    <a
                      href="https://www.instagram.com/sezhiyam_foundation"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-4 bg-white/10 hover:bg-gold hover:text-forest-dark text-cream rounded-2xl flex items-center gap-3 transition-colors font-semibold text-sm backdrop-blur border border-white/10"
                    >
                      <i className="fab fa-instagram text-xl"></i>
                      <span>Instagram</span>
                    </a>
                    <a
                      href="https://www.linkedin.com/in/sezhiyam-foundation-1bb672337"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-4 bg-white/10 hover:bg-gold hover:text-forest-dark text-cream rounded-2xl flex items-center gap-3 transition-colors font-semibold text-sm backdrop-blur border border-white/10"
                    >
                      <i className="fab fa-linkedin text-xl"></i>
                      <span>LinkedIn</span>
                    </a>
                    <a
                      href="mailto:sezhiyamfoundation@gmail.com"
                      className="px-6 py-4 bg-white/10 hover:bg-gold hover:text-forest-dark text-cream rounded-2xl flex items-center gap-3 transition-colors font-semibold text-sm backdrop-blur border border-white/10"
                    >
                      <i className="fas fa-envelope text-xl"></i>
                      <span>Email Us</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 12. BE PART OF THE CHANGE (CTA) ================= */}
        <section id="contact" className="relative bg-forest text-cream py-20 md:py-28 overflow-hidden">
          <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-gold/10 blur-3xl"></div>
          <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-leaf/20 blur-3xl"></div>
          <div className="relative mx-auto max-w-[1400px] px-6 lg:px-12 text-center">
            <span className="inline-block px-4 py-1.5 bg-gold text-forest-dark text-xs font-semibold tracking-widest uppercase rounded-full">
              Join Our Mission
            </span>
            <h2 className="mt-6 font-serif font-bold text-cream text-4xl md:text-5xl lg:text-6xl leading-tight max-w-3xl mx-auto">
              Be Part of the <em className="text-gold">Change</em>
            </h2>
            <p className="mt-6 text-cream/85 max-w-2xl mx-auto text-lg leading-relaxed">
              Every contribution — big or small — fuels our work on the ground. Join us in building stronger, kinder communities across Tamil Nadu.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={() => setIsDonationOpen(true)}
                className="inline-flex items-center gap-2 px-8 py-4 bg-gold text-forest-dark font-bold rounded-full hover:bg-cream transition-colors shadow-lg cursor-pointer"
              >
                <i className="fas fa-heart text-forest-dark"></i> Donate Now
              </button>
              <a
                href="mailto:sezhiyamfoundation@gmail.com"
                className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 backdrop-blur border border-cream/30 text-cream font-bold rounded-full hover:bg-cream hover:text-forest-dark transition-colors"
              >
                Join as Volunteer
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer
        onNavigateAdmin={onNavigateAdmin}
        onOpenDonation={() => setIsDonationOpen(true)}
      />

      {/* Razorpay Donation Modal */}
      {isDonationOpen && (
        <DonationModal
          isOpen={isDonationOpen}
          onClose={() => setIsDonationOpen(false)}
        />
      )}
    </div>
  );
}
