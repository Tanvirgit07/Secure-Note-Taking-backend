# Secure Note-Taking Application - Backend

A production-grade, secure, and high-performance backend built with **Node.js, Express, MongoDB (Mongoose), and JWT**. Designed following a **Modular Monolithic Architecture** with strictly justified database indexing and optimized MongoDB aggregation pipelines.

---

## 🏛️ Architecture: Modular Monolith

### Why Modular Monolith?
Instead of an unmaintainable single `controllers/` and `models/` directory where everything is tightly coupled, the codebase is separated into **Domain Modules** (`auth`, `users`, `notes`, `posts`, `admin`):
- **Domain Encapsulation**: Each module manages its own routes, controller, service layer, and validation.
- **Microservices-Ready**: Any module (e.g. `notes` or `auth`) can be extracted into an independent microservice in the future with zero code rewrites.
- **Zero Bloat & Peak Performance**: Native Node.js ES Modules (`import/export`), no transpile overhead, and strict input validation via Zod.

```
backend/
├── src/
│   ├── app.js                          # Express application configuration & module routing
│   ├── server.js                       # Server entrypoint & graceful shutdown
│   ├── config/
│   │   ├── env.js                      # Centralized typed environment variables
│   │   └── db.js                       # Mongoose connection with event listeners
│   ├── common/                         # Shared kernel
│   │   ├── constants/roles.js          # Role definitions ('user', 'admin')
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js      # JWT verification & claims extraction
│   │   │   ├── role.middleware.js      # RBAC middleware (requireRoles)
│   │   │   ├── validate.middleware.js  # Zod schema validation
│   │   │   └── error.middleware.js     # Centralized error handler (duplicate key, CastError, etc.)
│   │   └── utils/
│   │       ├── api-error.js            # Standard HTTP error classes
│   │       └── api-response.js         # Unified API response & pagination structure
│   ├── modules/
│   │   ├── auth/                       # Registration, Login, Profile
│   │   ├── users/                      # User entity & Aggregations 1 & 2
│   │   ├── notes/                      # Personal notes CRUD & Admin all-notes feed
│   │   ├── posts/                      # Public articles & author relationships
│   │   └── admin/                      # User management & administration
│   └── seed/
│       └── seed.js                     # Seed script + Index verification + executionStats
├── .env.example
├── package.json
└── postman_collection.json
```

---

## 🎯 Strictly Justified Database Indexing Strategy

> **Constraint Met**: *"DO NOT MAKE ANY UNNECESSARY INDEXES"*  
> Every index directly maps to a high-frequency query or aggregation pipeline. Unnecessary indexes hurt write throughput (`INSERT`/`UPDATE`) and waste RAM.

### 1. `User` Collection Indexes
| Index Specification | Type | Justification / Target Query |
| :--- | :--- | :--- |
| `{ email: 1 }` (unique: true) | Single (Unique) | **Authentication & Lookup**: Speeds up `User.findOne({ email })` during login from $O(N)$ (COLLSCAN) to $O(\log N)$ (IXSCAN) while guaranteeing database-level uniqueness. |
| `{ interests: 1 }` | Multikey | **Aggregation 1 Optimization**: Indexes individual strings in the `interests` array to optimize `$unwind` and grouping queries. |
| `{ createdAt: -1 }` | Single (Descending) | **Admin User Management**: Admin paginated user list sorted chronologically backwards (`User.find().sort({ createdAt: -1 })`), avoiding in-memory sort buffer. |

### 2. `Note` Collection Indexes
| Index Specification | Type | Justification / Target Query |
| :--- | :--- | :--- |
| `{ userId: 1, createdAt: -1 }` | **Compound (ESR Rule)** | **User Personal Notes Feed**: Regular users view their own notes paginated and sorted: `Note.find({ userId }).sort({ createdAt: -1 }).skip(s).limit(l)`. Follows the **Equality $\to$ Sort $\to$ Range** indexing principle. |
| `{ createdAt: -1 }` | Single (Descending) | **Admin All-Notes Feed**: Admin browsing all notes across all users without a `userId` filter: `Note.find().sort({ createdAt: -1 })`. |

### 3. `Post` Collection Indexes
| Index Specification | Type | Justification / Target Query |
| :--- | :--- | :--- |
| `{ authorId: 1, createdAt: -1 }` | Compound | **Aggregation 2 ($lookup) & User Post Listing**: Optimizes the foreign field match in `$lookup: { from: 'posts', localField: '_id', foreignField: 'authorId' }` and sorts user posts. |

---

## ⚡ MongoDB Aggregation Pipelines

