import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

type SubjectSeed = {
  code: string;
  name: string;
  year: number;
  semester: number;
};

type DepartmentSeed = {
  code: string;
  name: string;
  subjects: SubjectSeed[];
};

type CollegeSeed = {
  name: string;
  shortName: string;
  city: string;
  state: string;
  domain: string;
  accentColor: string;
  departments: DepartmentSeed[];
};

// Minimal, idempotent academic catalogue bootstrap. Unlike the demo seed,
// this never deletes users, resources, clubs, posts, or existing college data.
const colleges: CollegeSeed[] = [
  {
    name: 'Lakshmi Narain College of Technology',
    shortName: 'LNCT',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    domain: 'lnct.ac.in',
    accentColor: '#0E9F87',
    departments: [
      {
        code: 'CSE',
        name: 'Computer Science & Engineering',
        subjects: [
          { code: 'CS-301', name: 'Data Structures & Algorithms', year: 2, semester: 3 },
          { code: 'CS-401', name: 'Computer Organization & Architecture', year: 2, semester: 4 },
          { code: 'CS-402', name: 'Analysis & Design of Algorithms', year: 2, semester: 4 },
          { code: 'CS-403', name: 'Software Engineering', year: 2, semester: 4 },
          { code: 'CS-404', name: 'Database Management Systems', year: 2, semester: 4 },
          { code: 'CS-405', name: 'Operating Systems', year: 2, semester: 4 },
          { code: 'CS-501', name: 'Theory of Computation', year: 3, semester: 5 },
        ],
      },
      {
        code: 'ECE',
        name: 'Electronics & Communication',
        subjects: [
          { code: 'EC-401', name: 'Analog & Digital Communication', year: 2, semester: 4 },
          { code: 'EC-402', name: 'Microprocessors & Controllers', year: 2, semester: 4 },
        ],
      },
      {
        code: 'ME',
        name: 'Mechanical Engineering',
        subjects: [
          { code: 'ME-401', name: 'Fluid Mechanics', year: 2, semester: 4 },
        ],
      },
    ],
  },
  {
    name: 'Maulana Azad National Institute of Technology',
    shortName: 'MANIT',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    domain: 'manit.ac.in',
    accentColor: '#F05D43',
    departments: [
      {
        code: 'CSE',
        name: 'Computer Science & Engineering',
        subjects: [
          { code: 'CSE-221', name: 'Discrete Mathematics', year: 2, semester: 4 },
        ],
      },
      {
        code: 'ECE',
        name: 'Electronics & Communication',
        subjects: [
          { code: 'ECE-301', name: 'Digital Signal Processing', year: 3, semester: 5 },
          { code: 'ECE-302', name: 'VLSI Design Fundamentals', year: 3, semester: 5 },
        ],
      },
    ],
  },
  {
    name: 'Institute of Engineering & Technology (DAVV)',
    shortName: 'IET DAVV',
    city: 'Indore',
    state: 'Madhya Pradesh',
    domain: 'ietdavv.edu.in',
    accentColor: '#4F46E5',
    departments: [
      {
        code: 'CSE',
        name: 'Computer Science & Engineering',
        subjects: [
          { code: 'IT-401', name: 'Computer Networks', year: 2, semester: 4 },
        ],
      },
    ],
  },
];

