// Shared default state and API synchronization for Sezhiyam React Application
// Helper to parse project date into epoch timestamp for descending sorting
export function parseProjectDate(dateStr) {
  if (!dateStr) return 0;
  if (typeof dateStr === 'number') return dateStr;
  const str = String(dateStr).trim();
  const dmyMatch = str.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if (dmyMatch) {
    return new Date(parseInt(dmyMatch[3], 10), parseInt(dmyMatch[2], 10) - 1, parseInt(dmyMatch[1], 10)).getTime();
  }
  const ymdMatch = str.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (ymdMatch) {
    return new Date(parseInt(ymdMatch[1], 10), parseInt(ymdMatch[2], 10) - 1, parseInt(ymdMatch[3], 10)).getTime();
  }
  const parsed = Date.parse(str);
  if (!isNaN(parsed)) return parsed;
  return 0;
}

export function sortProjectsDescending(list) {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => parseProjectDate(b.date) - parseProjectDate(a.date));
}

export const DEFAULT_PROJECTS = [
  {
    "title": "Youth Day Conference",
    "fullTitle": "International Youth Day Conference",
    "cover": "projects/international-youth-day-conference/images/impact-15.png",
    "photos": [
      "projects/international-youth-day-conference/images/impact-15.png"
    ],
    "category": "Education",
    "date": "12/08/2026",
    "status": "Completed",
    "beneficiaries": "800",
    "fundsUsed": "₹1,50,000",
    "district": "Sriperumbudur",
    "city": "Sriperumbudur",
    "desc": "In association with Sri Sairam Engineering College, youth leadership and social change conference.",
    "isLive": true
  },
  {
    "title": "Orphanage Care",
    "fullTitle": "Orphanage Care Day & Celebration",
    "cover": "projects/orphanage-care-day-and-celebration/images/impact-14.png",
    "photos": [
      "projects/orphanage-care-day-and-celebration/images/impact-14.png"
    ],
    "category": "Community Development",
    "date": "09/07/2026",
    "status": "Completed",
    "beneficiaries": "120",
    "fundsUsed": "₹45,000",
    "district": "Chennai",
    "city": "Mannivakkam",
    "desc": "Dinner, cake, and a joyful day spent with the children at Good Life Center creating moments of warmth and togetherness.",
    "isLive": true
  },
  {
    "title": "Education - Farhaana",
    "fullTitle": "Education Support — B. Farhaana",
    "cover": "projects/education-support-b-farhaana/images/education-farhaana.png",
    "photos": [
      "projects/education-support-b-farhaana/images/education-farhaana.png"
    ],
    "category": "Education",
    "date": "24/05/2026",
    "status": "Completed",
    "beneficiaries": "1",
    "fundsUsed": "₹20,000",
    "district": "Namakkal",
    "city": "P. Velur",
    "desc": "Student B. Farhaana — ₹20,000 assistance towards Term-I school fees, school bag, and stationery kit for academic excellence.",
    "isLive": true
  },
  {
    "title": "Labour Day 2026",
    "fullTitle": "Annual Labour Day Food Relief",
    "cover": "projects/annual-labour-day-food-relief/images/impact-13.png",
    "photos": [
      "projects/annual-labour-day-food-relief/images/impact-13.png"
    ],
    "category": "Community Development",
    "date": "01/05/2026",
    "status": "Completed",
    "beneficiaries": "500",
    "fundsUsed": "₹65,000",
    "district": "Chennai",
    "city": "Tambaram & Sanatorium",
    "desc": "Distributed food packets, water bottles, biscuits, and juice to workers at Tambaram and Sanatorium.",
    "isLive": true
  },
  {
    "title": "Old Age Home Visit",
    "fullTitle": "Old Age Home Visit & Care Day",
    "cover": "projects/old-age-home-visit-and-care-day/images/impact-12.png",
    "photos": [
      "projects/old-age-home-visit-and-care-day/images/impact-12.png"
    ],
    "category": "Community Development",
    "date": "07/09/2025",
    "status": "Completed",
    "beneficiaries": "80",
    "fundsUsed": "₹40,000",
    "district": "Chennai",
    "city": "Mudichur",
    "desc": "Akshaya Trust — Warm breakfast, health checkups, and a joyful day spent with elders creating cherished togetherness.",
    "isLive": true
  },
  {
    "title": "Menstrual Health",
    "fullTitle": "Menstrual Health and Hygiene Awareness Program",
    "cover": "projects/menstrual-health-and-hygiene-awareness-program/images/impact-11.jpg",
    "photos": [
      "projects/menstrual-health-and-hygiene-awareness-program/images/impact-11.jpg"
    ],
    "category": "Health",
    "date": "23/06/2025",
    "status": "Completed",
    "beneficiaries": "200",
    "fundsUsed": "₹80,000",
    "district": "Chengalpattu",
    "city": "Sembakkam",
    "desc": "Women’s Empowerment Wing Nangai — 200 organic sanitary pads sponsored by Mahinsure Pvt. Ltd. at Boaz Public School.",
    "isLive": true
  },
  {
    "title": "Education - Merlin",
    "fullTitle": "Education Support — Merlin",
    "cover": "projects/education-support-merlin/images/education-merlin.png",
    "photos": [
      "projects/education-support-merlin/images/education-merlin.png"
    ],
    "category": "Education",
    "date": "14/06/2025",
    "status": "Completed",
    "beneficiaries": "1",
    "fundsUsed": "₹35,000",
    "district": "Nagapattinam",
    "city": "Velankanni",
    "desc": "Student Merlin — 11th Standard school fees assistance, school supplies, and uniform support at Our Lady of Health Higher Secondary School.",
    "isLive": true
  },
  {
    "title": "Labour Day Drive",
    "fullTitle": "Labour Day Workers Care Drive",
    "cover": "projects/labour-day-workers-care-drive/images/impact-10.jpg",
    "photos": [
      "projects/labour-day-workers-care-drive/images/impact-10.jpg"
    ],
    "category": "Community Development",
    "date": "01/05/2025",
    "status": "Completed",
    "beneficiaries": "450",
    "fundsUsed": "₹55,000",
    "district": "Chennai",
    "city": "Tambaram & Sanatorium",
    "desc": "Distributed food packets, water bottles, biscuits, and juice to sanitation and transit workers at Tambaram and Sanatorium.",
    "isLive": true
  },
  {
    "title": "Transit Food Drive",
    "fullTitle": "Suburban Transit Food Relief Drive",
    "cover": "projects/suburban-transit-food-relief-drive/images/impact-09.png",
    "photos": [
      "projects/suburban-transit-food-relief-drive/images/impact-09.png"
    ],
    "category": "Community Development",
    "date": "16/02/2025",
    "status": "Completed",
    "beneficiaries": "600",
    "fundsUsed": "₹60,000",
    "district": "Chennai",
    "city": "Tambaram, Sanatorium & Chrompet",
    "desc": "Freshly prepared meal packets, idly sets, and water bottles distributed across Tambaram, Sanatorium, and Chrompet transit points.",
    "isLive": true
  },
  {
    "title": "Pongal Celebration",
    "fullTitle": "Pongal Community Welfare & Ration Drive",
    "cover": "projects/pongal-community-welfare-and-ration-drive/images/impact-08.png",
    "photos": [
      "projects/pongal-community-welfare-and-ration-drive/images/impact-08.png"
    ],
    "category": "Community Development",
    "date": "11/01/2025",
    "status": "Completed",
    "beneficiaries": "350",
    "fundsUsed": "₹95,000",
    "district": "Chengalpattu",
    "city": "Puligundram",
    "desc": "Pongal special welfare kits, provisions, and traditional sugarcane distribution for rural families in Puligundram.",
    "isLive": true
  },
  {
    "title": "Pre-New Year Drive",
    "fullTitle": "Pre-New Year Celebration & Warmth Drive",
    "cover": "projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg",
    "photos": [
      "projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg"
    ],
    "category": "Community Development",
    "date": "28/12/2024",
    "status": "Completed",
    "beneficiaries": "150",
    "fundsUsed": "₹65,000",
    "district": "Kanchipuram",
    "city": "Kaliyanoor",
    "desc": "New dresses, bed sheets, rice, and essentials bringing smiles and hope for the year ahead at St. Francis Orphanage.",
    "isLive": true
  },
  {
    "title": "Diwali Celebration",
    "fullTitle": "Diwali Celebration & Slum Welfare Drive",
    "cover": "projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png",
    "photos": [
      "projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png"
    ],
    "category": "Community Development",
    "date": "31/10/2024",
    "status": "Completed",
    "beneficiaries": "500",
    "fundsUsed": "₹1,20,000",
    "district": "Chennai",
    "city": "Pallavaram Slums",
    "desc": "In partnership with Seyal Foundation, celebrated Diwali with residents of Pallavaram Slums distributing essential supplies and sweets.",
    "isLive": true
  },
  {
    "title": "Fizz Youth Event",
    "fullTitle": "Fizz Event with Rotaract Club",
    "cover": "projects/fizz-event-with-rotaract-club/images/impact-03.jpg",
    "photos": [
      "projects/fizz-event-with-rotaract-club/images/impact-03.jpg"
    ],
    "category": "Education",
    "date": "22/09/2024",
    "status": "Completed",
    "beneficiaries": "300",
    "fundsUsed": "₹50,000",
    "district": "Chennai",
    "city": "Nungambakkam",
    "desc": "Youth educational awareness drive in collaboration with Rotaract Club of Madras at Good Shepherd School.",
    "isLive": true
  },
  {
    "title": "Roadside Food Drive",
    "fullTitle": "Roadside Food Drive & Direct Relief",
    "cover": "projects/roadside-food-drive-and-direct-relief/images/impact-02.png",
    "photos": [
      "projects/roadside-food-drive-and-direct-relief/images/impact-02.png"
    ],
    "category": "Community Development",
    "date": "14/09/2024",
    "duration": "1 day",
    "status": "Completed",
    "beneficiaries": "100",
    "fundsReceived": "₹2,318",
    "fundsUsed": "₹2,280",
    "fundsUtilized": "98%",
    "district": "Chennai",
    "city": "Tambaram",
    "desc": "The Food Distribution for Homeless People initiative was conducted under Makkalil Oruvan Foundation (MOF), the former name of Sezhiyam Foundation, on 14 September 2024.\n\nThe initiative focused on providing meals to homeless individuals living on the roadside. The foundation's team worked together to arrange and distribute 40 food packets and 48 half-litre water bottles, demonstrating compassion, respect, and social responsibility.\n\nThe event was made possible through contributions from donors and the efforts of volunteers. According to the financial records, the event received ₹2,318 in donations and incurred total expenses of ₹2,280, leaving a remaining balance of ₹38.\n\nThis initiative represents the foundation's continued commitment to serving underprivileged communities and creating meaningful social impact.",
    "isLive": true
  },
  {
    "title": "Essentials Drive",
    "fullTitle": "Distribution of Essentials to Families",
    "cover": "projects/distribution-of-essentials-to-families/images/impact-04.jpg",
    "photos": [
      "projects/distribution-of-essentials-to-families/images/impact-04.jpg"
    ],
    "category": "Community Development",
    "date": "05/08/2024",
    "status": "Completed",
    "beneficiaries": "250",
    "fundsUsed": "₹75,000",
    "district": "Kanchipuram",
    "city": "Thiruvenkaranai",
    "desc": "Vital groceries, rice, wheat flour, rava, and cooking oil distributed to village families in Thiruvenkaranai.",
    "isLive": true
  },
  {
    "title": "Orphanage Visit",
    "fullTitle": "Orphanage Visit & Special Dinner",
    "cover": "projects/orphanage-visit-and-special-dinner/images/impact-01.png",
    "photos": [
      "projects/orphanage-visit-and-special-dinner/images/impact-01.png"
    ],
    "category": "Community Development",
    "date": "04/08/2024",
    "status": "Completed",
    "beneficiaries": "120",
    "fundsUsed": "₹35,000",
    "district": "Chennai",
    "city": "Mannivakkam",
    "desc": "Special dinner and recreational engagement bringing joy and warmth to children at Good Life Centre Orphanage, Mannivakkam.",
    "isLive": true
  }
];


