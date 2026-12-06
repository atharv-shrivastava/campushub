import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  console.log('Seeding CampusHub database...');

  // Clean existing rows safely in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.moderationAction.deleteMany();
  await prisma.report.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.userBadge.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.karmaTransaction.deleteMany();
  await prisma.pollResponse.deleteMany();
  await prisma.poll.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.communityPostUpvote.deleteMany();
  await prisma.communityPost.deleteMany();
  await prisma.lostFoundClaim.deleteMany();
  await prisma.lostFoundPost.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.eventRegistration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.bookmark.deleteMany();
  await prisma.resourceFeedback.deleteMany();
  await prisma.academicResource.deleteMany();
  await prisma.clubMember.deleteMany();
  await prisma.clubProfile.deleteMany();
  await prisma.promotion.deleteMany();
  await prisma.businessSubscription.deleteMany();
  await prisma.businessProfile.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.academicDepartment.deleteMany();
  await prisma.college.deleteMany();
  await prisma.user.deleteMany();

  // 1. Colleges, Departments & Subjects
  const lnct = await prisma.college.create({
    data: {
      name: 'Lakshmi Narain College of Technology',
      shortName: 'LNCT',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      domain: 'lnct.ac.in',
      accentColor: '#0E9F87',
      departments: {
        create: [
          {
            code: 'CSE',
            name: 'Computer Science & Engineering',
            subjects: {
              create: [
                { code: 'CS-301', name: 'Data Structures & Algorithms', year: 2, semester: 3 },
                { code: 'CS-401', name: 'Computer Organization & Architecture', year: 2, semester: 4 },
                { code: 'CS-402', name: 'Analysis & Design of Algorithms', year: 2, semester: 4 },
                { code: 'CS-403', name: 'Software Engineering', year: 2, semester: 4 },
                { code: 'CS-404', name: 'Database Management Systems', year: 2, semester: 4 },
                { code: 'CS-405', name: 'Operating Systems', year: 2, semester: 4 },
                { code: 'CS-501', name: 'Theory of Computation', year: 3, semester: 5 },
              ],
            },
          },
          {
            code: 'ECE',
            name: 'Electronics & Communication',
            subjects: {
              create: [
                { code: 'EC-401', name: 'Analog & Digital Communication', year: 2, semester: 4 },
                { code: 'EC-402', name: 'Microprocessors & Controllers', year: 2, semester: 4 },
              ],
            },
          },
          {
            code: 'ME',
            name: 'Mechanical Engineering',
            subjects: {
              create: [{ code: 'ME-401', name: 'Fluid Mechanics', year: 2, semester: 4 }],
            },
          },
        ],
      },
    },
    include: { departments: { include: { subjects: true } } },
  });

  const manit = await prisma.college.create({
    data: {
      name: 'Maulana Azad National Institute of Technology',
      shortName: 'MANIT',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      domain: 'manit.ac.in',
      accentColor: '#F05D43',
      departments: {
        create: [
          {
            code: 'CSE',
            name: 'Computer Science & Engineering',
            subjects: {
              create: [{ code: 'CSE-221', name: 'Discrete Mathematics', year: 2, semester: 4 }],
            },
          },
          {
            code: 'ECE',
            name: 'Electronics & Communication',
            subjects: {
              create: [
                { code: 'ECE-301', name: 'Digital Signal Processing', year: 3, semester: 5 },
                { code: 'ECE-302', name: 'VLSI Design Fundamentals', year: 3, semester: 5 },
              ],
            },
          },
        ],
      },
    },
    include: { departments: { include: { subjects: true } } },
  });

  await prisma.college.create({
    data: {
      name: 'Institute of Engineering & Technology (DAVV)',
      shortName: 'IET DAVV',
      city: 'Indore',
      state: 'Madhya Pradesh',
      domain: 'ietdavv.edu.in',
      accentColor: '#4F46E5',
      departments: {
        create: [
          {
            code: 'CSE',
            name: 'Computer Science & Engineering',
            subjects: {
              create: [{ code: 'IT-401', name: 'Computer Networks', year: 2, semester: 4 }],
            },
          },
        ],
      },
    },
  });

  // 2. Badges
  const badgeDefs = [
    {
      slug: 'first-notes',
      name: 'First Ink',
      description: 'Published your first approved academic resource.',
      icon: 'BookOpen',
      color: '#0E9F87',
      criteria: '1 approved upload',
    },
    {
      slug: 'scholar-sharer',
      name: 'Scholar Sharer',
      description: 'Shared 3+ quality notes or previous-year papers.',
      icon: 'GraduationCap',
      color: '#4F46E5',
      criteria: '3+ approved uploads',
    },
    {
      slug: 'helpful-mentor',
      name: 'Helpful Mentor',
      description: 'Answered a campus question accepted as helpful.',
      icon: 'Sparkles',
      color: '#F59E0B',
      criteria: 'Accepted helpful answer',
    },
    {
      slug: 'campus-guardian',
      name: 'Campus Guardian',
      description: 'Resolved a Lost & Found item cleanly.',
      icon: 'ShieldCheck',
      color: '#F05D43',
      criteria: 'Verified Lost & Found resolution',
    },
    {
      slug: 'karma-100',
      name: 'Trusted Voice',
      description: 'Reached 100+ contribution Karma.',
      icon: 'Award',
      color: '#C026D3',
      criteria: '100+ Karma points',
    },
    {
      slug: 'campus-champion',
      name: 'Campus Champion',
      description: 'Elite tier contributor with 300+ Karma.',
      icon: 'Crown',
      color: '#EA580C',
      criteria: '300+ Karma points',
    },
  ];
  const badges = await Promise.all(badgeDefs.map((data) => prisma.badge.create({ data })));

  const hash = await bcrypt.hash('Campus@2026', 10);

  // 3. Users
  const aarav = await prisma.user.create({
    data: {
      email: 'aarav@lnct.ac.in',
      passwordHash: hash,
      fullName: 'Aarav Sharma',
      role: 'STUDENT',
      verificationStatus: 'VERIFIED',
      karmaPoints: 145,
      karmaLevel: 'Active Contributor',
      studentProfile: {
        create: {
          collegeId: lnct.id,
          branchCode: 'CSE',
          branchName: 'Computer Science & Engineering',
          academicYear: 2,
          semester: 4,
          bio: '2nd Year CSE @ LNCT. Building distributed systems notes, clean ADA cheat sheets, and open-source campus tools.',
          rollNumber: '0103CS241018',
        },
      },
      userBadges: {
        create: [{ badgeId: badges[0].id }, { badgeId: badges[2].id }, { badgeId: badges[4].id }],
      },
    },
  });

  const priya = await prisma.user.create({
    data: {
      email: 'priya@lnct.ac.in',
      passwordHash: hash,
      fullName: 'Priya Verma',
      role: 'STUDENT',
      verificationStatus: 'VERIFIED',
      karmaPoints: 320,
      karmaLevel: 'Campus Champion',
      studentProfile: {
        create: {
          collegeId: lnct.id,
          branchCode: 'CSE',
          branchName: 'Computer Science & Engineering',
          academicYear: 2,
          semester: 4,
          bio: 'DBMS & OS TA volunteer. Sharing annotated RGPV previous papers and lab viva guides.',
        },
      },
      userBadges: {
        create: [{ badgeId: badges[0].id }, { badgeId: badges[1].id }, { badgeId: badges[5].id }],
      },
    },
  });

  const meera = await prisma.user.create({
    data: {
      email: 'meera@manit.ac.in',
      passwordHash: hash,
      fullName: 'Meera Joshi',
      role: 'STUDENT',
      verificationStatus: 'VERIFIED',
      karmaPoints: 92,
      karmaLevel: 'Active Contributor',
      studentProfile: {
        create: {
          collegeId: manit.id,
          branchCode: 'ECE',
          branchName: 'Electronics & Communication',
          academicYear: 3,
          semester: 5,
          bio: '3rd Year ECE @ MANIT. Signal processing enthusiast and robotics coordinator.',
        },
      },
      userBadges: { create: [{ badgeId: badges[0].id }] },
    },
  });

  const acmOwner = await prisma.user.create({
    data: {
      email: 'acm@lnct.ac.in',
      passwordHash: hash,
      fullName: 'Rohan Malhotra',
      role: 'CLUB',
      verificationStatus: 'VERIFIED',
    },
  });

  const kalaOwner = await prisma.user.create({
    data: {
      email: 'kalakriti@lnct.ac.in',
      passwordHash: hash,
      fullName: 'Ananya Sen',
      role: 'CLUB',
      verificationStatus: 'VERIFIED',
    },
  });

  const manitClubOwner = await prisma.user.create({
    data: {
      email: 'robotics@manit.ac.in',
      passwordHash: hash,
      fullName: 'Kabir Patel',
      role: 'CLUB',
      verificationStatus: 'PENDING',
    },
  });

  const bizOwner1 = await prisma.user.create({
    data: {
      email: 'brewandbyte@local.biz',
      passwordHash: hash,
      fullName: 'Vikram Nair',
      role: 'BUSINESS',
      verificationStatus: 'VERIFIED',
    },
  });

  const bizOwner2 = await prisma.user.create({
    data: {
      email: 'printcraft@local.biz',
      passwordHash: hash,
      fullName: 'Sonal Jain',
      role: 'BUSINESS',
      verificationStatus: 'VERIFIED',
    },
  });

  const bizOwner3 = await prisma.user.create({
    data: {
      email: 'scholarhouse@local.biz',
      passwordHash: hash,
      fullName: 'Rajesh Tiwari',
      role: 'BUSINESS',
      verificationStatus: 'VERIFIED',
    },
  });

  const bizOwner4 = await prisma.user.create({
    data: {
      email: 'zenithcode@local.biz',
      passwordHash: hash,
      fullName: 'Neha Kapoor',
      role: 'BUSINESS',
      verificationStatus: 'VERIFIED',
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: 'admin@campushub.app',
      passwordHash: hash,
      fullName: 'Dr. Kavita Rao',
      role: 'ADMIN',
      verificationStatus: 'VERIFIED',
      karmaPoints: 500,
      karmaLevel: 'Campus Champion',
    },
  });

  // 4. Clubs
  const acmClub = await prisma.clubProfile.create({
    data: {
      ownerUserId: acmOwner.id,
      collegeId: lnct.id,
      name: 'LNCT ACM Student Chapter',
      slug: 'lnct-acm-chapter',
      category: 'Technical',
      description:
        'Official ACM chapter at LNCT fostering competitive programming, system design workshops, open-source sprints, and annual HackLNCT.',
      bannerColor: '#0E9F87',
      officialEmail: 'acm@lnct.ac.in',
      representativeInfo: 'Rohan Malhotra (President, CSE 3rd Year)',
      socialLinks: JSON.stringify({ github: 'github.com/lnct-acm', instagram: '@lnct.acm' }),
      verificationStatus: 'VERIFIED',
      members: {
        create: [
          { userId: acmOwner.id, clubRole: 'OWNER', status: 'ACTIVE' },
          { userId: aarav.id, clubRole: 'EVENT_MANAGER', status: 'ACTIVE' },
          { userId: priya.id, clubRole: 'FOLLOWER', status: 'ACTIVE' },
        ],
      },
    },
  });

  const kalaClub = await prisma.clubProfile.create({
    data: {
      ownerUserId: kalaOwner.id,
      collegeId: lnct.id,
      name: 'Kalakriti Design & Culture',
      slug: 'kalakriti-lnct',
      category: 'Cultural',
      description:
        'Visual arts, editorial zines, photography walks, acoustic nights, and creative direction for LNCT campus festivals.',
      bannerColor: '#F05D43',
      officialEmail: 'kalakriti@lnct.ac.in',
      representativeInfo: 'Ananya Sen (Lead Curator, CSE 3rd Year)',
      socialLinks: JSON.stringify({ instagram: '@kalakriti.lnct' }),
      verificationStatus: 'VERIFIED',
      members: {
        create: [
          { userId: kalaOwner.id, clubRole: 'OWNER', status: 'ACTIVE' },
          { userId: aarav.id, clubRole: 'MEMBER', status: 'PENDING' },
        ],
      },
    },
  });

  await prisma.clubProfile.create({
    data: {
      ownerUserId: manitClubOwner.id,
      collegeId: manit.id,
      name: 'MANIT Robotics Guild',
      slug: 'manit-robotics-guild',
      category: 'Technical',
      description: 'Autonomous rovers, embedded firmware labs, and Robocon prep team at MANIT Bhopal.',
      bannerColor: '#4F46E5',
      officialEmail: 'robotics@manit.ac.in',
      representativeInfo: 'Kabir Patel (Coordinator, ECE 3rd Year)',
      verificationStatus: 'PENDING',
      members: { create: [{ userId: manitClubOwner.id, clubRole: 'OWNER', status: 'ACTIVE' }] },
    },
  });

  // 5. Academic Resources (LNCT CSE Sem 4 + MANIT ECE Sem 5)
  const lnctCseSubjects = lnct.departments[0].subjects;
  const subAda = lnctCseSubjects.find((s) => s.code === 'CS-402')!;
  const subDbms = lnctCseSubjects.find((s) => s.code === 'CS-404')!;
  const subOs = lnctCseSubjects.find((s) => s.code === 'CS-405')!;
  const subCoa = lnctCseSubjects.find((s) => s.code === 'CS-401')!;
  const subSe = lnctCseSubjects.find((s) => s.code === 'CS-403')!;

  const res1 = await prisma.academicResource.create({
    data: {
      collegeId: lnct.id,
      subjectId: subAda.id,
      uploaderId: priya.id,
      branchCode: 'CSE',
      academicYear: 2,
      semester: 4,
      subjectName: 'Analysis & Design of Algorithms',
      subjectCode: 'CS-402',
      resourceType: 'Subject notes',
      title: 'Unit 1–3 Dynamic Programming & Greedy Visual Master Notes',
      description:
        'Clean handwritten-to-markdown summary covering Master Theorem, Dijkstra, Kruskal, Knapsack DP table transitions, and LCS complexity proofs.',
      fileName: 'CS402-ADA-DP-Greedy-Notes.md',
      fileType: 'MD',
      fileSize: 428000,
      storageKey: '',
      previewText: `# CS-402: Analysis & Design of Algorithms (Units 1–3)\n\n## 1. Master Theorem Quick Matrix\nFor T(n) = aT(n/b) + f(n):\n- Case 1: f(n) = O(n^(log_b(a) - ε))  =>  Θ(n^(log_b a))\n- Case 2: f(n) = Θ(n^(log_b a) * log^k n) => Θ(n^(log_b a) * log^(k+1) n)\n- Case 3: f(n) = Ω(n^(log_b(a) + ε))  =>  Θ(f(n))\n\n## 2. 0/1 Knapsack Recurrence\ndp[i][w] = max(dp[i-1][w], val[i] + dp[i-1][w - wt[i]])\nTime: O(N * W) | Space optimized: O(W) iterating backwards.\n\n## 3. Exam Tip\nAlways show the optimal substructure proof + overlapping subproblems table for full 7 marks in RGPV Sem 4!`,
      downloadsCount: 48,
      usefulCount: 27,
    },
  });

  const res2 = await prisma.academicResource.create({
    data: {
      collegeId: lnct.id,
      subjectId: subDbms.id,
      uploaderId: aarav.id,
      branchCode: 'CSE',
      academicYear: 2,
      semester: 4,
      subjectName: 'Database Management Systems',
      subjectCode: 'CS-404',
      resourceType: 'Previous-year question papers',
      title: 'RGPV CS-404 DBMS Solved PYQ Bank (2021–2025)',
      description:
        'Includes 1NF/2NF/3NF/BCNF decomposition examples, B+ Tree insertion steps, and ACID concurrency schedules.',
      fileName: 'CS404-DBMS-PYQ-2021-2025.pdf',
      fileType: 'PDF',
      fileSize: 1840000,
      storageKey: '',
      previewText: `# CS-404 DBMS Solved Question Bank (2021–2025)\n\nQ1 (2024): Explain BCNF vs 3NF with an example relation R(A, B, C) where AB -> C and C -> B.\nAns: C -> B violates BCNF because C is not a superkey, even though B is a prime attribute (so it satisfies 3NF).\n\nQ2 (2023): Draw a B+ Tree of order 3 for keys [10, 20, 5, 15, 25, 30].\nStep-by-step split diagram & leaf pointer chain included.`,
      downloadsCount: 64,
      usefulCount: 31,
    },
  });

  const res3 = await prisma.academicResource.create({
    data: {
      collegeId: lnct.id,
      subjectId: subOs.id,
      uploaderId: priya.id,
      branchCode: 'CSE',
      academicYear: 2,
      semester: 4,
      subjectName: 'Operating Systems',
      subjectCode: 'CS-405',
      resourceType: 'Lab manuals and practical files',
      title: 'OS Lab Manual: CPU Scheduling, Banker’s Algorithm & Page Replacement in C',
      description: 'Ready-to-run C programs with sample I/O tables for FCFS, SJF, Round Robin, FIFO & LRU.',
      fileName: 'CS405-OS-Lab-Manual.md',
      fileType: 'MD',
      fileSize: 312000,
      storageKey: '',
      previewText: `# CS-405 Operating Systems Lab Manual\n\nExperiment 1: Round Robin Scheduling (Quantum = 4ms)\nIncludes Gantt chart printing helper and average turnaround/waiting time verification.\n\nExperiment 4: Banker's Safety Algorithm\nComputes Need[i][j] = Max[i][j] - Allocation[i][j] and finds safe sequence <P1, P3, P4, P0, P2>.`,
      downloadsCount: 37,
      usefulCount: 19,
    },
  });

  await prisma.academicResource.create({
    data: {
      collegeId: lnct.id,
      subjectId: subCoa.id,
      uploaderId: aarav.id,
      branchCode: 'CSE',
      academicYear: 2,
      semester: 4,
      subjectName: 'Computer Organization & Architecture',
      subjectCode: 'CS-401',
      resourceType: 'Study guides and reference material',
      title: 'Booth’s Multiplication, Pipelining Hazards & Cache Mapping Cheat Sheet',
      description: 'One-page revision sheet for Mid-Sem 2 with solved Direct vs Set-Associative cache numericals.',
      fileName: 'CS401-COA-Revision-Sheet.md',
      fileType: 'MD',
      fileSize: 198000,
      storageKey: '',
      previewText: `# CS-401 COA Quick Revision\n\n- Cache Address Breakdown: [ Tag | Set/Index | Block Offset ]\n- Pipeline Speedup = k*n / (k + n - 1)\n- Structural, Data (RAW/WAR/WAW), and Control Hazards solved via forwarding & branch prediction.`,
      downloadsCount: 29,
      usefulCount: 14,
    },
  });

  await prisma.academicResource.create({
    data: {
      collegeId: lnct.id,
      subjectId: subSe.id,
      uploaderId: priya.id,
      branchCode: 'CSE',
      academicYear: 2,
      semester: 4,
      subjectName: 'Software Engineering',
      subjectCode: 'CS-403',
      resourceType: 'Assignments',
      title: 'Assignment 2: COCOMO Estimation & Cyclomatic Complexity Solved Examples',
      description: 'Worked solutions for Basic & Intermediate COCOMO plus CFG node/edge McCabe metric examples.',
      fileName: 'CS403-SE-Assignment2.md',
      fileType: 'MD',
      fileSize: 145000,
      storageKey: '',
      previewText: `# CS-403 Software Engineering Assignment 2\n\nV(G) = E - N + 2P = Number of predicate nodes + 1.\nCOCOMO Organic Effort E = 2.4 * (KLOC)^1.05 PM.`,
      downloadsCount: 22,
      usefulCount: 11,
    },
  });

  // MANIT ECE resource (scoped to MANIT!)
  await prisma.academicResource.create({
    data: {
      collegeId: manit.id,
      subjectId: manit.departments[1].subjects[0].id,
      uploaderId: meera.id,
      branchCode: 'ECE',
      academicYear: 3,
      semester: 5,
      subjectName: 'Digital Signal Processing',
      subjectCode: 'ECE-301',
      resourceType: 'Subject notes',
      title: 'Radix-2 DIT-FFT Butterfly Diagrams & IIR Butterworth Design',
      description: 'Complete MANIT Sem 5 DSP lecture synthesis with MATLAB verification snippets.',
      fileName: 'ECE301-DSP-FFT-Notes.md',
      fileType: 'MD',
      fileSize: 510000,
      storageKey: '',
      previewText: `# ECE-301 DSP: Radix-2 DIT-FFT\n\n8-point butterfly stages, twiddle factor W_N^k symmetries, and Bilinear Transformation pre-warping formula.`,
      downloadsCount: 19,
      usefulCount: 12,
    },
  });

  // 6. Events (College-specific)
  const now = Date.now();
  const evt1 = await prisma.event.create({
    data: {
      collegeId: lnct.id,
      clubId: acmClub.id,
      organiserName: 'LNCT ACM Student Chapter',
      organiserContact: 'acm@lnct.ac.in',
      title: 'HackLNCT 4.0 — 24-Hour Campus Builder Sprint',
      description:
        'Build real solutions for campus transit, smart labs, or EdTech! Free midnight espresso shots sponsored by Brew & Byte, mentorship from alumni engineers, and ₹40,000 prize pool.',
      category: 'Hackathon',
      bannerColor: '#0E9F87',
      eventDate: new Date(now + 4 * 24 * 3600 * 1000),
      endTime: '6:00 PM (+1 day)',
      registrationDeadline: new Date(now + 3 * 24 * 3600 * 1000),
      venue: 'Vikram Sarabhai Auditorium, LNCT Main Block',
      directions: '2nd Floor above Central Library; follow teal hackathon floor markers.',
      registrationType: 'INTERNAL',
      status: 'PUBLISHED',
      isSponsored: true,
      sponsorName: 'Brew & Byte Study Cafe',
      viewsCount: 342,
      registrations: { create: [{ userId: aarav.id }, { userId: priya.id }] },
    },
  });

  await prisma.event.create({
    data: {
      collegeId: lnct.id,
      clubId: kalaClub.id,
      organiserName: 'Kalakriti Design & Culture',
      organiserContact: 'kalakriti@lnct.ac.in',
      title: 'Editorial Zine & Risograph Poster Jam',
      description:
        'Hands-on typography & visual storytelling studio! Bring your laptop or sketchbook and craft campus festival posters together.',
      category: 'Cultural',
      bannerColor: '#F05D43',
      eventDate: new Date(now + 7 * 24 * 3600 * 1000),
      endTime: '5:30 PM',
      venue: 'Design Courtyard & Amphitheatre',
      directions: 'Behind the Canteen Lawn.',
      registrationType: 'INTERNAL',
      status: 'PUBLISHED',
      viewsCount: 198,
    },
  });

  await prisma.event.create({
    data: {
      collegeId: lnct.id,
      clubId: acmClub.id,
      organiserName: 'LNCT ACM Student Chapter',
      organiserContact: 'acm@lnct.ac.in',
      title: 'Graph Algorithms & DP Bootcamp (Completed)',
      description: 'Intensive 3-hour coding contest prep session covering shortest paths and state compression.',
      category: 'Workshop',
      bannerColor: '#4F46E5',
      eventDate: new Date(now - 6 * 24 * 3600 * 1000),
      venue: 'CS Lab 304',
      registrationType: 'INTERNAL',
      status: 'COMPLETED',
      viewsCount: 265,
    },
  });

  // MANIT-only event
  await prisma.event.create({
    data: {
      collegeId: manit.id,
      organiserName: 'MANIT Innovation Cell',
      organiserContact: 'eic@manit.ac.in',
      title: 'VLSI & Embedded Systems Open Expo',
      description: 'Live FPGA demos and alumni hardware startup showcase at MANIT.',
      category: 'Seminar',
      bannerColor: '#4F46E5',
      eventDate: new Date(now + 5 * 24 * 3600 * 1000),
      venue: 'Nehru Auditorium, MANIT',
      registrationType: 'INTERNAL',
      status: 'PUBLISHED',
      viewsCount: 150,
    },
  });

  // 7. Announcements (College-specific, including one expired archived notice)
  await prisma.announcement.createMany({
    data: [
      {
        collegeId: lnct.id,
        publisherId: admin.id,
        title: 'Mid-Semester II Examination Timetable Released (CSE / ECE / ME)',
        description:
          'Mid-Sem II exams for Semesters 4 & 6 begin on the 18th. Download room allocations and report clashes to the Exam Cell before Friday 4:00 PM.',
        category: 'Examination updates',
        priority: 'URGENT',
        isOfficial: true,
        publishedAt: new Date(now - 5 * 3600 * 1000),
        expiresAt: new Date(now + 12 * 24 * 3600 * 1000),
      },
      {
        collegeId: lnct.id,
        publisherId: acmOwner.id,
        clubId: acmClub.id,
        title: 'HackLNCT Team Formation Mixer & Problem Track Release',
        description:
          'Solo builders looking for frontend, backend, or UI/UX teammates can join Thursday at 4:30 PM in Seminar Hall B.',
        category: 'Competitions',
        priority: 'IMPORTANT',
        isOfficial: true,
        publishedAt: new Date(now - 18 * 3600 * 1000),
        expiresAt: new Date(now + 5 * 24 * 3600 * 1000),
      },
      {
        collegeId: lnct.id,
        publisherId: admin.id,
        title: 'Central Library Extended Exam Hours (Until 10:30 PM)',
        description:
          'Quiet reading wing and digital archive terminals will stay open late through exam season. Carry your valid student smart card.',
        category: 'General campus information',
        priority: 'NORMAL',
        isOfficial: true,
        publishedAt: new Date(now - 2 * 24 * 3600 * 1000),
        expiresAt: new Date(now + 20 * 24 * 3600 * 1000),
      },
      {
        collegeId: lnct.id,
        publisherId: admin.id,
        title: 'Winter Break Hostel Gate Pass Circular (Archived)',
        description: 'Previous semester hostel checkout reminder.',
        category: 'Holidays',
        priority: 'NORMAL',
        isOfficial: true,
        publishedAt: new Date(now - 35 * 24 * 3600 * 1000),
        expiresAt: new Date(now - 10 * 24 * 3600 * 1000),
      },
      {
        collegeId: manit.id,
        publisherId: admin.id,
        title: 'MANIT Summer Research Fellowship Applications Open',
        description: 'Apply via the ECE & CSE departmental research portals before the deadline.',
        category: 'Placement and internship updates',
        priority: 'IMPORTANT',
        isOfficial: true,
        publishedAt: new Date(now - 12 * 3600 * 1000),
      },
    ],
  });

  // 8. Lost & Found (College-specific with controlled verification)
  const lf1 = await prisma.lostFoundPost.create({
    data: {
      collegeId: lnct.id,
      posterId: priya.id,
      listingType: 'FOUND',
      itemName: 'Logitech Pebble Wireless Mouse + USB Receiver',
      category: 'Electronics',
      description: 'Found near Desk 12 in CS Lab 202 after the afternoon DBMS practical.',
      location: 'CS Lab 202, 2nd Floor',
      dateOccurred: new Date(now - 1 * 24 * 3600 * 1000),
      contactPreference: 'IN_APP',
      verificationPrompt: 'What color is the mouse and what sticker is on the bottom?',
      status: 'OPEN',
    },
  });

  await prisma.lostFoundPost.create({
    data: {
      collegeId: lnct.id,
      posterId: aarav.id,
      listingType: 'LOST',
      itemName: 'Matte Teal Insulated Bottle (750ml)',
      category: 'Accessories',
      description: 'Left outside the Main Canteen benches around 1:30 PM. Has a small ACM hexagon sticker.',
      location: 'Main Canteen Seating Area',
      dateOccurred: new Date(now - 2 * 24 * 3600 * 1000),
      contactPreference: 'CAMPUS_DESK',
      verificationPrompt: 'Confirm the initials etched near the cap.',
      status: 'OPEN',
    },
  });

  // 9. Community Discussions & Polls (College-specific)
  const post1 = await prisma.communityPost.create({
    data: {
      collegeId: lnct.id,
      authorId: aarav.id,
      space: 'Academics',
      title: 'Best strategy to revise CS-402 ADA Dynamic Programming + Backtracking in 3 days?',
      body: 'Mid-Sem 2 is next week and our syllabus covers Matrix Chain Multiplication, 0/1 Knapsack, N-Queens, and Graph Coloring. Which PYQ patterns repeat most often?',
      tags: JSON.stringify(['CS-402', 'MidSem', 'ADA']),
      upvotesCount: 18,
      isSolved: true,
      comments: {
        create: [
          {
            authorId: priya.id,
            body: 'Focus on Matrix Chain parenthesization table + 0/1 Knapsack trace first—they appear in almost every RGPV paper. Also write the recurrence relation box clearly before filling the table!',
            isAccepted: true,
            helpfulCount: 9,
          },
        ],
      },
    },
  });

  await prisma.communityPost.create({
    data: {
      collegeId: lnct.id,
      authorId: priya.id,
      space: 'Internships',
      title: 'Summer 2027 Frontend & Full-Stack Internship Prep Thread (2nd/3rd Year)',
      body: 'Let us compile a clean list of off-campus fellowships, open-source programs, and portfolio projects that worked for LNCT seniors last cycle.',
      tags: JSON.stringify(['Internships', 'React', 'DSA']),
      upvotesCount: 24,
    },
  });

  await prisma.poll.create({
    data: {
      collegeId: lnct.id,
      creatorId: acmOwner.id,
      clubId: acmClub.id,
      question: 'Which workshop track should ACM host before HackLNCT 4.0?',
      optionsJson: JSON.stringify([
        { id: 'opt_1', label: 'Full-Stack TypeScript + Prisma Rapid Prototyping' },
        { id: 'opt_2', label: 'Applied AI Agents & Tool Calling' },
        { id: 'opt_3', label: 'UI/UX Figma-to-Tailwind Design Systems' },
      ]),
      closesAt: new Date(now + 6 * 24 * 3600 * 1000),
      showResultsBeforeEnd: true,
      responses: {
        create: [
          { userId: aarav.id, optionId: 'opt_1' },
          { userId: priya.id, optionId: 'opt_2' },
        ],
      },
    },
  });

  await prisma.poll.create({
    data: {
      collegeId: lnct.id,
      creatorId: kalaOwner.id,
      clubId: kalaClub.id,
      question: 'Preferred timing for Friday Acoustic & Zine Evening?',
      optionsJson: JSON.stringify([
        { id: 'opt_1', label: '4:30 PM – 6:30 PM (Golden Hour)' },
        { id: 'opt_2', label: '6:00 PM – 8:00 PM (Evening Lights)' },
      ]),
      closesAt: new Date(now + 9 * 24 * 3600 * 1000),
      showResultsBeforeEnd: true,
      responses: { create: [{ userId: priya.id, optionId: 'opt_1' }] },
    },
  });

  // 10. Shared Platform-Wide Business Directory (NOT college-scoped!)
  await prisma.businessProfile.create({
    data: {
      ownerUserId: bizOwner1.id,
      businessName: 'Brew & Byte Study Cafe',
      category: 'Cafes & Restaurants',
      description:
        'Quiet sunlit study cafe with 300 Mbps fiber, power outlets at every booth, cold brew pitchers, and late-night exam crunch hours.',
      address: 'Plot 14, Zone-II, MP Nagar',
      city: 'Bhopal',
      locality: 'MP Nagar',
      contactPhone: '+91 98260 44120',
      contactEmail: 'hello@brewandbyte.in',
      operatingHours: '8:00 AM - 11:30 PM',
      bannerColor: '#0E9F87',
      websiteUrl: 'https://brewandbyte.example.com',
      representativeInfo: 'Vikram Nair (Founder)',
      verificationStatus: 'VERIFIED',
      isSponsored: false,
      viewsCount: 890,
      profileVisitsCount: 412,
      subscription: {
        create: {
          planTier: 'PLUS',
          maxOffers: 4,
          renewsAt: new Date(now + 24 * 24 * 3600 * 1000),
        },
      },
      promotions: {
        create: [
          {
            title: '25% Off Study Combos with College ID',
            description: 'Show any valid CampusHub college profile or student ID for 25% off iced coffee + bagel combos Mon–Thu.',
            promoType: 'Student Offer',
            couponCode: 'CAMPUS25',
            terms: 'Valid across all Bhopal & Indore college students on weekdays.',
            expiresAt: new Date(now + 30 * 24 * 3600 * 1000),
            isFeatured: true,
            isSponsored: false,
            clicksCount: 146,
          },
          {
            title: 'Free Bottomless Filter Coffee During Hackathons',
            description: 'Registered hackathon teams get complimentary refills after 8 PM.',
            promoType: 'Limited-Time Deal',
            couponCode: 'HACKBREW',
            expiresAt: new Date(now + 10 * 24 * 3600 * 1000),
            clicksCount: 54,
          },
        ],
      },
    },
  });

  await prisma.businessProfile.create({
    data: {
      ownerUserId: bizOwner2.id,
      businessName: 'PrintCraft Stationery & Thesis Binding',
      category: 'Stationery & Printing',
      description:
        'High-speed laser printing, spiral & hardbound project reports, engineering drawing sheets, and same-day lab manual bundles.',
      address: 'Shop 7, Sector C, Indrapuri (Near Raisen Road)',
      city: 'Bhopal',
      locality: 'Indrapuri',
      contactPhone: '+91 98262 71090',
      contactEmail: 'orders@printcraft.in',
      operatingHours: '8:30 AM - 9:30 PM',
      bannerColor: '#4F46E5',
      representativeInfo: 'Sonal Jain (Proprietor)',
      verificationStatus: 'VERIFIED',
      isSponsored: true,
      viewsCount: 1240,
      profileVisitsCount: 618,
      subscription: {
        create: {
          planTier: 'PREMIUM',
          maxOffers: 12,
          renewsAt: new Date(now + 28 * 24 * 3600 * 1000),
        },
      },
      promotions: {
        create: [
          {
            title: '₹1/page Duplex Printing for Lab Files (100+ pages)',
            description: 'Upload PDFs ahead or drop in with your batchmates for discounted spiral-bound lab manuals.',
            promoType: 'Student Offer',
            couponCode: 'PRINTLAB1',
            expiresAt: new Date(now + 45 * 24 * 3600 * 1000),
            isFeatured: true,
            isSponsored: true,
            clicksCount: 215,
          },
        ],
      },
    },
  });

  await prisma.businessProfile.create({
    data: {
      ownerUserId: bizOwner3.id,
      businessName: 'ScholarHouse Student Co-Living',
      category: 'Hostels & Accommodation',
      description:
        'Furnished twin & single student rooms 10 mins from Raisen Road campuses. Includes home-style meals, laundry, and quiet study lounge.',
      address: '22 Anand Nagar Extension, Raisen Road',
      city: 'Bhopal',
      locality: 'Anand Nagar',
      contactPhone: '+91 99930 18244',
      contactEmail: 'stay@scholarhouse.in',
      operatingHours: '9:00 AM - 8:00 PM (Visits)',
      bannerColor: '#F05D43',
      representativeInfo: 'Rajesh Tiwari (Manager)',
      verificationStatus: 'VERIFIED',
      viewsCount: 520,
      profileVisitsCount: 210,
      subscription: {
        create: {
          planTier: 'FREE',
          maxOffers: 1,
          renewsAt: new Date(now + 30 * 24 * 3600 * 1000),
        },
      },
      promotions: {
        create: [
          {
            title: 'Zero Security Deposit Fee for Semester Transfers',
            description: 'Book a bed for upcoming semester before month-end with zero processing charges.',
            promoType: 'Seasonal Promotion',
            couponCode: 'SCHOLARZERO',
            expiresAt: new Date(now + 25 * 24 * 3600 * 1000),
            clicksCount: 68,
          },
        ],
      },
    },
  });

  await prisma.businessProfile.create({
    data: {
      ownerUserId: bizOwner4.id,
      businessName: 'Zenith Code & Placement Prep Studio',
      category: 'Coaching & Education',
      description:
        'Weekend mock technical interviews, system design cohorts, and GATE/CAT quantitative workshops open to all colleges.',
      address: '3rd Floor, Arera Arcade, TT Nagar',
      city: 'Bhopal',
      locality: 'TT Nagar',
      contactPhone: '+91 94250 88912',
      contactEmail: 'mentors@zenithcode.in',
      operatingHours: '10:00 AM - 8:00 PM',
      bannerColor: '#C026D3',
      representativeInfo: 'Neha Kapoor (Lead Mentor)',
      verificationStatus: 'VERIFIED',
      viewsCount: 640,
      profileVisitsCount: 295,
      subscription: {
        create: {
          planTier: 'PLUS',
          maxOffers: 4,
          renewsAt: new Date(now + 20 * 24 * 3600 * 1000),
        },
      },
      promotions: {
        create: [
          {
            title: 'Free 1:1 Resume & GitHub Review Saturday',
            description: 'Bring your CV and project demos for 20-minute engineering mentor feedback.',
            promoType: 'Student Offer',
            couponCode: 'MOCKSAT',
            expiresAt: new Date(now + 18 * 24 * 3600 * 1000),
            isFeatured: true,
            clicksCount: 92,
          },
        ],
      },
    },
  });

  // 11. Karma Transactions Ledger & Bookmarks & Notifications & Sample Report
  await prisma.karmaTransaction.createMany({
    data: [
      {
        userId: aarav.id,
        delta: 10,
        reason: 'Uploaded approved academic resource "RGPV CS-404 DBMS Solved PYQ Bank (2021–2025)"',
        sourceType: 'RESOURCE_UPLOAD',
        sourceId: res2.id,
      },
      {
        userId: aarav.id,
        delta: 3,
        reason: 'Resource "RGPV CS-404 DBMS Solved PYQ Bank" marked useful (x15 peers)',
        sourceType: 'RESOURCE_USEFUL',
        sourceId: res2.id,
      },
      {
        userId: aarav.id,
        delta: 10,
        reason: 'Uploaded approved academic resource "Booth’s Multiplication & Cache Cheat Sheet"',
        sourceType: 'RESOURCE_UPLOAD',
      },
      {
        userId: priya.id,
        delta: 10,
        reason: 'Uploaded "Unit 1–3 Dynamic Programming & Greedy Visual Master Notes"',
        sourceType: 'RESOURCE_UPLOAD',
        sourceId: res1.id,
      },
      {
        userId: priya.id,
        delta: 5,
        reason: 'Helpful answer accepted on CS-402 ADA discussion thread',
        sourceType: 'HELPFUL_ANSWER',
        sourceId: post1.id,
      },
    ],
  });

  await prisma.bookmark.createMany({
    data: [
      { userId: aarav.id, targetType: 'RESOURCE', targetId: res1.id },
      { userId: aarav.id, targetType: 'EVENT', targetId: evt1.id },
      { userId: aarav.id, targetType: 'POST', targetId: post1.id },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: aarav.id,
        category: 'announcements',
        title: 'Urgent: Mid-Sem II Examination Timetable Released',
        body: 'Check room allocations for CSE 4th Semester before Friday 4:00 PM.',
        link: '/student/campus',
      },
      {
        userId: aarav.id,
        category: 'discussions',
        title: 'Priya Verma replied to your ADA thread',
        body: 'Focus on Matrix Chain parenthesization table + 0/1 Knapsack trace first...',
        link: '/student/campus',
      },
      {
        userId: aarav.id,
        category: 'karma',
        title: '+15 Karma earned this week',
        body: 'Your CS-404 DBMS PYQ Bank helped 5 more students today!',
        link: '/student/profile',
      },
      {
        userId: acmOwner.id,
        category: 'events',
        title: 'HackLNCT 4.0 reached 340+ views',
        body: '2 new students registered for HackLNCT 4.0.',
        link: '/club/events',
      },
    ],
  });

  await prisma.report.create({
    data: {
      reporterId: priya.id,
      targetType: 'LOST_FOUND',
      targetId: lf1.id,
      reportedUserId: priya.id,
      category: 'Other',
      explanation: 'Sample moderation queue test record for Admin Console verification.',
      status: 'SUBMITTED',
    },
  });

  console.log('Seed complete! Demo password for all accounts: Campus@2026');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
