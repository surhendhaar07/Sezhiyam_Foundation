import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationModal from '../components/DonationModal';
import {
  fetchCollection,
  DEFAULT_PROJECTS,
  DEFAULT_LEADERSHIP,
  DEFAULT_TEAM,
  DEFAULT_NALAM
} from '../data/store';

export default function Home({ onNavigateAdmin }) {
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [projects, setProjects] = useState(DEFAULT_PROJECTS);
  const [team, setTeam] = useState(DEFAULT_TEAM);
  const [nalamList, setNalamList] = useState(DEFAULT_NALAM);

  useEffect(() => {
    async function loadData() {
      const p = await fetchCollection('projects', DEFAULT_PROJECTS);
      const t = await fetchCollection('team', DEFAULT_TEAM);
      const n = await fetchCollection('nalam', DEFAULT_NALAM);
      if (p) setProjects(p);
      if (t) setTeam(t);
      if (n) setNalamList(n);
    }
    loadData();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFCF9] text-forest-950 font-sans">
      <Navbar onOpenDonation={() => setIsDonationOpen(true)} currentPage="home" />

      <main className="flex-grow">
        {/* ================= HERO SECTION ================= */}
        <section id="hero" className="relative bg-[#133024] text-white py-24 sm:py-32 lg:py-36 overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#D4AF37_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none"></div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-8">
            <span className="inline-block px-4 py-1.5 rounded-full bg-forest-800 border border-gold-500/40 text-gold-400 font-bold text-xs uppercase tracking-widest shadow-md">
              OFFICIAL SOCIAL IMPACT ORGANIZATION
            </span>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold font-serif tracking-tight leading-tight max-w-4xl mx-auto text-white">
              Empowering Lives, Building <span className="text-gold-400 italic">Tomorrow.</span>
            </h1>
            <p className="max-w-2xl mx-auto text-cream-200 text-sm sm:text-base leading-relaxed">
              Sezhiyam Foundation is dedicated to child education, women livelihood empowerment, healthcare outreach, and sustainable rural transformation across Tamil Nadu.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <button
                onClick={() => setIsDonationOpen(true)}
                className="px-8 py-3.5 rounded-full bg-forest-700 hover:bg-forest-600 text-gold-400 font-bold text-xs uppercase tracking-widest shadow-xl border-2 border-gold-500 transition transform hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <i className="fas fa-heart text-rose-500"></i> Donate Now (80G Tax Free)
              </button>
              <a
                href="#impact"
                className="px-8 py-3.5 rounded-full bg-transparent hover:bg-forest-800 text-white font-bold text-xs uppercase tracking-widest border border-forest-600 transition"
              >
                Explore Journey
              </a>
            </div>
          </div>
        </section>

        {/* ================= KEY STATS BAR ================= */}
        <section className="bg-[#FAF8F5] border-y border-cream-300 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="space-y-1">
                <div className="text-3xl sm:text-4xl font-bold font-serif text-forest-900">8,150+</div>
                <div className="text-xs font-bold text-forest-700 uppercase tracking-wider">Beneficiaries Reached</div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl sm:text-4xl font-bold font-serif text-forest-900">15+</div>
                <div className="text-xs font-bold text-forest-700 uppercase tracking-wider">Field Drives Completed</div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl sm:text-4xl font-bold font-serif text-forest-900">6</div>
                <div className="text-xs font-bold text-forest-700 uppercase tracking-wider">Districts Across TN</div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl sm:text-4xl font-bold font-serif text-forest-900">100%</div>
                <div className="text-xs font-bold text-forest-700 uppercase tracking-wider">Transparent Audit</div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ABOUT SECTION ================= */}
        <section id="about" className="py-20 lg:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-forest-700 block">OUR PURPOSE</span>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif text-forest-950">
              Grassroots Action With Uncompromising Integrity.
            </h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              Founded by passionate youth in Tamil Nadu, Sezhiyam Foundation bridges critical gaps in school education, child nutrition, rural clean water infrastructure, and elder healthcare. We believe in direct ground mobilization, ensuring every rupee creates measurable, human impact.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FAF8F5] p-8 rounded-2xl border border-cream-300 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-forest-800 text-gold-400 flex items-center justify-center text-xl shadow">
                <i className="fas fa-graduation-cap"></i>
              </div>
              <h3 className="text-lg font-bold font-serif text-forest-950">Education Support</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Providing comprehensive school kits, stationery, weekend tuition, and scholarships to rural children in Tamil Nadu.
              </p>
            </div>

            <div className="bg-[#FAF8F5] p-8 rounded-2xl border border-cream-300 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-forest-800 text-gold-400 flex items-center justify-center text-xl shadow">
                <i className="fas fa-heart-pulse"></i>
              </div>
              <h3 className="text-lg font-bold font-serif text-forest-950">NALAM Healthcare</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Free multi-specialty medical camps, eye screening, pediatric wellness checkups, and medicine distribution.
              </p>
            </div>

            <div className="bg-[#FAF8F5] p-8 rounded-2xl border border-cream-300 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-forest-800 text-gold-400 flex items-center justify-center text-xl shadow">
                <i className="fas fa-users-gear"></i>
              </div>
              <h3 className="text-lg font-bold font-serif text-forest-950">Women Empowerment</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Skill training, tailoring units, financial literacy workshops, and small business support for rural women.
              </p>
            </div>
          </div>
        </section>

        {/* ================= JOURNEY & PROJECTS ================= */}
        <section id="impact" className="py-20 bg-[#FAF8F5] border-t border-cream-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-forest-700 block">FIELD DRIVES</span>
                <h2 className="text-3xl sm:text-4xl font-bold font-serif text-forest-950 mt-1">Our Journey & Impact</h2>
              </div>
              <span className="text-xs text-gray-500 font-semibold">{projects.length} Verified Initiatives</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((p, idx) => (
                <div key={idx} className="bg-white rounded-2xl border border-cream-300 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div className="h-48 overflow-hidden bg-gray-100 relative">
                    <img src={p.cover} alt={p.fullTitle || p.title} className="w-full h-full object-cover" />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-forest-900/80 backdrop-blur-xs text-gold-400 text-[10px] font-bold">
                      {p.category}
                    </span>
                  </div>
                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-bold font-serif text-forest-950 leading-snug">{p.fullTitle || p.title}</h3>
                      <p className="text-xs text-gray-500 mt-1">{p.date}</p>
                    </div>
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-forest-800 font-semibold">
                      <span><i className="fas fa-users mr-1 text-forest-600"></i> {p.beneficiaries} People</span>
                      <span className="text-emerald-700 font-bold">{p.fundsUsed}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= NALAM FEST SECTION ================= */}
        <section id="nalam" className="py-24 bg-[#1B4332] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-forest-800 border border-gold-400/40 text-gold-400 text-xs font-bold uppercase tracking-wider">
                FLAGSHIP HEALTH FESTIVAL
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold font-serif text-white">NALAM Community Welfare</h2>
              <p className="text-cream-200 text-sm max-w-2xl">
                Integrated medical consultations, free prescription medications, and essential provision kit distributions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {nalamList.map((n, idx) => (
                <div key={idx} className="bg-forest-900/80 rounded-2xl border border-forest-600/40 p-6 sm:p-8 space-y-6 flex flex-col justify-between shadow-xl">
                  <div className="space-y-4">
                    <div className="h-56 rounded-xl overflow-hidden bg-forest-950">
                      <img src={n.img} alt={n.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold font-serif text-white">{n.title}</h3>
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 font-bold text-xs">{n.status}</span>
                    </div>
                    <p className="text-xs text-cream-200 leading-relaxed">{n.desc}</p>
                  </div>
                  <div className="pt-3 border-t border-forest-700/60 flex items-center gap-6 text-xs text-gold-300 font-semibold">
                    {n.doctors && <span><i className="fas fa-user-doctor mr-1"></i> {n.doctors}</span>}
                    {n.screenings && <span><i className="fas fa-heart-pulse mr-1"></i> {n.screenings}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= TEAM SECTION ================= */}
        <section id="team" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-forest-700 block">OUR PEOPLE</span>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif text-forest-950">Leadership & Team</h2>
            <p className="text-xs text-gray-600">The dedicated team driving ground impact across Tamil Nadu.</p>
          </div>

          {/* Core Leadership */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {DEFAULT_LEADERSHIP.map((lead, idx) => (
              <div key={idx} className="bg-[#FAF8F5] p-6 rounded-2xl text-center space-y-3 border border-cream-300 shadow-sm">
                <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-2 border-forest-600 bg-cream-100 shadow">
                  <img src={lead.img} alt={lead.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="font-bold text-base font-serif text-forest-950">{lead.name}</h4>
                  <p className="text-xs text-forest-700 font-bold uppercase mt-0.5">{lead.role}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Coordinators Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {team.map((m, idx) => (
              <div key={idx} className="bg-[#FAF8F5] p-6 rounded-2xl text-center space-y-3 border border-cream-300 shadow-sm">
                <div className="w-20 h-20 rounded-full overflow-hidden mx-auto border-2 border-forest-600 bg-cream-100 shadow">
                  <img src={m.img} alt={m.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="font-bold text-base font-serif text-forest-950">{m.name}</h4>
                  <p className="text-xs text-forest-700 font-bold uppercase mt-0.5">{m.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ================= CONTACT SECTION ================= */}
        <section id="contact" className="py-20 bg-[#FAF8F5] border-t border-cream-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-forest-700 block">CONNECT</span>
              <h2 className="text-3xl sm:text-4xl font-bold font-serif text-forest-950">Contact Sezhiyam Foundation</h2>
              <p className="text-xs text-gray-600">Reach out for volunteer inquiries, educational aid requests, or partnership.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-cream-300 space-y-2 text-center">
                <i className="fas fa-phone text-2xl text-forest-700"></i>
                <h4 className="font-bold text-sm text-forest-950">Call Us</h4>
                <p className="text-xs text-gray-600">+91 63825 60775</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-cream-300 space-y-2 text-center">
                <i className="fas fa-envelope text-2xl text-forest-700"></i>
                <h4 className="font-bold text-sm text-forest-950">Email Us</h4>
                <p className="text-xs text-gray-600">sezhiyamfoundation@gmail.com</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-cream-300 space-y-2 text-center">
                <i className="fas fa-location-dot text-2xl text-forest-700"></i>
                <h4 className="font-bold text-sm text-forest-950">Headquarters</h4>
                <p className="text-xs text-gray-600">Chennai & Tambaram, Tamil Nadu, India</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer onNavigateAdmin={onNavigateAdmin} />
      <DonationModal isOpen={isDonationOpen} onClose={() => setIsDonationOpen(false)} />
    </div>
  );
}