export const DEFAULT_TEAM = [
  {
    name: 'Mr.Rubeswaran A',
    role: 'Founder & Chairman',
    img: 'images/uploads/team-rubeswaran.jpg',
    badge: 'Founder & Chairman',
    bio: "As Founder & Chairman of Sezhiyam Foundation, Mr. Rubeswaran A drives the organization's overarching vision, core humanitarian principles, and strategic ground welfare initiatives across Tamil Nadu. Dedicated to transparent community empowerment, he leads grassroots programs with uncompromising integrity and devotion."
  },
  {
    name: 'Ms.Priyadharshini A',
    role: 'Managing Director',
    img: 'images/uploads/team-priyadarshini.jpg',
    badge: 'Managing Director',
    bio: "As Managing Director, Ms. Priyadharshini A guides organizational governance, community partnerships, and flagship programs like NALAM Fest. Her leadership ensures every initiative fosters dignity, sustainable livelihoods, and measurable health support for underserved families."
  },
  {
    name: 'Mr.Thineshwar',
    role: 'Manager',
    img: 'images/uploads/team-thineshwar.jpg',
    badge: 'Manager',
    bio: "The Manager oversees day-to-day activities, coordinates volunteers, and supports the execution of community projects. Their focus is on ensuring that every initiative is organized, practical, and meaningful to its beneficiaries."
  },
  {
    name: 'Mr.Surhendhaar V',
    role: 'Treasurer',
    img: 'images/uploads/team-surhendhaar.jpg',
    badge: 'Treasurer',
    bio: "As Treasurer, Mr. Surhendhaar V stewards the foundation's financial governance, budget compliance, and complete donor transparency. He ensures every single rupee contributed directly empowers verified beneficiaries with strict accounting accountability."
  },
  {
    name: 'Mr.jobel Creflo C',
    role: 'Secretary',
    img: 'images/uploads/team-jobel.jpg',
    badge: 'Secretary',
    bio: "As Secretary, Mr. Jobel Creflo C manages institutional records, legal documentation, and official correspondence. He coordinates communication across partner organizations, volunteers, and public institutions to maintain seamless operational efficiency."
  },
  {
    name: 'Manish Kumar',
    role: 'Advisor',
    img: 'images/uploads/team-manish.jpg',
    badge: 'Advisor',
    bio: "As Advisor, Manish Kumar brings strategic counsel, youth mobilization expertise, and community welfare guidance. He assists the core leadership in expanding outreach programs and forging impactful social collaborations across regions."
  },
  {
    name: 'Mr.Jitesh J',
    role: 'Fundraiser',
    img: 'images/uploads/team-jitesh.jpg',
    badge: 'Fundraiser',
    bio: "As Fundraiser, Mr. Jitesh J leads resource mobilization, donor relations, and campaign outreach. He connects philanthropic contributors with grassroots community causes, ensuring continuous funding for emergency drives and welfare distributions."
  },
  {
    name: 'Mr.Vimal R V',
    role: 'Project Director',
    img: 'images/uploads/team-vimal.jpg',
    badge: 'Project Director',
    bio: "As Project Director, Mr. Vimal R V leads field drives, logistics deployment, and direct on-ground distribution. He supervises volunteer operations during relief missions, ensuring compassionate and prompt aid delivery to target communities."
  }
];

