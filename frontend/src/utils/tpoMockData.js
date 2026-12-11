// Mock data utilities for TPO Dashboard pages
// Used when VITE_TPO_DEMO_MODE=true and API fails or returns empty data

export const TPO_MOCK_READINESS = {
    generated_at: new Date().toISOString(),
    filters_applied: { period: 'all', company: null, role: null, drive_status: null },
    score_scale: { min: 0, max: 100 },
    coverage: {
        total_contexts: 156,
        completed_contexts: 142,
        contexts_with_snapshot: 138,
        contexts_with_configured_competencies: 125,
        contexts_with_evidence_mappings: 118,
        scored_attempts: 89,
    },
    assessment_performance: {
        aptitude: { completed: 120, scored: 95, pass_rate: 79 },
        coding: { completed: 98, scored: 72, pass_rate: 73 },
        technical: { completed: 65, scored: 48, pass_rate: 74 },
        behavioral: { completed: 42, scored: 35, pass_rate: 83 },
        communication: { completed: 38, scored: 32, pass_rate: 84 },
    },
    drive_activity: {
        kpis: {
            drives_in_scope: 8,
            participants_enrolled: 342,
            contexts: 412,
            participants_completed: 298,
            completed_contexts: 356,
            participants_in_progress: 44,
            completion_rate: 87.1,
        },
        status_distribution: {
            draft: 2,
            published: 1,
            active: 3,
            completed: 2,
        },
        over_time: {
            points: [
                { date: '2025-01-15', registrations: 12, completions: 8 },
                { date: '2025-01-16', registrations: 18, completions: 14 },
                { date: '2025-01-17', registrations: 25, completions: 19 },
                { date: '2025-01-18', registrations: 31, completions: 24 },
                { date: '2025-01-19', registrations: 28, completions: 26 },
                { date: '2025-01-20', registrations: 35, completions: 30 },
                { date: '2025-01-21', registrations: 22, completions: 20 },
                { date: '2025-01-22', registrations: 19, completions: 18 },
                { date: '2025-01-23', registrations: 15, completions: 14 },
                { date: '2025-01-24', registrations: 12, completions: 11 },
                { date: '2025-01-25', registrations: 8, completions: 7 },
                { date: '2025-01-26', registrations: 5, completions: 5 },
                { date: '2025-01-27', registrations: 3, completions: 3 },
                { date: '2025-01-28', registrations: 2, completions: 2 },
            ],
        },
    },
    kpis: {
        average_readiness: 72.4,
    },
    readiness_over_time: [
        { period: '2025-01-15', average: 68.2 },
        { period: '2025-01-16', average: 69.5 },
        { period: '2025-01-17', average: 70.1 },
        { period: '2025-01-18', average: 71.3 },
        { period: '2025-01-19', average: 71.8 },
        { period: '2025-01-20', average: 72.0 },
        { period: '2025-01-21', average: 72.4 },
        { period: '2025-01-22', average: 72.4 },
    ],
    readiness_distribution: [
        { range: '0-20', count: 8 },
        { range: '21-40', count: 15 },
        { range: '41-60', count: 32 },
        { range: '61-80', count: 89 },
        { range: '81-100', count: 45 },
    ],
    by_drive: [
        {
            drive_id: 1,
            company_name: 'Google',
            target_role: 'Software Development Engineer',
            status: 'active',
            enrolled: 85,
            completed: 72,
            completion_rate: 84.7,
            contexts: 92,
            scored_candidates: 68,
            scored_attempts: 78,
            avg_readiness: 78.5,
        },
        {
            drive_id: 2,
            company_name: 'Microsoft',
            target_role: 'Software Engineer',
            status: 'active',
            enrolled: 72,
            completed: 65,
            completion_rate: 90.3,
            contexts: 78,
            scored_candidates: 61,
            scored_attempts: 69,
            avg_readiness: 75.2,
        },
        {
            drive_id: 3,
            company_name: 'Amazon',
            target_role: 'SDE Intern',
            status: 'published',
            enrolled: 58,
            completed: 48,
            completion_rate: 82.8,
            contexts: 62,
            scored_candidates: 42,
            scored_attempts: 47,
            avg_readiness: 71.8,
        },
        {
            drive_id: 4,
            company_name: 'TCS',
            target_role: 'Systems Engineer',
            status: 'completed',
            enrolled: 120,
            completed: 113,
            completion_rate: 94.2,
            contexts: 135,
            scored_candidates: 108,
            scored_attempts: 122,
            avg_readiness: 69.3,
        },
        {
            drive_id: 5,
            company_name: 'Infosys',
            target_role: 'Digital Specialist Engineer',
            status: 'completed',
            enrolled: 98,
            completed: 89,
            completion_rate: 90.8,
            contexts: 108,
            scored_candidates: 83,
            scored_attempts: 94,
            avg_readiness: 66.7,
        },
        {
            drive_id: 6,
            company_name: 'Wipro',
            target_role: 'Project Engineer',
            status: 'active',
            enrolled: 65,
            completed: 54,
            completion_rate: 83.1,
            contexts: 70,
            scored_candidates: 49,
            scored_attempts: 55,
            avg_readiness: 68.9,
        },
        {
            drive_id: 7,
            company_name: 'Accenture',
            target_role: 'Associate Software Engineer',
            status: 'draft',
            enrolled: 0,
            completed: 0,
            completion_rate: null,
            contexts: 0,
            scored_candidates: 0,
            scored_attempts: 0,
            avg_readiness: null,
        },
        {
            drive_id: 8,
            company_name: 'Cognizant',
            target_role: 'GenC Next',
            status: 'draft',
            enrolled: 0,
            completed: 0,
            completion_rate: null,
            contexts: 0,
            scored_candidates: 0,
            scored_attempts: 0,
            avg_readiness: null,
        },
    ],
    by_department: [
        { department: 'Computer Science', avg_readiness: 76.2, students: 145 },
        { department: 'Information Technology', avg_readiness: 73.8, students: 98 },
        { department: 'Electronics & Communication', avg_readiness: 69.5, students: 72 },
        { department: 'Electrical & Electronics', avg_readiness: 67.1, students: 54 },
        { department: 'Mechanical Engineering', avg_readiness: 64.3, students: 42 },
    ],
    skill_gaps: {
        assessment_types: ['all', 'coding', 'aptitude', 'technical'],
        by_type: {
            all: {
                gaps: [
                    { competency_id: 1, competency_name: 'Data Structures & Algorithms', avg_score: 68.4, students_below_threshold: 42, threshold: 70 },
                    { competency_id: 2, competency_name: 'System Design', avg_score: 62.1, students_below_threshold: 58, threshold: 70 },
                    { competency_id: 3, competency_name: 'Database Design', avg_score: 71.2, students_below_threshold: 28, threshold: 75 },
                    { competency_id: 4, competency_name: 'API Development', avg_score: 65.8, students_below_threshold: 48, threshold: 70 },
                    { competency_id: 5, competency_name: 'Cloud Fundamentals', avg_score: 58.9, students_below_threshold: 65, threshold: 65 },
                    { competency_id: 6, competency_name: 'Testing & Debugging', avg_score: 73.4, students_below_threshold: 22, threshold: 75 },
                ],
            },
            coding: {
                gaps: [
                    { competency_id: 1, competency_name: 'Data Structures & Algorithms', avg_score: 68.4, students_below_threshold: 42, threshold: 70 },
                    { competency_id: 4, competency_name: 'API Development', avg_score: 65.8, students_below_threshold: 48, threshold: 70 },
                    { competency_id: 7, competency_name: 'Problem Solving', avg_score: 64.2, students_below_threshold: 52, threshold: 70 },
                    { competency_id: 8, competency_name: 'Code Quality', avg_score: 70.1, students_below_threshold: 31, threshold: 75 },
                ],
            },
            aptitude: {
                gaps: [
                    { competency_id: 9, competency_name: 'Quantitative Aptitude', avg_score: 72.5, students_below_threshold: 26, threshold: 75 },
                    { competency_id: 10, competency_name: 'Logical Reasoning', avg_score: 69.8, students_below_threshold: 34, threshold: 70 },
                    { competency_id: 11, competency_name: 'Verbal Ability', avg_score: 74.2, students_below_threshold: 18, threshold: 75 },
                ],
            },
            technical: {
                gaps: [
                    { competency_id: 2, competency_name: 'System Design', avg_score: 62.1, students_below_threshold: 58, threshold: 70 },
                    { competency_id: 3, competency_name: 'Database Design', avg_score: 71.2, students_below_threshold: 28, threshold: 75 },
                    { competency_id: 5, competency_name: 'Cloud Fundamentals', avg_score: 58.9, students_below_threshold: 65, threshold: 65 },
                    { competency_id: 12, competency_name: 'Operating Systems', avg_score: 67.3, students_below_threshold: 44, threshold: 70 },
                    { competency_id: 13, competency_name: 'Computer Networks', avg_score: 66.7, students_below_threshold: 46, threshold: 70 },
                ],
            },
        },
    },
    insights: [
        { type: 'readiness_high', message: '89% of scored candidates have readiness ≥ 60', count: 89 },
        { type: 'coverage_gap', message: '53 completed attempts lack scored evidence', count: 53 },
        { type: 'skill_gap', message: 'Cloud Fundamentals is the weakest competency (avg 58.9)', competency: 'Cloud Fundamentals' },
        { type: 'drive_performance', message: 'Google SDE drive shows highest avg readiness (78.5)', drive: 'Google' },
    ],
    filters: {
        companies: ['Google', 'Microsoft', 'Amazon', 'TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant'],
        roles: ['Software Development Engineer', 'Software Engineer', 'SDE Intern', 'Systems Engineer', 'Digital Specialist Engineer', 'Project Engineer', 'Associate Software Engineer', 'GenC Next'],
        drive_statuses: ['draft', 'published', 'active', 'completed'],
    },
};

