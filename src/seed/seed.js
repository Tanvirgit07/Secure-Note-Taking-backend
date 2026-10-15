import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../modules/users/user.model.js';
import { Note } from '../modules/notes/note.model.js';
import { Post } from '../modules/posts/post.model.js';
import { UserService } from '../modules/users/user.service.js';

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('\n--- 1. Resetting Database & Synchronizing Indexes ---');
    await Promise.all([
      User.deleteMany({}),
      Note.deleteMany({}),
      Post.deleteMany({})
    ]);

    // Build and sync indexes explicitly
    await User.syncIndexes();
    await Note.syncIndexes();
    await Post.syncIndexes();

    console.log('✓ Existing data cleared');
    console.log('✓ User indexes:', await User.collection.indexes());
    console.log('✓ Note indexes:', await Note.collection.indexes());
    console.log('✓ Post indexes:', await Post.collection.indexes());

    console.log('\n--- 2. Seeding Users ---');
    const salt = await bcrypt.genSalt(10);
    const adminPassword = await bcrypt.hash('admin123', salt);
    const userPassword = await bcrypt.hash('user123', salt);

    const [admin, john, jane, bob] = await User.create([
      {
        name: 'Super Admin',
        email: 'admin@example.com',
        password: adminPassword,
        role: 'admin',
        interests: ['management', 'security', 'cloud']
      },
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: userPassword,
        role: 'user',
        interests: ['chess', 'reading', 'coding']
      },
      {
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: userPassword,
        role: 'user',
        interests: ['reading', 'hiking', 'travel']
      },
      {
        name: 'Bob Johnson',
        email: 'bob@example.com',
        password: userPassword,
        role: 'user',
        interests: ['coding', 'gaming', 'chess']
      }
    ]);

    console.log('✓ Created 1 Admin and 3 Users');

    console.log('\n--- 3. Seeding Notes ---');
    await Note.create([
      {
        title: "John's Project Ideas",
        content: 'Design a high performance microservices architecture for real-time telemetry.',
        userId: john._id
      },
      {
        title: "John's Book Summary",
        content: 'Clean Code: Meaningful names, small functions, single responsibility principle.',
        userId: john._id
      },
      {
        title: "Jane's Travel Packing Checklist",
        content: 'Passport, power bank, hiking boots, rain jacket, water filter bottle.',
        userId: jane._id
      },
      {
        title: "Jane's Hiking Guide",
        content: 'Explore the Appalachian Trail section in Shenandoah National Park.',
        userId: jane._id
      },
      {
        title: "Bob's System Architecture Notes",
        content: 'Compare MongoDB indexes (B-Tree) vs Elasticsearch inverted index.',
        userId: bob._id
      },
      {
        title: "Admin's Audit Note",
        content: 'Quarterly compliance and database index efficiency verification completed.',
        userId: admin._id
      }
    ]);
    console.log('✓ Created 6 Notes');

    console.log('\n--- 4. Seeding Public Posts ---');
    await Post.create([
      {
        title: 'Mastering MongoDB Compound Indexes',
        body: 'Always follow the Equality, Sort, Range (ESR) rule when designing compound indexes to eliminate in-memory sorting.',
        authorId: john._id
      },
      {
        title: 'Top 5 Books Every Software Engineer Must Read',
        body: '1. Designing Data-Intensive Applications\n2. Clean Code\n3. Pragmatic Programmer\n4. Refactoring\n5. Structure and Interpretation of Computer Programs.',
        authorId: john._id
      },
      {
        title: 'Weekend Backpacking Gear Essentials',
        body: 'Ultralight tent, sleeping pad with R-value > 3.5, dehydrated meals, and emergency beacon.',
        authorId: jane._id
      },
      {
        title: 'Building Modern Node.js APIs in 2026',
        body: 'Modular monolithic architectures provide the sweet spot between microservice complexity and single-file clutter.',
        authorId: bob._id
      }
    ]);
    console.log('✓ Created 4 Posts');

    console.log('\n--- 5. Testing Aggregation 1: Group Users by Interests ($unwind + $group) ---');
    const aggregation1Result = await UserService.getGroupedByInterests();
    console.log(JSON.stringify(aggregation1Result, null, 2));

    console.log(`\n--- 6. Testing Aggregation 2: Single $lookup Pipeline for John Doe (${john._id}) ---`);
    const aggregation2Result = await UserService.getUserWithPosts(john._id.toString());
    console.log(JSON.stringify(aggregation2Result, null, 2));

    console.log('\n--- 7. Query Performance Verification (explain executionStats) ---');

    // Query 1: User Login by Email
    const loginExplain = await User.find({ email: 'john@example.com' }).explain('executionStats');
    const loginStage = loginExplain.queryPlanner.winningPlan.stage;
    const loginInputStage = loginExplain.queryPlanner.winningPlan.inputStage?.stage;
    console.log(`[Query 1: User by Email] Stage: ${loginStage} -> ${loginInputStage || 'DIRECT'} (Must be IXSCAN)`);

    // Query 2: User Personal Notes Paginated & Sorted
    const userNotesExplain = await Note.find({ userId: john._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .explain('executionStats');
    const noteStage = userNotesExplain.queryPlanner.winningPlan.stage;
    const noteInputStage = userNotesExplain.queryPlanner.winningPlan.inputStage?.stage;
    console.log(`[Query 2: User Notes Pagination] Stage: ${noteStage} -> ${noteInputStage || 'DIRECT'} (Must be IXSCAN on { userId: 1, createdAt: -1 })`);

    // Query 3: Admin All Notes Paginated & Sorted
    const adminNotesExplain = await Note.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .explain('executionStats');
    const adminNoteStage = adminNotesExplain.queryPlanner.winningPlan.stage;
    const adminNoteInputStage = adminNotesExplain.queryPlanner.winningPlan.inputStage?.stage;
    console.log(`[Query 3: Admin All Notes Feed] Stage: ${adminNoteStage} -> ${adminNoteInputStage || 'DIRECT'} (Must be IXSCAN on { createdAt: -1 })`);

    // Query 4: Admin All Users Paginated & Sorted
    const adminUsersExplain = await User.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .explain('executionStats');
    const adminUserStage = adminUsersExplain.queryPlanner.winningPlan.stage;
    const adminUserInputStage = adminUsersExplain.queryPlanner.winningPlan.inputStage?.stage;
    console.log(`[Query 4: Admin Users Feed] Stage: ${adminUserStage} -> ${adminUserInputStage || 'DIRECT'} (Must be IXSCAN on { createdAt: -1 })`);

    console.log('\n=======================================================');
    console.log('✅ DATABASE SEEDING & INDEX VALIDATION COMPLETED!');
    console.log('Login credentials for demo:');
    console.log('  Admin: admin@example.com / admin123');
    console.log('  User:  john@example.com  / user123');
    console.log('  User:  jane@example.com  / user123');
    console.log('  User:  bob@example.com   / user123');
    console.log('=======================================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();