export const DEFAULT_NALAM = [
  {
    title: 'NALAM 1.0 Diwali Special Welfare Initiative',
    fullTitle: 'NALAM 1.0 Diwali Special Welfare Initiative',
    badge: 'NALAM 1.0',
    category: 'Community Welfare',
    location: 'Good Life Centre, Tambaram',
    district: 'Chennai',
    city: 'Tambaram',
    date: '18/10/2025',
    duration: '1 day',
    beneficiaries: '1,200',
    status: 'Completed',
    img: 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
    cover: 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
    photos: [
      'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
      'projects/distribution-of-essentials-to-families/images/impact-04.jpg',
      'projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png'
    ],
    fundsReceived: '₹85,000',
    fundsUsed: '₹82,500',
    fundsUtilized: '97%',
    desc: "The NALAM 1.0 Diwali Special Welfare Initiative was organized at Good Life Centre, Tambaram, bringing festive joy, essential provisions, and community nourishment to 1,200+ individuals.\n\nThe foundation's field volunteers distributed full ration packages, newly tailored festive clothes, slippers, sweets, and celebratory items to underprivileged families, homeless residents, and elders.\n\nEvery rupee contributed by donors directly empowered beneficiaries, leaving complete financial transparency and verified community impact across Tambaram.",
    screenings: '1,200+ Beneficiaries',
    items: ['Food', 'Ration Kits', 'Clothes', 'Slippers', 'Sweets', 'Crackers', 'Games']
  },
  {
    title: 'NALAM 2.0 Pongal Special Welfare Initiative',
    fullTitle: 'NALAM 2.0 Pongal Special Welfare Initiative',
    badge: 'NALAM 2.0',
    category: 'Community Welfare',
    location: 'Sriperumbudur',
    district: 'Sriperumbudur',
    city: 'Sriperumbudur Town',
    date: '14/01/2026',
    duration: '1 day',
    beneficiaries: '850',
    status: 'Completed',
    img: 'projects/nalam-2-0-pongal-special-welfare-initiative/images/nalam-02.png',
    cover: 'projects/nalam-2-0-pongal-special-welfare-initiative/images/nalam-02.png',
    photos: [
      'projects/nalam-2-0-pongal-special-welfare-initiative/images/nalam-02.png',
      'projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg',
      'projects/pongal-community-welfare-and-ration-drive/images/impact-08.png'
    ],
    fundsReceived: '₹95,000',
    fundsUsed: '₹92,800',
    fundsUtilized: '98%',
    desc: "The NALAM 2.0 Pongal Special Welfare Initiative was conducted in Sriperumbudur supporting 40 underserved families with comprehensive harvest celebration kits, fresh cooked meals, and traditional festivities.\n\nEach verified family received high-quality raw provisions including rice, wheat flour, cold-pressed cooking oil, lentils, rava, and harvest sugarcane along with festive community recreation.\n\nThe drive was made possible through dedicated local contributions, youth volunteers, and transparent grassroots financial deployment.",
    screenings: '850+ Beneficiaries',
    items: ['Rice', 'Wheat Flour', 'Cooking Oil', 'Dal', 'Rava', 'Sugarcane', 'Fresh Food', 'Community Activities']
  }
];

