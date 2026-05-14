const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Department = require('./models/Department');
const Designation = require('./models/Designation');

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/department_management';

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({});
        await Department.deleteMany({});
        await Designation.deleteMany({});
        console.log('Cleared existing data');

        // 1. Create SuperAdmin
        const superAdmin = await User.create({
            name: 'Super Admin',
            email: 'superadmin@example.com',
            password: 'password123',
            role: 'superadmin'
        });
        console.log('SuperAdmin created: superadmin@example.com / password123');

        // 2. Create Designations
        const designations = await Designation.insertMany([
            { name: 'Professor', description: 'Full Professor', level: 1, createdBy: superAdmin._id },
            { name: 'Associate Professor', description: 'Associate Professor', level: 2, createdBy: superAdmin._id },
            { name: 'Assistant Professor', description: 'Assistant Professor', level: 3, createdBy: superAdmin._id }
        ]);
        console.log('Designations created: Professor, Associate Professor, Assistant Professor');

        // 3. Create Departments
        const csDept = await Department.create({
            name: 'Computer Science',
            code: 'CS',
            description: 'Department of Computer Science and Engineering',
            createdBy: superAdmin._id
        });

        const eceDept = await Department.create({
            name: 'Electronics and Communication',
            code: 'ECE',
            description: 'Department of Electronics and Communication Engineering',
            createdBy: superAdmin._id
        });
        console.log('Departments created: CS, ECE');

        // 4. Create Admin
        const admin = await User.create({
            name: 'Admin User',
            email: 'admin@example.com',
            password: 'password123',
            role: 'admin'
        });
        console.log('Admin created: admin@example.com / password123');

        // 5. Create Teachers (one will be HOD)
        const hodTeacher = await User.create({
            name: 'Dr. HOD Teacher',
            email: 'hod@example.com',
            password: 'password123',
            role: 'teacher',
            position: 'HOD',
            department: csDept._id,
            designation: designations[0]._id  // Professor
        });

        // Update department with HOD reference
        await Department.findByIdAndUpdate(csDept._id, { hod: hodTeacher._id });

        console.log('HOD created: hod@example.com / password123 (CS Department)');

        const teacher1 = await User.create({
            name: 'Prof. Jane Smith',
            email: 'teacher@example.com',
            password: 'password123',
            role: 'teacher',
            department: csDept._id,
            designation: designations[1]._id  // Associate Professor
        });
        console.log('Teacher created: teacher@example.com / password123 (CS Department)');

        const teacher2 = await User.create({
            name: 'Prof. Robert Wilson',
            email: 'teacher2@example.com',
            password: 'password123',
            role: 'teacher',
            department: eceDept._id,
            designation: designations[2]._id  // Assistant Professor
        });
        console.log('Teacher created: teacher2@example.com / password123 (ECE Department)');

        // 6. Create Students
        const student1 = await User.create({
            name: 'Alice Johnson',
            email: 'student@example.com',
            password: 'password123',
            role: 'student',
            department: csDept._id,
            usn: '1CS21CS001',
            rollNumber: 'CS-001',
            semester: 5,
            proctor: teacher1._id
        });
        console.log('Student created: student@example.com / password123 (CS Department)');

        const student2 = await User.create({
            name: 'Bob Williams',
            email: 'student2@example.com',
            password: 'password123',
            role: 'student',
            department: csDept._id,
            usn: '1CS21CS002',
            rollNumber: 'CS-002',
            semester: 5,
            proctor: teacher1._id
        });
        console.log('Student created: student2@example.com / password123 (CS Department)');

        const student3 = await User.create({
            name: 'Charlie Brown',
            email: 'student3@example.com',
            password: 'password123',
            role: 'student',
            department: eceDept._id,
            usn: '1EC21EC001',
            rollNumber: 'ECE-001',
            semester: 3,
            proctor: teacher2._id
        });
        console.log('Student created: student3@example.com / password123 (ECE Department)');

        console.log('\n========== SEED COMPLETE ==========');
        console.log('All users use password: password123\n');
        console.log('| Role       | Email                  | Department |');
        console.log('|------------|------------------------|------------|');
        console.log('| SuperAdmin | superadmin@example.com | -          |');
        console.log('| Admin      | admin@example.com      | -          |');
        console.log('| HOD        | hod@example.com        | CS         |');
        console.log('| Teacher    | teacher@example.com    | CS         |');
        console.log('| Teacher    | teacher2@example.com   | ECE        |');
        console.log('| Student    | student@example.com    | CS         |');
        console.log('| Student    | student2@example.com   | CS         |');
        console.log('| Student    | student3@example.com   | ECE        |');
        console.log('====================================\n');

        process.exit(0);
    } catch (error) {
        console.error('Seed error:', error.message);
        process.exit(1);
    }
}

seed();
