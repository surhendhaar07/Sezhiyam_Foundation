// Shared default state and API synchronization for Sezhiyam React Application
export const DEFAULT_PROJECTS = [
  {
    cover: 'images/uploads/impact-07.jpg',
    title: 'Clean...',
    fullTitle: 'Clean Drinking Water Initiative',
    category: 'Health',
    date: '15 Sept 2025',
    status: 'Ongoing',
    beneficiaries: '3,500',
    fundsUsed: '₹3,80,000',
    isLive: true
  },
  {
    cover: 'images/uploads/impact-09.png',
    title: 'Free...',
    fullTitle: 'Free Healthcare & Medicine Camp',
    category: 'Health',
    date: '10 Aug 2025',
    status: 'Completed',
    beneficiaries: '800',
    fundsUsed: '₹2,38,000',
    isLive: true
  },
  {
    cover: 'images/uploads/impact-02.png',
    title: 'Rural...',
    fullTitle: 'Rural School Children Stationery & Kit Drive',
    category: 'Education',
    date: '15 Jun 2025',
    status: 'Completed',
    beneficiaries: '500',
    fundsUsed: '₹3,85,000',
    isLive: true
  },
  {
    cover: 'images/uploads/impact-10.jpg',
    title: "Women's...",
    fullTitle: "Women's Skill & Livelihood Empowerment Workshop",
    category: 'Women Empowerment',
    date: '20 May 2025',
    status: 'Completed',
    beneficiaries: '150',
    fundsUsed: '₹1,72,000',
    isLive: true
  },
  {
    cover: 'images/uploads/impact-05.png',
    title: 'Kallikudi...',
    fullTitle: 'Kallikudi Village Community Transformation Drive',
    category: 'Community Development',
    date: '10 Jan 2025',
    status: 'Ongoing',
    beneficiaries: '1,200',
    fundsUsed: '₹3,20,000',
    isLive: true
  },
  {
    cover: 'images/uploads/impact-11.jpg',
    title: 'Chennai...',
    fullTitle: 'Chennai Cyclone & Flood Relief Mobilization',
    category: 'Disaster Relief',
    date: '5 Dec 2024',
    status: 'Completed',
    beneficiaries: '2,000',
    fundsUsed: '₹8,45,000',
    isLive: true
  }
];

export const DEFAULT_TEAM = [
  { name: 'Mr. JOBEL CREFLO', role: 'SECRETARY', img: 'images/uploads/team-jobel.jpg', badge: 'Core Leadership' },
  { name: 'Mr. SURHENDHAAR', role: 'TREASURER', img: 'images/uploads/team-surhendhaar.jpg', badge: 'Core Leadership' },
  { name: 'Mr. THINESHWAR.D', role: 'MANAGER', img: 'images/uploads/team-thineshwar.jpg', badge: 'Core Leadership' },
  { name: 'Mr. MANISH.M', role: 'STATE COORDINATOR', img: 'images/uploads/team-manish.jpg', badge: 'Core Leadership' },
  { name: 'Mr. JITESH.J', role: 'FUNDRAISING OFFICER', img: 'images/uploads/team-jitesh.jpg', badge: 'Core Leadership' },
  { name: 'Mr. VIMAL.RV', role: 'PROJECT DIRECTOR', img: 'images/uploads/team-vimal.jpg', badge: 'Core Leadership' }
];

export const DEFAULT_LEADERSHIP = [
  { name: 'Mr. RUBESWARAN ANBU', role: 'FOUNDER & MANAGING TRUSTEE', img: 'images/uploads/team-rubeswaran.jpg' },
  { name: 'Ms. PRIYADARSHINI ANBU', role: 'DIRECTOR', img: 'images/uploads/team-priyadarshini.jpg' }
];

export const DEFAULT_NALAM = [
  {
    title: 'NALAM 1.0 Diwali Special Welfare Initiative',
    badge: 'NALAM 1.0',
    location: 'Good Life Centre, Tambaram',
    status: 'Active',
    img: 'images/uploads/nalam-01.png',
    desc: 'Diwali special initiative in Tambaram supporting over 120 beneficiaries through comprehensive welfare distributions and joy-sharing activities.',
    doctors: '24 Doctors',
    screenings: '1,200 Screenings',
    items: ['Food', 'Ration Kits', 'Clothes', 'Slippers', 'Sweets', 'Crackers', 'Games']
  },
  {
    title: 'NALAM 2.0 Pongal Special Welfare Initiative',
    badge: 'NALAM 2.0',
    location: 'Sriperumbudur',
    status: 'Completed',
    img: 'images/uploads/nalam-02.png',
    desc: 'Pongal special community welfare initiative organized at Sriperumbudur where 40 families received full provision kits along with fresh food and community activities.',
    doctors: '18 Doctors',
    screenings: '850 Screenings',
    items: ['Rice', 'Wheat Flour', 'Cooking Oil', 'Dal', 'Rava', 'Sugarcane', 'Fresh Food', 'Community Activities']
  }
];

export const DEFAULT_LOCATIONS = [
  {
    number: '01',
    name: 'Tambaram & Chennai HQ',
    status: 'Primary Hub',
    desc: 'Registered Office, Volunteer coordination hub, Central supplies depot, and slum welfare projects.'
  },
  {
    number: '02',
    name: 'Kanchipuram & Tiruvallur',
    status: 'Field Operations',
    desc: 'Rural education drives, community water purification installations, and periodic medical screening camps.'
  },
  {
    number: '03',
    name: 'Madurai & Kallikudi',
    status: 'Active Extension',
    desc: 'Village environmental afforestation projects, student kits distribution, and livelihood support.'
  }
];

export const DEFAULT_NEWS = [
  {
    title: 'Sezhiyam Foundation Completes 15th Major Field Project in Chennai',
    category: 'Community Action',
    date: '10 Oct 2025',
    summary: 'Official release documenting milestone flood relief and student welfare distributions across Chennai metropolitan slums.'
  },
  {
    title: 'NALAM Fest 2025 Reaches Over 1,200 Beneficiaries Across Tamil Nadu',
    category: 'Health Wing',
    date: '15 Sept 2025',
    summary: 'Multi-specialty doctors join hands with Sezhiyam volunteers for comprehensive health screenings and medical distribution.'
  }
];

export async function fetchCollection(key, fallback) {
  try {
    const res = await fetch(`/api/content/${key}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.data && Array.isArray(data.data) && data.data.length > 0) {
        return data.data;
      }
    }
  } catch (e) {}

  try {
    const saved = localStorage.getItem(`sezhiyam_admin_${key}`);
    if (saved) return JSON.parse(saved);
  } catch (e) {}

  return fallback;
}

export async function saveCollectionData(key, list) {
  try {
    localStorage.setItem(`sezhiyam_admin_${key}`, JSON.stringify(list));
  } catch (e) {}

  try {
    await fetch(`/api/content/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: list })
    });
  } catch (e) {}
}