export const DEFAULT_LOCATIONS = [
  {
    id: 'chennai',
    number: '01',
    name: 'Chennai Region',
    tag: 'Chennai Metropolitan Area',
    status: 'Primary Hub',
    initiativesCount: '7+ Documented Drives',
    localities: 'Mannivakkam, Tambaram, Nungambakkam, Pallavaram Slums, Sanatorium, Chrompet, Sembakkam',
    left: 87.6,
    top: 13.0,
    labelPos: 'top',
    desc: 'Registered Office, volunteer coordination hub, transit food drives, and slum welfare projects.',
    activities: [
      {
        title: 'Orphanage Visit & Dinner',
        location: 'Good Life Centre Orphanage, Mannivakkam',
        date: '04/08/2024',
        desc: 'Special dinner and recreational engagement bringing joy and warmth to children.',
        img: 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
      },
      {
        title: 'Roadside Food Drive',
        location: 'Tambaram',
        date: '14/09/2024',
        desc: 'Freshly prepared meals and comfort provided to those living on the streets.',
        img: 'projects/roadside-food-drive-and-direct-relief/images/impact-02.png',
      },
      {
        title: 'Fizz Event with Rotaract Club',
        location: 'Good Shepherd School, Nungambakkam',
        date: '22/09/2024',
        desc: 'Youth educational awareness drive in collaboration with Rotaract Club of Madras.',
        img: 'projects/fizz-event-with-rotaract-club/images/impact-03.jpg',
      },
      {
        title: 'Diwali Celebration & Relief',
        location: 'Pallavaram Slums',
        date: '31/10/2024',
        desc: 'Festive supplies distribution in partnership with Seyal Foundation and emergency disaster support.',
        img: 'projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png',
      },
      {
        title: 'Suburban Food Relief Drive',
        location: 'Tambaram, Sanatorium & Chrompet',
        date: '16/02/2025',
        desc: 'Freshly prepared idly packs and water bottles distributed across transit points.',
        img: 'projects/suburban-transit-food-relief-drive/images/impact-09.png',
      },
      {
        title: 'Labour Day Care Drive',
        location: 'Tambaram & Sanatorium',
        date: '01/05/2025',
        desc: 'Food packets, biscuits, juice, and water bottles distributed to dedicated workers.',
        img: 'projects/labour-day-workers-care-drive/images/impact-10.jpg',
      },
      {
        title: 'Nangai Menstrual Hygiene Program',
        location: 'Boaz Public School, Sembakkam',
        date: '23/06/2025',
        desc: 'Menstrual health awareness session with 200 organic sanitary pads sponsored by Mahinsure.',
        img: 'projects/menstrual-health-and-hygiene-awareness-program/images/impact-11.jpg',
      },
      {
        title: 'Old Age Home Visit',
        location: 'Akshaya Trust',
        date: '07/09/2025',
        desc: 'Warm breakfast and a joyful day spent with elders, creating cherished togetherness.',
        img: 'projects/old-age-home-visit-and-care-day/images/impact-12.png',
      },
    ],
  },
  {
    id: 'sriperumbudur',
    number: '02',
    name: 'Sriperumbudur',
    tag: 'Industrial & Educational Corridor',
    status: 'Field Operations',
    initiativesCount: '2 Documented Initiatives',
    localities: 'Sriperumbudur & Sri Sairam Engineering College',
    left: 81.3,
    top: 14.9,
    labelPos: 'top-left',
    desc: 'Pongal welfare drives for 40 families, and youth empowerment conferences.',
    activities: [
      {
        title: 'NALAM 2.0 — Pongal Special Welfare Initiative',
        location: 'Sriperumbudur',
        date: 'Pongal Initiative',
        desc: '40 families received full provision kits (rice, wheat flour, cooking oil, dal, rava, sugarcane), fresh food, and community activities.',
        img: 'projects/nalam-2-0-pongal-special-welfare-initiative/images/nalam-02.png',
      },
      {
        title: 'International Youth Day Conference',
        location: 'Isaac Newton Hall, Sri Sairam Engineering College',
        date: '12/08/2026',
        desc: 'Youth leadership and social change conference organized in association with Sri Sairam Engineering College.',
        img: 'projects/annual-labour-day-food-relief/images/impact-13.png',
      },
    ],
  },
  {
    id: 'kanchipuram',
    number: '03',
    name: 'Kanchipuram Region',
    tag: 'Kanchipuram District',
    status: 'Field Operations',
    initiativesCount: '3 Documented Drives',
    localities: 'Thiruvenkaranai, Thenambakkam Village, Kaliyanoor',
    left: 76.8,
    top: 17.1,
    labelPos: 'bottom-left',
    desc: 'Rural education drives, village grocery distributions, and NALAM 1.0 Diwali community fest.',
    activities: [
      {
        title: 'Distribution of Essentials',
        location: 'Thiruvenkaranai, Kanchipuram District',
        date: '05/08/2024',
        desc: 'Vital groceries, rice, wheat flour, rava, and cooking oil distributed to village families.',
        img: 'projects/distribution-of-essentials-to-families/images/impact-04.jpg',
      },
      {
        title: 'NALAM 1.0 — Diwali Special Welfare Initiative',
        location: 'Thenambakkam Village, Kanchipuram District',
        date: '18/10/2025',
        desc: 'Diwali welfare initiative: food, ration kits, clothes, slippers, sweets, crackers, and games for village families.',
        img: 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
      },
      {
        title: 'Pre-New Year Celebration',
        location: 'St. Francis Orphanage, Kaliyanoor',
        date: '28/12/2024',
        desc: 'New dresses, bed sheets, rice, and essentials bringing smiles and hope for the year ahead.',
        img: 'projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg',
      },
    ],
  },
  {
    id: 'chengalpattu',
    number: '04',
    name: 'Chengalpattu Region',
    tag: 'Chengalpattu District',
    status: 'Community Outreach',
    initiativesCount: '1 Documented Initiative',
    localities: 'Irular Community at Puligundram',
    left: 82.1,
    top: 19.5,
    labelPos: 'bottom-right',
    desc: 'Support for tribal and underserved communities with festive food and livelihood tools.',
    activities: [
      {
        title: 'NALAM Pongal Celebration',
        location: 'Irular Community, Puligundram, Chengalpattu',
        date: '11/01/2025',
        desc: 'Celebrated Pongal with Irular community in collaboration with Seyal Foundation with festive meals and broomstick machine support.',
        img: 'projects/pongal-community-welfare-and-ration-drive/images/impact-08.png',
      },
    ],
  },
  {
    id: 'namakkal',
    number: '05',
    name: 'Namakkal',
    tag: 'Central Western Tamil Nadu',
    status: 'Educational Aid',
    initiativesCount: '1 Documented Initiative',
    localities: 'P. Velur (Kongu Matric Higher Secondary School)',
    left: 47.7,
    top: 43.5,
    labelPos: 'left',
    desc: 'Grassroots student fee sponsorships and complete stationery kits.',
    activities: [
      {
        title: 'Education Support — B. Farhaana',
        location: 'Kongu Matric School, P. Velur',
        date: '24/05/2026',
        desc: '₹20,000 Term-I fee assistance, school bag, and complete stationery items for student B. Farhaana.',
        img: 'projects/education-support-b-farhaana/images/education-farhaana.png',
      },
    ],
  },
  {
    id: 'nagapattinam',
    number: '06',
    name: 'Nagapattinam',
    tag: 'Coastal Tamil Nadu',
    status: 'Educational Aid',
    initiativesCount: '1 Documented Initiative',
    localities: 'Velankanni (Our Lady of Health Higher Secondary School)',
    left: 79.4,
    top: 50.9,
    labelPos: 'left',
    desc: 'School fees, uniform, and higher secondary educational empowerment.',
    activities: [
      {
        title: 'Education Support — Merlin',
        location: 'Our Lady of Health School, Velankanni',
        date: '14/06/2025',
        desc: 'Assistance towards 11th Standard school fees, school supplies, and uniform aid for student Merlin.',
        img: 'projects/education-support-merlin/images/education-merlin.png',
      },
    ],
  },
  {
    id: 'madurai',
    number: '07',
    name: 'Madurai & Kallikudi',
    tag: 'Southern Tamil Nadu',
    status: 'Active Extension',
    initiativesCount: '1 Documented Initiative',
    localities: 'Kallikudi Village & Tirumangalam',
    left: 48.0,
    top: 68.0,
    labelPos: 'bottom',
    desc: 'Village environmental transformation, community afforestation, and student kits.',
    activities: [
      {
        title: 'Kallikudi Village Community Transformation Drive',
        location: 'Kallikudi Village, Madurai District',
        date: '10 Jan 2025',
        desc: 'Village environmental afforestation, tree plantation, student kit distribution, and community welfare.',
        img: 'projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png',
      },
    ],
  },
];