export const TPO_MOCK_ANALYTICS = {
    generated_at: new Date().toISOString(),
    kpis: {
        total_drives: 12,
        enrolled_candidates: 456,
        completion_rate: 84.2,
        passed_candidates: 298,
    },
    activity_trend: [
        { date: '2025-01-01', enrolled: 12, completed: 8 },
        { date: '2025-01-02', enrolled: 18, completed: 14 },
        { date: '2025-01-03', enrolled: 25, completed: 19 },
        { date: '2025-01-04', enrolled: 31, completed: 24 },
        { date: '2025-01-05', enrolled: 28, completed: 26 },
        { date: '2025-01-06', enrolled: 35, completed: 30 },
        { date: '2025-01-07', enrolled: 22, completed: 20 },
        { date: '2025-01-08', enrolled: 19, completed: 18 },
        { date: '2025-01-09', enrolled: 15, completed: 14 },
        { date: '2025-01-10', enrolled: 12, completed: 11 },
        { date: '2025-01-11', enrolled: 8, completed: 7 },
        { date: '2025-01-12', enrolled: 5, completed: 5 },
        { date: '2025-01-13', enrolled: 3, completed: 3 },
        { date: '2025-01-14', enrolled: 2, completed: 2 },
    ],
    round_performance: [
        { round_type: 'aptitude', round_label: 'Aptitude Test', enrolled: 456, completed: 412, avg_score: 72.5, score_count: 389 },
        { round_type: 'coding', round_label: 'Coding Round', enrolled: 389, completed: 342, avg_score: 68.3, score_count: 312 },
        { round_type: 'technical', round_label: 'Technical Interview', enrolled: 298, completed: 267, avg_score: 74.1, score_count: 245 },
        { round_type: 'behavioral', round_label: 'Behavioral Interview', enrolled: 212, completed: 198, avg_score: 78.2, score_count: 187 },
        { round_type: 'communication', round_label: 'Communication Assessment', enrolled: 187, completed: 176, avg_score: 81.4, score_count: 168 },
    ],
    funnel: {
        stages: [
            { stage: 'Applied', count: 456, conversion: 100 },
            { stage: 'Aptitude Cleared', count: 389, conversion: 85.3 },
            { stage: 'Coding Cleared', count: 298, conversion: 65.4 },
            { stage: 'Technical Cleared', count: 212, conversion: 46.5 },
            { stage: 'Offer Extended', count: 156, conversion: 34.2 },
            { stage: 'Offer Accepted', count: 134, conversion: 29.4 },
        ],
    },
    competency_by_department: {
        available: true,
        departments: [
            {
                department: 'Computer Science',
                competencies: [
                    { competency_name: 'Data Structures & Algorithms', weight_pct: 25, avg_score: 76.2 },
                    { competency_name: 'System Design', weight_pct: 20, avg_score: 68.5 },
                    { competency_name: 'Database Design', weight_pct: 15, avg_score: 74.8 },
                    { competency_name: 'API Development', weight_pct: 15, avg_score: 71.3 },
                    { competency_name: 'Cloud Fundamentals', weight_pct: 10, avg_score: 62.4 },
                    { competency_name: 'Testing & Debugging', weight_pct: 10, avg_score: 77.1 },
                    { competency_name: 'Problem Solving', weight_pct: 5, avg_score: 73.6 },
                ],
            },
            {
                department: 'Information Technology',
                competencies: [
                    { competency_name: 'Data Structures & Algorithms', weight_pct: 20, avg_score: 72.8 },
                    { competency_name: 'System Design', weight_pct: 15, avg_score: 65.2 },
                    { competency_name: 'Database Design', weight_pct: 20, avg_score: 73.5 },
                    { competency_name: 'API Development', weight_pct: 20, avg_score: 69.8 },
                    { competency_name: 'Cloud Fundamentals', weight_pct: 15, avg_score: 60.1 },
                    { competency_name: 'Testing & Debugging', weight_pct: 10, avg_score: 74.3 },
                ],
            },
            {
                department: 'Electronics & Communication',
                competencies: [
                    { competency_name: 'Data Structures & Algorithms', weight_pct: 15, avg_score: 67.4 },
                    { competency_name: 'System Design', weight_pct: 15, avg_score: 61.8 },
                    { competency_name: 'Database Design', weight_pct: 15, avg_score: 69.2 },
                    { competency_name: 'API Development', weight_pct: 15, avg_score: 64.7 },
                    { competency_name: 'Embedded Systems', weight_pct: 20, avg_score: 71.5 },
                    { competency_name: 'Signal Processing', weight_pct: 20, avg_score: 68.9 },
                ],
            },
            {
                department: 'Electrical & Electronics',
                competencies: [
                    { competency_name: 'Data Structures & Algorithms', weight_pct: 15, avg_score: 64.1 },
                    { competency_name: 'System Design', weight_pct: 15, avg_score: 59.3 },
                    { competency_name: 'Database Design', weight_pct: 10, avg_score: 66.8 },
                    { competency_name: 'Power Systems', weight_pct: 25, avg_score: 72.4 },
                    { competency_name: 'Control Systems', weight_pct: 20, avg_score: 70.1 },
                    { competency_name: 'Circuit Design', weight_pct: 15, avg_score: 68.7 },
                ],
            },
        ],
    },
    competency_coverage: {
        eligible_contexts: 412,
        contexts_without_session: 12,
        contexts_without_snapshot: 8,
        contexts_without_competencies: 15,
        mapping_statuses: { pending: 18, failed: 6 },
        contexts_without_countable_evidence: 22,
        final_scored_contexts: 312,
        provisional_scored_contexts: 38,
        scoring_errors: 4,
    },
    competency_insights: [
        { competency_id: 1, competency_name: 'Data Structures & Algorithms', avg_score: 73.4, evidence_count: 389, coverage_rate: 85, assessed: 389, total: 456, top_department: 'Computer Science' },
        { competency_id: 2, competency_name: 'System Design', avg_score: 65.8, evidence_count: 267, coverage_rate: 58, assessed: 267, total: 456, top_department: 'Computer Science' },
        { competency_id: 3, competency_name: 'Database Design', avg_score: 72.1, evidence_count: 312, coverage_rate: 68, assessed: 312, total: 456, top_department: 'Information Technology' },
        { competency_id: 4, competency_name: 'API Development', avg_score: 69.5, evidence_count: 298, coverage_rate: 65, assessed: 298, total: 456, top_department: 'Computer Science' },
        { competency_id: 5, competency_name: 'Cloud Fundamentals', avg_score: 61.2, evidence_count: 187, coverage_rate: 41, assessed: 187, total: 456, top_department: 'Information Technology' },
        { competency_id: 6, competency_name: 'Testing & Debugging', avg_score: 75.6, evidence_count: 342, coverage_rate: 75, assessed: 342, total: 456, top_department: 'Computer Science' },
        { competency_id: 7, competency_name: 'Problem Solving', avg_score: 71.8, evidence_count: 321, coverage_rate: 70, assessed: 321, total: 456, top_department: 'Computer Science' },
        { competency_id: 8, competency_name: 'Embedded Systems', avg_score: 71.5, evidence_count: 72, coverage_rate: 100, assessed: 72, total: 72, top_department: 'Electronics & Communication' },
    ],
    drives: [
        { drive_id: 1, company_name: 'Google', target_role: 'Software Development Engineer', status: 'active', enrolled: 85, completed: 72, completion_rate: 84.7 },
        { drive_id: 2, company_name: 'Microsoft', target_role: 'Software Engineer', status: 'active', enrolled: 72, completed: 65, completion_rate: 90.3 },
        { drive_id: 3, company_name: 'Amazon', target_role: 'SDE Intern', status: 'published', enrolled: 58, completed: 48, completion_rate: 82.8 },
        { drive_id: 4, company_name: 'TCS', target_role: 'Systems Engineer', status: 'completed', enrolled: 120, completed: 113, completion_rate: 94.2 },
        { drive_id: 5, company_name: 'Infosys', target_role: 'Digital Specialist Engineer', status: 'completed', enrolled: 98, completed: 89, completion_rate: 90.8 },
        { drive_id: 6, company_name: 'Wipro', target_role: 'Project Engineer', status: 'active', enrolled: 65, completed: 54, completion_rate: 83.1 },
        { drive_id: 7, company_name: 'Accenture', target_role: 'Associate Software Engineer', status: 'draft', enrolled: 0, completed: 0, completion_rate: 0 },
        { drive_id: 8, company_name: 'Cognizant', target_role: 'GenC Next', status: 'draft', enrolled: 0, completed: 0, completion_rate: 0 },
        { drive_id: 9, company_name: 'HCL Technologies', target_role: 'Software Engineer', status: 'completed', enrolled: 45, completed: 42, completion_rate: 93.3 },
        { drive_id: 10, company_name: 'Tech Mahindra', target_role: 'Associate Engineer', status: 'completed', enrolled: 38, completed: 35, completion_rate: 92.1 },
        { drive_id: 11, company_name: 'Capgemini', target_role: 'Analyst', status: 'active', enrolled: 42, completed: 36, completion_rate: 85.7 },
        { drive_id: 12, company_name: 'LTIMindtree', target_role: 'Graduate Engineer Trainee', status: 'published', enrolled: 25, completed: 18, completion_rate: 72.0 },
    ],
    filters: {
        companies: ['Google', 'Microsoft', 'Amazon', 'TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'HCL Technologies', 'Tech Mahindra', 'Capgemini', 'LTIMindtree'],
        roles: ['Software Development Engineer', 'Software Engineer', 'SDE Intern', 'Systems Engineer', 'Digital Specialist Engineer', 'Project Engineer', 'Associate Software Engineer', 'GenC Next', 'Analyst', 'Graduate Engineer Trainee'],
        drive_statuses: ['draft', 'published', 'active', 'completed'],
    },
};

const indianFirstNames = [
    'Aarav', 'Aditya', 'Ananya', 'Arjun', 'Aryan', 'Diya', 'Ishaan', 'Kavya', 'Krishna', 'Meera',
    'Neha', 'Pranav', 'Priya', 'Rahul', 'Riya', 'Rohan', 'Saanvi', 'Shreya', 'Siddharth', 'Tanvi',
    'Vedant', 'Aisha', 'Akash', 'Anika', 'Arnav', 'Dev', 'Isha', 'Karan', 'Leela', 'Mohan',
    'Nikhil', 'Pooja', 'Raj', 'Sana', 'Tarun', 'Uma', 'Varun', 'Yash', 'Zara', 'Amit',
    'Bhavya', 'Chetan', 'Deepak', 'Esha', 'Farhan', 'Gauri', 'Harsh', 'Ishita', 'Jatin', 'Kirti',
];

const indianLastNames = [
    'Sharma', 'Patel', 'Singh', 'Kumar', 'Gupta', 'Agarwal', 'Reddy', 'Nair', 'Iyer', 'Joshi',
    'Verma', 'Malhotra', 'Chopra', 'Bansal', 'Mehta', 'Rao', 'Desai', 'Shah', 'Deshmukh', 'Kulkarni',
    'Menon', 'Pillai', 'Bhat', 'Shetty', 'Gowda', 'Choudhary', 'Yadav', 'Tiwari', 'Mishra', 'Pandey',
    'Srivastava', 'Saxena', 'Trivedi', 'Dwivedi', 'Chaturvedi', 'Shukla', 'Tripathi', 'Upadhyay', 'Vyas', 'Jha',
];

const departments = [
    'Computer Science Engineering',
    'Information Technology',
    'Electronics & Communication Engineering',
    'Electrical & Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
    'Biotechnology',
];

const targetRoles = [
    'Software Development Engineer',
    'Software Engineer',
    'SDE Intern',
    'Systems Engineer',
    'Digital Specialist Engineer',
    'Project Engineer',
    'Associate Software Engineer',
    'GenC Next',
    'Analyst',
    'Graduate Engineer Trainee',
    'Data Analyst',
    'DevOps Engineer',
    'Full Stack Developer',
    'Backend Developer',
    'Frontend Developer',
];

function randomElement(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max, decimals = 2) {
    const factor = Math.pow(10, decimals);
    return Math.floor(Math.random() * (max * factor - min * factor + 1) + min * factor) / factor;
}

function generateStudent(index) {
    const firstName = randomElement(indianFirstNames);
    const lastName = randomElement(indianLastNames);
    const department = randomElement(departments);
    const targetRole = randomElement(targetRoles);
    const cgpa = randomFloat(6.0, 9.5, 2);
    const backlogs = randomInt(0, 3);
    const tenthMarks = randomFloat(75, 98, 1);
    const twelfthMarks = randomFloat(70, 95, 1);
    const graduationYear = 2025;
    const rollNumber = `${String.fromCharCode(65 + (index % 26))}${String(index + 1000).padStart(4, '0')}`;
    const userId = 1000 + index;
    
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index}@college.edu`;
    const collegeEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index}@college.edu`;
    const mobileNo = `9${String(randomInt(100000000, 999999999))}`;
    
    return {
        user_id: userId,
        full_name: `${firstName} ${lastName}`,
        name: `${firstName} ${lastName}`,
        email,
        college_email_id: collegeEmail,
        department,
        target_role: targetRole,
        cgpa,
        backlogs_count: backlogs,
        tenth_marks: tenthMarks,
        twelfth_marks: twelfthMarks,
        graduation_year: graduationYear,
        roll_number: rollNumber,
        mobile_no: mobileNo,
        gender: randomElement(['Male', 'Female']),
        nationality: 'Indian',
        date_of_birth: `${randomInt(1998, 2002)}-${String(randomInt(1, 12)).padStart(2, '0')}-${String(randomInt(1, 28)).padStart(2, '0')}`,
    };
}

export function generateMockStudents(count = 120) {
    return Array.from({ length: count }, (_, i) => generateStudent(i));
}

export const TPO_MOCK_COHORT_STATS = {
    total_students: 120,
    eligible_count: 78,
    conditional_count: 32,
    ineligible_count: 10,
    department_breakdown: {
        'Computer Science Engineering': 42,
        'Information Technology': 28,
        'Electronics & Communication Engineering': 22,
        'Electrical & Electronics Engineering': 14,
        'Mechanical Engineering': 8,
        'Civil Engineering': 4,
        'Chemical Engineering': 2,
    },
};

export function isDemoMode() {
    return import.meta.env.DEV && import.meta.env.VITE_TPO_DEMO_MODE === 'true';
}