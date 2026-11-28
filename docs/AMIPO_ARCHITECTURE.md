# AMIPO Architecture and Foundation

## 1. Repository analysis

The existing repository is a Vite + React front-end application with a role-based enterprise dashboard shell already in place. It contains a functional dashboard foundation, reusable UI primitives, and a multi-role portal concept, but it is not yet a production-grade university ERP or LMS. The app still uses mocked authentication and UI-only demo state rather than a persistent database-backed backend.

The immediate objective for Phase 1 is to convert this codebase into a maintainable enterprise foundation for AMIPO: a real multi-tenant application shell, PostgreSQL-backed schema foundation, NestJS API services, JWT-based authentication, tenant-aware data access, and a dockerized local environment. This keeps the working front-end experience while establishing the real platform architecture required for subsequent ERP and LMS modules.

## 2. Monorepo structure

```text
amipo/
├── apps/
│   ├── web/                  # React 19 + Vite + TypeScript frontend
│   └── api/                  # NestJS + Prisma + PostgreSQL backend
├── docs/
│   ├── architecture/
│   ├── deployment/
│   └── security/
├── docker-compose.yml
├── .env.example
├── package.json
├── tsconfig.base.json
└── README.md
```

The current repository remains the foundation for the web application while the backend foundation is added under `apps/api`. The directory structure allows a single product codebase with separate frontend, API, and infrastructure concerns.

## 3. System architecture

AMIPO is designed as a multi-tenant university management platform with a shared application layer and tenant-aware data access patterns. The core design principles are:

- Shared application runtime with tenant-aware business logic.
- Per-tenant data routing via request middleware and tenant context.
- PostgreSQL as the primary transactional database.
- Redis for cache, queue, and distributed session support.
- MinIO for file storage and document repositories.
- NestJS modules for domain boundaries such as authentication, tenant, student, faculty, academic, finance, and LMS.
- Role-based access control (RBAC) and attribute-based access control (ABAC) through decorators, guards, and policy checks.

### Runtime boundaries

- Client: Role-based React frontend with secure session management.
- API gateway: NestJS application with validation, rate limiting, JWT, tenant middleware, and OpenAPI docs.
- Persistence: PostgreSQL with Prisma migrations and strong relational constraints.
- Cache/queue: Redis + BullMQ for asynchronous workflows and notifications.
- Storage: MinIO for course files, assignments, e-portfolio documents, and institutional assets.
- Deployment: Docker Compose for local and on-prem deployments; SaaS hosting via a cloud deployment pipeline.

## 4. Database entity inventory

The foundation schema includes the following entity groups.

### Identity and tenancy

- `Tenant`
- `TenantDomain`
- `TenantSubscription`
- `User`
- `UserSession`
- `Permission`
- `Role`
- `UserRole`

### Institution structure

- `Institution`
- `Campus`
- `Department`
- `Program`
- `AcademicYear`
- `Semester`

### People and staffing

- `Faculty`
- `Student`
- `Parent`
- `StaffMember`
- `EmployeeContract`

### Academic and LMS

- `Course`
- `CourseOffering`
- `Enrollment`
- `ClassSchedule`
- `AttendanceRecord`
- `Assessment`
- `Exam`
- `Result`
- `Assignment`
- `AssignmentSubmission`
- `LMSContent`
- `ContentProgress`
- `LibraryBook`
- `LibraryIssue`

### Finance and operations

- `FeeStructure`
- `FeePayment`
- `Invoice`
- `PayrollEntry`
- `TransportRoute`
- `HostelRoom`
- `HostelAllocation`

### System and compliance

- `Notification`
- `AuditLog`
- `Document`
- `IntegrationConfig`
- `SsoConfig`
- `BackupLog`
- `ModuleEntitlement`

## 5. Tenant isolation architecture

AMIPO uses a shared database approach with tenant context enforced in every request. A `tenantId` is resolved from the authenticated user, request headers, or explicit tenant domain mapping. All queries must restrict data access to the current tenant through Prisma query filters. This design supports:

- Shared database tenancy for cost efficiency.
- Schema-per-tenant optional future extension.
- Database-per-tenant future extension for enterprise tenants.
- Tenant-aware row-level security (RLS) patterns for PostgreSQL.

## 6. Authentication architecture

Authentication is built around JWT access tokens and refresh tokens. Each login event:

1. Validates the user.
2. Resolves the active tenant.
3. Generates an access token with tenant and role claims.
4. Issues a refresh token for rotation.
5. Stores a session record and audit log entry.

The API uses guards for:

- JWT authentication
- Role-based access control
- Tenant enforcement
- Rate limiting
- MFA-ready hooks for future integration

## 7. UI design system

The design system uses a navy-blue enterprise palette with white and silver surfaces.

- Primary: navy, indigo, blue
- Accent: cyan, slate, white
- Data surfaces: cards, tables, filters, badges, panels
- Responsive base: desktop, tablet, and mobile breakpoints
- Components: cards, tables, dashboards, forms, analytics widgets, notifications

The front-end remains modular and role-based; the dashboard layout and sidebar patterns already exist and can be extended to cover the broader university ERP modules.

## 8. Docker development environment

The local development environment includes:

- PostgreSQL 16
- Redis 7
- MinIO
- NestJS API container
- Nginx reverse proxy for local routing

This ensures all developers can run the app consistently, with the same local services expected in production architecture.

## 9. Phase 1 implementation status

This phase includes:

- repository analysis
- system architecture documentation
- database entity inventory
- Prisma schema foundation
- tenant isolation model
- authentication architecture and guard structure
- Docker-based local infrastructure
- initial working API and health validation

The product remains in a production-ready foundation stage; the broad ERP and LMS module implementation will follow in subsequent phases after this foundation is validated.