export const DEFAULT_NEWS = [
  {
    title: 'Sezhiyam Foundation Upcoming Community Welfare Drive',
    category: 'Upcoming Drive',
    date: '10 Oct 2025',
    location: 'Chennai, Tamil Nadu',
    img: 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
    summary: 'Upcoming field initiative delivering food relief kits and student welfare support to underserved families.'
  },
  {
    title: 'NALAM Fest Medical & Health Outreach Camp',
    category: 'Health Wing',
    date: '15 Sept 2025',
    location: 'Sriperumbudur, Tamil Nadu',
    img: 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
    summary: 'Multi-specialty doctors and Sezhiyam volunteers coming together for free health screenings and medical support.'
  }
];

export const DEFAULT_PARTNERS = [];

export const DEFAULT_SECTIONS = [
  { id: 'hero', name: 'Hero / Landing Screen', navLabel: 'Home', href: '#hero', visible: true, showInNav: true, description: 'Hero banner with title, tagline, donation button & trust markers' },
  { id: 'stats', name: 'Impact Numbers Strip', navLabel: '', href: '', visible: true, showInNav: false, description: '5 verified impact metric cards (Beneficiaries, Funds, Projects, etc.)' },
  { id: 'partners', name: 'Our Partners', navLabel: '', href: '#partners', visible: true, showInNav: false, description: 'Partner logo strip scrolling left-to-right above About Us (stays still if all logos fit)' },
  { id: 'about', name: 'About Us', navLabel: 'About', href: '#about', visible: true, showInNav: true, description: 'Editorial story, values checklist, and community photography' },
  { id: 'pillars', name: 'Core Pillars & Mission', navLabel: '', href: '', visible: true, showInNav: false, description: 'Direct Action, Radical Transparency, Sustainable Impact' },
  { id: 'reach', name: 'Statewide Presence (Map)', navLabel: 'Where We Work', href: '#reach', visible: true, showInNav: true, description: 'Interactive Tamil Nadu SVG map with live pins & district activities' },
  { id: 'timeline', name: 'Chronological Timeline (Page)', navLabel: 'Timeline', href: '#timeline', visible: true, showInNav: true, description: 'Dedicated standalone page showcasing verified milestones from 2024 to 2026' },
  { id: 'impact', name: 'Journey & Impact Showcase', navLabel: 'Journey & Impact', href: '#impact', visible: true, showInNav: true, description: 'Dominant featured story + supporting cards with photo lightboxes' },
  { id: 'gallery', name: 'Our Projects Page', navLabel: 'Our Projects', href: 'projects.html', visible: true, showInNav: true, isExternal: true, description: 'Link to official standalone projects page' },
  { id: 'wings', name: 'Strategic Wings', navLabel: 'Wings', href: '#wings', visible: true, showInNav: true, description: 'Health Wing, Education Wing, Welfare Wing, Environment Wing' },
  { id: 'team', name: 'Team & Leadership', navLabel: 'Team', href: '#team', visible: true, showInNav: true, description: 'Core leadership trustees & state management team' },
  { id: 'nalam', name: 'Project NALAM Fest', navLabel: 'NALAM', href: '#nalam', visible: true, showInNav: true, description: 'Festive community welfare drives (NALAM 1.0 & 2.0)' },
  { id: 'volunteer', name: 'Join Our Mission (Volunteer)', navLabel: 'Volunteer', href: '#get-involved', visible: true, showInNav: true, description: 'Volunteer Squad, CSR Partnership, Monthly Giving, In-Kind Support' },
  { id: 'contact', name: 'Contact & Transparency', navLabel: 'Contact', href: '#contact', visible: true, showInNav: true, description: 'Bank transfer details, 80G tax exemption, contact form & address' }
];