async function main() {
  for (const collegeSeed of colleges) {
    const { departments, ...collegeData } = collegeSeed;
    const college = await prisma.college.upsert({
      where: { shortName: collegeData.shortName },
      update: collegeData,
      create: collegeData,
    });

    for (const departmentSeed of departments) {
      const { subjects, ...departmentData } = departmentSeed;
      const department = await prisma.academicDepartment.upsert({
        where: {
          collegeId_code: {
            collegeId: college.id,
            code: departmentData.code,
          },
        },
        update: { name: departmentData.name },
        create: { ...departmentData, collegeId: college.id },
      });

      for (const subject of subjects) {
        await prisma.subject.upsert({
          where: {
            departmentId_code: {
              departmentId: department.id,
              code: subject.code,
            },
          },
          update: {
            name: subject.name,
            year: subject.year,
            semester: subject.semester,
          },
          create: {
            ...subject,
            departmentId: department.id,
          },
        });
      }
    }
  }


  // Public demo account and clearly labelled sample activity.
  // This is idempotent and only writes records owned by this demo account.
  const demoEmail = 'atharv.demo@campushub.test';
  const demoName = 'Atharv Shrivastava';
  const lnct = await prisma.college.findUniqueOrThrow({
    where: { shortName: 'LNCT' },
  });

  const demoPasswordHash = await bcrypt.hash('Campus@2026', 10);
  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      fullName: demoName,
      passwordHash: demoPasswordHash,
      verificationStatus: 'UNVERIFIED',
    },
    create: {
      email: demoEmail,
      passwordHash: demoPasswordHash,
      fullName: demoName,
      role: 'STUDENT',
      verificationStatus: 'UNVERIFIED',
      karmaPoints: 0,
      karmaLevel: 'Newcomer',
    },
  });

  await prisma.studentProfile.upsert({
    where: { userId: demoUser.id },
    update: {
      collegeId: lnct.id,
      branchCode: 'CSE',
      branchName: 'Computer Science & Engineering',
      academicYear: 2,
      semester: 4,
      bio: 'DEMO PROFILE. Sample posts and resources are fictional UI-test content, not official college notices or verified uploads.',
    },
    create: {
      userId: demoUser.id,
      collegeId: lnct.id,
      branchCode: 'CSE',
      branchName: 'Computer Science & Engineering',
      academicYear: 2,
      semester: 4,
      bio: 'DEMO PROFILE. Sample posts and resources are fictional UI-test content, not official college notices or verified uploads.',
    },
  });

  const demoResources = [
    {
      title: '[DEMO] Java Collections Framework quick reference',
      subjectName: 'Java Programming & Data Structures',
      subjectCode: 'JAVA-COLLECTIONS-DEMO',
      resourceType: 'Study guides and reference material',
      description: 'A short, synthetic study sheet based on Oracle’s public Java Collections documentation. Demo content only.',
      previewText: [
        '# [DEMO] Java Collections Framework quick reference',
        '',
        'This is sample study content for testing CampusHub. It is not an official LNCT handout.',
        '',
        '## Core interfaces',
        '- List: ordered sequence; duplicates are generally allowed.',
        '- Set: models a collection with no duplicate elements.',
        '- Queue: holds elements for processing.',
        '- Deque: supports insertion and removal at both ends.',
        '- Map: stores key-value mappings.',
        '',
        '## Quick revision prompts',
        '1. When would you choose ArrayList over LinkedList?',
        '2. Why does a Set help when duplicate values are not allowed?',
        '3. When is a Map more appropriate than searching a List?',
        '',
        'Reference: Oracle Java SE Collections Framework documentation',
        'https://docs.oracle.com/en/java/javase/26/docs/api/java.base/java/util/doc-files/coll-reference.html',
        '',
        'Label: DEMO DATA. Verify language/API details against the JDK version used in your course.',
      ].join('\\n'),
    },
    {
      title: '[DEMO] Database transactions and isolation quick notes',
      subjectName: 'Database Management Systems',
      subjectCode: 'DBMS-TRANSACTIONS-DEMO',
      resourceType: 'Subject notes',
      description: 'A compact synthetic revision note based on the official PostgreSQL documentation. Demo content only.',
      previewText: [
        '# [DEMO] Database transactions and isolation',
        '',
        'This is sample CampusHub content for layout testing, not an official university document.',
        '',
        '## Transaction basics',
        '- A transaction groups related SQL statements into one unit of work.',
        '- COMMIT makes a successful transaction permanent.',
        '- ROLLBACK abandons changes in the current transaction.',
        '',
        '## PostgreSQL isolation levels',
        '- Read Committed: each statement sees rows committed before that statement began.',
        '- Repeatable Read: statements in the transaction use a stable snapshot from the transaction start.',
        '- Serializable: PostgreSQL detects unsafe concurrent patterns and may abort a transaction so the application can retry.',
        '',
        '## Practice',
        'Explain why two concurrent transactions can observe different results under Read Committed.',
        'Describe one situation where an application should retry after a serialization failure.',
        '',
        'Reference: PostgreSQL transaction isolation documentation',
        'https://www.postgresql.org/docs/current/transaction-iso.html',
        '',
        'Label: DEMO DATA. Check your prescribed DBMS syllabus and textbook for exam-specific terminology.',
      ].join('\\n'),
    },
  ];

  for (const resourceSeed of demoResources) {
    const existing = await prisma.academicResource.findFirst({
      where: { uploaderId: demoUser.id, title: resourceSeed.title },
    });
    if (existing) continue;

    const resource = await prisma.academicResource.create({
      data: {
        collegeId: lnct.id,
        uploaderId: demoUser.id,
        branchCode: 'CSE',
        academicYear: 2,
        semester: 4,
        subjectName: resourceSeed.subjectName,
        subjectCode: resourceSeed.subjectCode,
        resourceType: resourceSeed.resourceType,
        title: resourceSeed.title,
        description: resourceSeed.description,
        fileName: resourceSeed.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md',
        fileType: 'MD',
        fileSize: resourceSeed.previewText.length,
        storageKey: '',
        previewText: resourceSeed.previewText,
        sharingScope: 'COLLEGE',
        moderationState: 'APPROVED',
      },
    });

    await prisma.$transaction([
      prisma.karmaTransaction.create({
        data: {
          userId: demoUser.id,
          delta: 10,
          reason: `DEMO: Added sample resource "${resource.title}" for CampusHub testing.`,
          sourceType: 'RESOURCE_UPLOAD',
          sourceId: resource.id,
        },
      }),
      prisma.user.update({
        where: { id: demoUser.id },
        data: {
          karmaPoints: { increment: 10 },
          karmaLevel: 'Active Contributor',
        },
      }),
    ]);
  }

  const demoPosts = [
    {
      space: 'Programming and Technology',
      title: '[DEMO] Java + DSA: how are you structuring weekly practice?',
      body: 'I am testing a simple weekly routine: revise one data structure, solve a few focused problems, then write down the pattern and edge cases. For Java collections, the official Oracle reference is useful: https://docs.oracle.com/en/java/javase/26/docs/api/java.base/java/util/doc-files/coll-reference.html. Which topic would you put after arrays and binary search: linked lists, recursion, or trees? This is a fictional demo discussion.',
      tags: ['DEMO', 'Java', 'DSA', 'CSE'],
    },
    {
      space: 'Academics',
      title: '[DEMO] DBMS revision: transactions and isolation levels',
      body: 'I added a short demo note on Read Committed, Repeatable Read and Serializable using the PostgreSQL documentation as a reference: https://www.postgresql.org/docs/current/transaction-iso.html. A useful practice question: why might a Serializable transaction need to be retried? This is synthetic sample content for checking the CampusHub discussion feed.',
      tags: ['DEMO', 'DBMS', 'Transactions', 'CSE'],
    },
  ];

  for (const postSeed of demoPosts) {
    const existing = await prisma.communityPost.findFirst({
      where: { authorId: demoUser.id, title: postSeed.title },
    });
    if (existing) continue;

    await prisma.communityPost.create({
      data: {
        collegeId: lnct.id,
        authorId: demoUser.id,
        space: postSeed.space,
        title: postSeed.title,
        body: postSeed.body,
        tags: JSON.stringify(postSeed.tags),
        moderationState: 'APPROVED',
      },
    });
  }

  const lostFoundTitle = '[DEMO] Black USB-C adapter found near the library';
  const existingLostFound = await prisma.lostFoundPost.findFirst({
    where: { posterId: demoUser.id, itemName: lostFoundTitle },
  });
  if (!existingLostFound) {
    await prisma.lostFoundPost.create({
      data: {
        collegeId: lnct.id,
        posterId: demoUser.id,
        listingType: 'FOUND',
        itemName: lostFoundTitle,
        category: 'Electronics',
        description: 'Fictional test entry to populate the Lost & Found screen. No real item was found or handed in.',
        location: 'DEMO LOCATION — LNCT Campus, Bhopal',
        dateOccurred: new Date(),
        contactPreference: 'IN_APP',
        verificationPrompt: 'DEMO ONLY — no ownership claim should be made against this sample entry.',
        status: 'OPEN',
        moderationState: 'APPROVED',
      },
    });
  }

  const demoPollQuestion = '[DEMO] Which topic should the CSE study group revise next?';
  const existingPoll = await prisma.poll.findFirst({
    where: { creatorId: demoUser.id, question: demoPollQuestion },
  });
  if (!existingPoll) {
    await prisma.poll.create({
      data: {
        collegeId: lnct.id,
        creatorId: demoUser.id,
        question: demoPollQuestion,
        optionsJson: JSON.stringify([
          { id: 'java-collections', label: 'Java Collections' },
          { id: 'dbms-transactions', label: 'DBMS Transactions' },
          { id: 'graph-algorithms', label: 'Graph Algorithms' },
        ]),
        closesAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        visibility: 'COLLEGE',
        showResultsBeforeEnd: true,
        moderationState: 'APPROVED',
      },
    });
  }

  const welcomeNotification = await prisma.notification.findFirst({
    where: {
      userId: demoUser.id,
      title: 'CampusHub demo data is ready',
    },
  });
  if (!welcomeNotification) {
    await prisma.notification.create({
      data: {
        userId: demoUser.id,
        category: 'announcements',
        title: 'CampusHub demo data is ready',
        body: 'Your demo profile now has sample discussions, study notes, a poll and a clearly labelled Lost & Found entry.',
        link: '/student/home',
      },
    });
  }

  console.log(`Demo data ready for ${demoName} (${demoEmail}).`);

  console.log(`Academic catalogue ready: ${colleges.map((c) => c.shortName).join(', ')}`);
}

main()
  .catch((error) => {
    console.error('Failed to bootstrap CampusHub academic catalogue:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