### Aggregation 1: Group Users by Interests (`GET /api/users/grouped-by-interests`)
Groups all users by individual interest tags using a single pipeline:
```javascript
[
  // 1. Exclude documents with empty interests
  { $match: { interests: { $exists: true, $ne: [] } } },

  // 2. Unwind the interests array (supported by { interests: 1 } multikey index)
  { $unwind: "$interests" },

  // 3. Group by interest name and push user details
  {
    $group: {
      _id: "$interests",
      count: { $sum: 1 },
      users: {
        $push: {
          id: "$_id",
          name: "$name",
          email: "$email",
          role: "$role"
        }
      }
    }
  },

  // 4. Sort alphabetically by interest name
  { $sort: { _id: 1 } },

  // 5. Clean output shape
  {
    $project: {
      _id: 0,
      interest: "$_id",
      count: 1,
      users: 1
    }
  }
]
```

### Aggregation 2: Fetch User with Their Posts (`GET /api/users/:userId/posts`)
Performs a relational join using a single `$lookup` aggregation pipeline:
```javascript
[
  // 1. Match the target user by _id
  { $match: { _id: new mongoose.Types.ObjectId(userId) } },

  // 2. Perform single lookup joining the 'posts' collection
  // (Accelerated by compound index { authorId: 1, createdAt: -1 } on posts)
  {
    $lookup: {
      from: "posts",
      localField: "_id",
      foreignField: "authorId",
      pipeline: [
        { $sort: { createdAt: -1 } }
      ],
      as: "posts"
    }
  },

  // 3. Exclude sensitive fields
  {
    $project: {
      password: 0
    }
  }
]
```

---

## 🔒 Security & RBAC (Role-Based Access Control)

1. **Password Hashing**: Passwords are salted and hashed using `bcryptjs` (cost factor 10) before storage. `select: false` ensures password hash is never accidentally sent over the wire.
2. **JWT Authentication (`authMiddleware`)**:
   - Inspects `Authorization: Bearer <token>`
   - Validates cryptographic signature
   - Injects sanitized payload `{ id, email, role }` into `req.user`.
3. **Role Enforcement (`requireRoles`)**:
   - High-order middleware checking permitted roles:
     ```javascript
     router.use(authMiddleware);
     router.use(requireRoles('admin'));
     ```
   - Regular users attempting to access admin endpoints receive a strict `403 Forbidden` response.
4. **Ownership Enforcement**:
   - Users can only edit and delete their own notes. Admin has global override privileges.

---

## 🚀 Setup & Execution

### 1. Prerequisites
- Node.js >= v18
- MongoDB instance running locally (or MongoDB Atlas connection string)

### 2. Environment Setup
```bash
cp .env.example .env
```
Ensure `MONGODB_URI` points to your MongoDB instance (e.g. `mongodb://127.0.0.1:27017/secure_notes_db` or Atlas URI).

### 3. Database Seeding & Index Verification
Run the automated seed script to populate sample users, notes, posts, and print index verification:
```bash
npm run seed
```
**Default Credentials Created by Seed:**
- **Admin**: `admin@example.com` / `admin123`
- **User 1**: `john@example.com` / `user123`
- **User 2**: `jane@example.com` / `user123`
- **User 3**: `bob@example.com` / `user123`

### 4. Start Development Server
```bash
npm run dev
```
Server starts on `http://localhost:5000`.

---

## 📡 API Reference Summary

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Create new user account with interests
- `POST /api/auth/login` - Authenticate and receive JWT
- `GET /api/auth/me` - Get profile of authenticated user

### Notes (`/api/notes`) [Authenticated]
- `GET /api/notes?page=1&limit=10` - Paginated user notes (or all system notes if admin passes `?all=true`)
- `POST /api/notes` - Create personal note
- `GET /api/notes/:id` - Read note details (owner or admin)
- `PUT /api/notes/:id` - Update note content (owner only)
- `DELETE /api/notes/:id` - Delete note (owner or admin)

### Aggregations (`/api/users`)
- `GET /api/users/grouped-by-interests` - **Aggregation 1**: Group users by interests
- `GET /api/users/:userId/posts` - **Aggregation 2**: Single `$lookup` pipeline user with posts
- `GET /api/users` - Public active user list

### Admin Management (`/api/admin`) [Admin Only]
- `GET /api/admin/users?page=1&limit=10` - Paginated user table
- `POST /api/admin/users` - Admin creates user with specified role
- `PUT /api/admin/users/:id` - Admin updates user role or details
- `DELETE /api/admin/users/:id` - Admin removes user with cascade cleanup

### Public Posts (`/api/posts`)
- `GET /api/posts?page=1&limit=10` - Public blog/post feed
- `POST /api/posts` - Authenticated user creates a post
- `GET /api/posts/:id` - View single post