export const DEFAULT_SITE_CONTENT = {
  hero: {
    welcomeBadge: 'WELCOME TO SEZHIYAM FOUNDATION',
    headlinePart1: 'Shaping Tamil Nadu with',
    headlineHighlight: 'Heart',
    headlinePart2: '& Purpose',
    tagline: 'Together, We Can Create a Better Tomorrow',
    primaryBtnText: 'Donate Now',
    secondaryBtnText: 'Explore Our Work',
    secondaryBtnLink: '#about',
    trustMarkers: ['✓ Registered NGO', '✓ Transparent Financials'],
    bgImage: '/images/uploads/hero-bg.jpg'
  },
  stats: {
    metric1: { icon: 'far fa-heart', number: '2024', label: 'ESTABLISHED YEAR' },
    metric2: { icon: 'fas fa-users', number: '5,000+', label: 'BENEFICIARIES REACHED', autoSync: true },
    metric3: { icon: 'fas fa-indian-rupee-sign', number: '₹2,00,000+', label: 'FUNDS MOBILIZED', autoSync: true },
    metric4: { icon: 'fas fa-building-ngo', number: '20+', label: 'PROJECTS COMPLETED', autoSync: true },
    metric5: { icon: 'fas fa-people-carry-box', number: '80', label: 'ACTIVE VOLUNTEERS' }
  },
  about: {
    tag: 'About Us',
    badge: '2+ Years',
    titlePart1: 'Building a Better Future Through',
    titleHighlight: 'Compassion',
    paragraphs: [
      'Sezhiyam Foundation is a social service organization dedicated to uplifting underserved communities and creating opportunities for a better tomorrow. What began as Makkalil Oruvan Foundation continues its journey as Sezhiyam Foundation, carrying forward the same commitment to compassion, service, and meaningful change.',
      'Through community welfare initiatives, educational support, health-related activities, livelihood development, and youth participation, we strive to address real community needs with care and responsibility. We believe that even a small act of kindness can create a lasting difference when people come together for a common purpose.',
      'Our mission is not just to provide immediate support, but to encourage self-reliance, strengthen communities, and create sustainable positive change.'
    ],
    pillars: [
      'Community Empowerment',
      'Education for All',
      'Health and Well-being',
      'Sustainable Livelihoods',
      'Youth Volunteering'
    ],
    mainImage: '/images/uploads/about-volunteers.png',
    accentImage: '/images/uploads/about-moment.jpg',
    ctaText: 'Learn More About Us',
    ctaLink: '#reach',
    sopPdf: '/documents/Sezhiyam_Foundation_SOP.pdf',
    sopPdfName: 'Sezhiyam_Foundation_SOP.pdf',
    sopPdfSize: '168 KB',
    sopPdfDate: '28 Dec 2026'
  },
  pillars: {
    visionTitle: 'Our Vision',
    visionText: 'A just and equitable society where every individual has access to education, healthcare, and the opportunity to lead a life of dignity.',
    missionTitle: 'Our Mission',
    missionText: 'To empower underprivileged communities through sustainable programs in education, health, livelihood, and compassionate community welfare.',
    badge: 'Guiding Principles',
    title: 'Ethical Pillars',
    subtitle: 'Core humanitarian values anchoring every field drive we undertake.',
    items: [
      {
        code: 'Pillar 01',
        title: 'Compassion',
        desc: 'Empathy in action for a stronger, more supportive society where every individual is treated with warmth and dignity.',
        icon: 'fas fa-heart',
        theme: 'gold'
      },
      {
        code: 'Pillar 02',
        title: 'Integrity',
        desc: 'Transparent and responsible ground-level initiatives with measurable impact, clear accounts, and verified outcomes.',
        icon: 'fas fa-shield-halved',
        theme: 'forest'
      },
      {
        code: 'Pillar 03',
        title: 'Inclusivity',
        desc: 'Equal opportunities and compassionate aid for all marginalized communities, leaving no vulnerable group behind.',
        icon: 'fas fa-users',
        theme: 'forest'
      }
    ]
  },
  wings: {
    badge: 'Organizational Wings',
    title: 'Four Wings, One Mission',
    subtitle: 'Focused organizational wings driving specialized humanitarian initiatives.',
    items: [
      {
        code: 'WING 01',
        name: 'Education Wing',
        desc: 'Providing term school fee aid, notebooks, stationery, and learning materials to underprivileged students.',
        icon: 'fas fa-graduation-cap',
        iconTheme: 'gold',
        inchargeName: 'SURYAKANT.K',
        inchargeRole: 'Wing Incharge',
        inchargeDept: 'Education Wing',
        inchargePhoto: 'images/uploads/wing-suryakant.jpg',
        fallbackIcon: 'fas fa-user-tie'
      },
      {
        code: 'WING 02',
        name: "Women's Empowerment",
        desc: 'Menstrual health hygiene programs, sanitary kit distribution, and vocational skill support for women.',
        icon: 'fas fa-venus font-bold',
        iconTheme: 'pink',
        inchargeName: 'KAVITHA.R',
        inchargeRole: 'Wing Incharge',
        inchargeDept: "Women's Empowerment",
        inchargePhoto: 'images/uploads/wing-kavitha.jpg',
        fallbackIcon: 'fas fa-user'
      },
      {
        code: 'WING 03',
        name: 'Medical & Health Wing',
        desc: 'NALAM welfare fests, free medical checkup camps, and essential health kit distribution.',
        icon: 'fas fa-heart-pulse',
        iconTheme: 'forest',
        inchargeName: 'Medical Team',
        inchargeRole: 'Operational Incharge',
        inchargeDept: 'Medical & Health Wing',
        inchargePhoto: '',
        fallbackIcon: 'fas fa-user-doctor'
      },
      {
        code: 'WING 04',
        name: 'Skill Development',
        desc: 'Environmental drives, youth skill training workshops, and practical career mentoring.',
        icon: 'fas fa-seedling',
        iconTheme: 'emerald',
        inchargeName: 'MANISH KUMAR.V',
        inchargeRole: 'Wing Incharge',
        inchargeDept: 'Skill Development',
        inchargePhoto: 'images/uploads/wing-manish-kumar.jpg',
        fallbackIcon: 'fas fa-user-gear'
      }
    ]
  },
  volunteer: {
    badge: 'Join Our Mission',
    title: '"YOUR TIME. YOUR SUPPORT. YOUR IMPACT."',
    tagline: 'Collaborate with Sezhiyam Foundation to expand ground welfare drives across Tamil Nadu.',
    cards: [
      {
        title: 'Volunteer Squad',
        desc: 'Join our field operations during healthcare camps, student drives, and food distributions.',
        icon: 'fas fa-hands-helping',
        actionText: 'Register as Volunteer'
      },
      {
        title: 'Corporate CSR',
        desc: 'Direct CSR partnerships with rigorous audit trails and on-the-ground impact documentation.',
        icon: 'fas fa-building',
        actionText: 'Partner with Us'
      },
      {
        title: 'Monthly Guardian',
        desc: 'Sponsor recurring monthly educational fees and nutrition for underprivileged children.',
        icon: 'fas fa-heart',
        actionText: 'Start Monthly Giving'
      },
      {
        title: 'In-Kind Provisions',
        desc: 'Contribute food grains, stationery kits, medical supplies, and clothes directly.',
        icon: 'fas fa-box-open',
        actionText: 'Contribute Goods'
      }
    ]
  },
  contact: {
    bankName: 'Canara Bank',
    accountName: 'SEZHIYAM FOUNDATION',
    accountNumber: '120038891583',
    ifsc: 'CNRB0016008',
    branch: 'Tambaram, Chennai',
    upiId: 'sezhiyamfoundation@upi',
    regNotice: 'Registered Non-Profit Organization under Indian Trusts Act, 1882. 80G & 12A Certified.',
    phone: '+91 97899 44383',
    email: 'sezhiyamfoundation@gmail.com',
    address: 'Chennai & Madurai Regional Wings, Tamil Nadu, India'
  }
};

