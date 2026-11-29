# ResolveIT – UML / System Diagrams

## 1. Use Case Diagram

```mermaid
graph LR
  U((User / Complainant))
  S((Staff / Authority))
  A((Administrator))

  subgraph ResolveIT Portal
    UC1[Register & Login]
    UC2[Submit Complaint]
    UC3[Track Complaint]
    UC4[View Status History]
    UC5[Add Remarks / Feedback]
    UC6[View Assigned Complaints]
    UC7[Update Complaint Status]
    UC8[Add Resolution Details]
    UC9[Reassign Complaint]
    UC10[Manage Users]
    UC11[Manage Departments]
    UC12[Assign Complaints]
    UC13[View Reports & Analytics]
    UC14[Export Data (CSV/XLSX)]
    UC15[Manage Announcements/FAQ]
    UC16[View Notifications]
  end

  U --> UC1
  U --> UC2
  U --> UC3
  U --> UC4
  U --> UC5
  U --> UC16

  S --> UC1
  S --> UC6
  S --> UC7
  S --> UC8
  S --> UC9
  S --> UC16

  A --> UC1
  A --> UC10
  A --> UC11
  A --> UC12
  A --> UC13
  A --> UC14
  A --> UC15
  A --> UC16
```

## 2. Data Flow Diagram – Level 0 (Context)

```mermaid
flowchart LR
  U[User / Complainant]
  S[Staff / Authority]
  Ad[Administrator]

  P((ResolveIT Complaint Management Portal))

  U -- "Complaint details, registration, feedback" --> P
  P -- "Status updates, notifications, complaint ID" --> U

  S -- "Status updates, remarks, reassignment" --> P
  P -- "Assigned complaints, notifications" --> S

  Ad -- "User/dept management, assignments, reports" --> P
  P -- "Analytics, audit logs, exports" --> Ad

  P -- "Email/SMS (optional)" --> Ext[(Email/SMS Service)]
```

## 3. Data Flow Diagram – Level 1

```mermaid
flowchart TD
  U[User]
  S[Staff]
  Ad[Admin]

  P1((1.0 Authentication))
  P2((2.0 Complaint Submission))
  P3((3.0 Routing & Assignment))
  P4((4.0 Complaint Management))
  P5((5.0 Notifications))
  P6((6.0 Reporting & Admin))

  D1[(D1: Users)]
  D2[(D2: Complaints)]
  D3[(D3: Departments)]
  D4[(D4: Status History)]
  D5[(D5: Notifications)]
  D6[(D6: Audit Logs)]

  U --> P1
  P1 <--> D1

  U --> P2
  P2 --> P3
  P3 <--> D2
  P3 <--> D3
  P2 --> D4

  S --> P4
  P4 <--> D2
  P4 --> D4

  P2 --> P5
  P4 --> P5
  P5 --> D5
  P5 --> U
  P5 --> S

  Ad --> P6
  P6 <--> D1
  P6 <--> D2
  P6 <--> D3
  P6 --> D6
  P6 --> Ad
```

## 4. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  USERS ||--o{ COMPLAINTS : submits
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ COMPLAINT_COMMENTS : writes
  USERS ||--o{ AUDIT_LOGS : performs
  USERS ||--o{ COMPLAINT_WATCHERS : watches
  USERS ||--o{ COMPLAINT_VOTES : votes
  USERS ||--o{ FEEDBACK : gives
  USERS }o--|| DEPARTMENTS : belongs_to

  DEPARTMENTS ||--o{ COMPLAINTS : handles
  DEPARTMENTS ||--o{ USERS : has

  COMPLAINTS ||--o{ COMPLAINT_STATUS_HISTORY : has
  COMPLAINTS ||--o{ COMPLAINT_COMMENTS : has
  COMPLAINTS ||--o{ ATTACHMENTS : has
  COMPLAINTS ||--o{ COMPLAINT_ASSIGNMENTS : has
  COMPLAINTS ||--o{ NOTIFICATIONS : triggers
  COMPLAINTS ||--o{ COMPLAINT_WATCHERS : watched_by
  COMPLAINTS ||--o{ COMPLAINT_VOTES : voted_by
  COMPLAINTS ||--o{ FEEDBACK : receives
  COMPLAINTS }o--|| DEPARTMENTS : assigned_to
  COMPLAINTS }o--|| USERS : created_by
  COMPLAINTS }o--o| USERS : assigned_officer

  COMPLAINT_COMMENTS ||--o{ COMMENT_REPLIES : has
  COMPLAINT_COMMENTS ||--o{ COMMENT_REACTIONS : has

  TAGS ||--o{ COMPLAINT_TAGS : applied
  COMPLAINTS ||--o{ COMPLAINT_TAGS : tagged

  USERS {
    int id PK
    string email
    string name
    string role
    int department_id FK
    string password_hash
  }
  DEPARTMENTS {
    int id PK
    string name
    string description
  }
  COMPLAINTS {
    int id PK
    string reference_number
    string title
    string description
    string category
    string priority
    string status
    string location
    int creator_id FK
    int department_id FK
    int assigned_officer_id FK
    string resolution_details
    datetime created_at
    datetime updated_at
    datetime due_date
    int escalated
  }
  COMPLAINT_STATUS_HISTORY {
    int id PK
    int complaint_id FK
    string old_status
    string new_status
    int changed_by FK
    string remarks
    datetime created_at
  }
  COMPLAINT_COMMENTS {
    int id PK
    int complaint_id FK
    int user_id FK
    string content
    boolean is_internal
    datetime created_at
  }
  ATTACHMENTS {
    int id PK
    int complaint_id FK
    string filename
    string original_name
    string mime_type
    int size
    string path
  }
  NOTIFICATIONS {
    int id PK
    int user_id FK
    string type
    string title
    string message
    string link
    boolean read
    datetime created_at
  }
  FEEDBACK {
    int id PK
    int complaint_id FK
    int user_id FK
    int rating
    string comments
    datetime created_at
  }
  AUDIT_LOGS {
    int id PK
    int user_id FK
    string action
    string entity_type
    int entity_id
    string details
    datetime created_at
  }
```

## 5. Use Case Descriptions (Summary)

| Actor | Use Cases |
|-------|-----------|
| User | Register, Login, Submit Complaint, Track Complaint, View Status History, Add Remarks, Submit Feedback, View Notifications, Watch Complaint, Upvote |
| Staff/Authority | Login, View Assigned Complaints, Update Status, Add Remarks/Resolution, Reassign, Escalate, Manage Department Stats |
| Administrator | Login, Manage Users, Manage Departments, Assign/Reassign Complaints, View Reports, Export Data, Manage Announcements/FAQ/Tags/Webhooks, Audit Logs, Backup/Purge, System Settings |

## 6. Component Diagram (Logical)

```mermaid
flowchart TB
  subgraph Client
    UI[React SPA]
    R3F[Three.js 3D Scene]
    GSAP[GSAP Animations]
  end
  subgraph Server
    API[Express REST API]
    AUTH[JWT Auth Middleware]
    RATE[Rate Limiter]
    LOG[Morgan Logger]
  end
  subgraph Data
    DB[(SQLite)]
    FILES[(File Storage)]
  end
  subgraph External
    MAIL[SMTP Email]
    SMS[Twilio SMS]
    WH[Webhooks]
  end

  UI --> API
  API --> AUTH
  AUTH --> RATE
  API --> DB
  API --> FILES
  API --> MAIL
  API --> SMS
  API --> WH
```
