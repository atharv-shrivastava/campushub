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