export const DEFAULT_USERS = [
  {
    id: 'user_main_admin',
    name: 'Main Admin (Executive Director)',
    email: 'sezhiyamfoundation@gmail.com',
    password: 'sha256$033cacfb578c59cfd376f9c437d3b18dce454a6c19e0de0efb19e328c38fb34c',
    role: 'main_admin',
    roleTitle: 'Executive Director & Super Admin',
    isMainAdmin: true,
    createdAt: '2024-01-01',
    status: 'Active'
  },
  {
    id: 'user_ops_01',
    name: 'Kavin Kumar',
    email: 'kavin@sezhiyam.org',
    password: 'sha256$42cc40f2ebc5779d5de722c93b854206e51ef2af7144e3edb66b49499c357c97',
    role: 'staff',
    roleTitle: 'Field Operations Coordinator',
    isMainAdmin: false,
    createdAt: '2025-02-15',
    status: 'Active'
  },
  {
    id: 'user_ops_02',
    name: 'Priyadharshini S',
    email: 'priya@sezhiyam.org',
    password: 'sha256$e56a5b8dcfdc88b025cca931f37c9faa0f9241b69ead3d1f541fd88b60b58890',
    role: 'staff',
    roleTitle: 'Community Welfare Lead',
    isMainAdmin: false,
    createdAt: '2025-04-10',
    status: 'Active'
  }
];

export const DEFAULT_AUDIT_LOGS = [
  {
    id: 'log_01',
    timestamp: '2026-11-10T06:15:00.000Z',
    formattedTime: '10 Nov 2026, 06:15 AM',
    userEmail: 'kavin@sezhiyam.org',
    userName: 'Kavin Kumar',
    userRole: 'Field Operations Coordinator',
    actionType: 'create',
    targetCollection: 'projects',
    targetTitle: 'Suburban Transit Food Relief Drive',
    summary: 'Added new field project in Chennai (Tambaram) with ₹60,000 funds.',
    previousState: null,
    newState: {
      title: 'Transit Food Drive',
      fullTitle: 'Suburban Transit Food Relief Drive',
      category: 'Community Development',
      district: 'Chennai',
      city: 'Tambaram',
      fundsUsed: '₹60,000',
      beneficiaries: '600'
    },
    reverted: false
  },
  {
    id: 'log_02',
    timestamp: '2026-11-09T14:40:00.000Z',
    formattedTime: '09 Nov 2026, 02:40 PM',
    userEmail: 'priya@sezhiyam.org',
    userName: 'Priyadharshini S',
    userRole: 'Community Welfare Lead',
    actionType: 'update',
    targetCollection: 'nalam',
    targetTitle: 'NALAM 2.0 Mega Health Camp',
    summary: 'Updated beneficiaries count and medical screening partners.',
    previousState: {
      title: 'NALAM 2.0 Mega Health Camp',
      screenings: '1,200',
      doctors: '15'
    },
    newState: {
      title: 'NALAM 2.0 Mega Health Camp',
      screenings: '1,500',
      doctors: '18'
    },
    reverted: false
  }
];

export const initialData = {
  projects: DEFAULT_PROJECTS,
  team: DEFAULT_TEAM,
  nalam: DEFAULT_NALAM,
  locations: DEFAULT_LOCATIONS,
  partners: DEFAULT_PARTNERS,
  news: DEFAULT_NEWS,
  site_sections: DEFAULT_SECTIONS,
  site_content: DEFAULT_SITE_CONTENT,
  users: DEFAULT_USERS,
  audit_logs: DEFAULT_AUDIT_LOGS,
  enquiries: []
};

export async function fetchCollection(key, fallback) {
  try {
    const res = await fetch(`/api/content/${key}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.data !== undefined && data.data !== null) {
        let resolved = null;
        if (Array.isArray(fallback)) {
          // Trust any array from the server (including empty []) so deletions sync across all devices
          if (Array.isArray(data.data)) resolved = data.data;
        } else if (typeof fallback === 'object') {
          resolved = { ...fallback, ...data.data };
        } else {
          resolved = data.data;
        }

        if (resolved !== null) {
          // Keep BOTH per-collection localStorage and sezhiyam_store synced with the authoritative server copy
          try {
            localStorage.setItem(`sezhiyam_admin_${key}`, JSON.stringify(resolved));
            const existing = localStorage.getItem('sezhiyam_store');
            const fullStore = existing ? JSON.parse(existing) : { ...initialData };
            fullStore[key] = resolved;
            localStorage.setItem('sezhiyam_store', JSON.stringify(fullStore));
          } catch (e) {}
          return resolved;
        }
      }
    }
  } catch (e) {}

  try {
    const saved = localStorage.getItem(`sezhiyam_admin_${key}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(fallback) && Array.isArray(parsed)) return parsed;
      if (typeof fallback === 'object' && !Array.isArray(fallback)) return { ...fallback, ...parsed };
      return parsed;
    }
  } catch (e) {}

  return fallback;
}

export async function saveCollectionData(key, list) {
  try {
    localStorage.setItem(`sezhiyam_admin_${key}`, JSON.stringify(list));
    // Also keep sezhiyam_store synced so Home page reflects updates instantly
    const existing = localStorage.getItem('sezhiyam_store');
    const fullStore = existing ? JSON.parse(existing) : { ...initialData };
    fullStore[key] = list;
    localStorage.setItem('sezhiyam_store', JSON.stringify(fullStore));
    window.dispatchEvent(new Event('storage'));
  } catch (e) {}

  try {
    const res = await fetch(`/api/content/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: list })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(`[saveCollectionData] Remote save failed for "${key}" (${res.status}):`, errText);
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    console.warn(`[saveCollectionData] Remote save error for "${key}":`, e);
    return { ok: false, error: e.message };
  }
}

