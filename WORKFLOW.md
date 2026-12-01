# CalBridge Event & Request Workflow Documentation

## 1. Overview
CalBridge is an operational event and request management platform (designed here for "Northwind Ops" under requester view "JD") centered around scheduling, resource allocation (Catering, AV setup), provider management (e.g., BrightAV), and conflict detection.

---

## 2. End-to-End Workflow Diagram (Mermaid)

```mermaid
flowchart TD
    subgraph Users ["Actors & Roles"]
        Req[Requester / JD]
        Prov[Service Provider / Vendor]
    end

    subgraph Actions ["Core Actions"]
        CreateEvent["[+ Create Event]"]
        PostReq["[Post request]"]
        ManageProv["[Providers]"]
    end

    subgraph CoreEngine ["CalBridge Engine"]
        Calendar["Calendar Grid View\n(Dec 14–20, 2026, CET)"]
        RequestQueue["My Requests Queue\n(REQ-2052, REQ-2054, etc.)"]
        ConflictEngine["Conflict Detection\n(!) Overlays / Alerts (3)"]
    end

    %% Flows
    Req -->|Initiates| CreateEvent
    Req -->|Submits Need| PostReq
    
    CreateEvent --> Calendar
    PostReq --> RequestQueue
    
    RequestQueue -->|Status Check| StatusBadge{Status?}
    StatusBadge -->|//// booked|[B] Booked
    StatusBadge -->|:::: pending hold|[O] Pending Hold
    StatusBadge -->|(!) conflict| ConflictEngine

    Prov -->|Availability / Busy| ConflictEngine
    ConflictEngine -->|Reflects on| Calendar
    
    style Calendar fill:#f0f4f8,stroke:#333,stroke-width:1px
    style ConflictEngine fill:#ffebee,stroke:#c62828,stroke-width:1px
    style RequestQueue fill:#e8f5e9,stroke:#2e7d32,stroke-width:1px
```

---

## 3. Workflow Breakdown

### A. Calendar & Scheduling (`[+ Event]`)
- **Timeframe & View:** Weekly/Monthly grid running Dec 14–20, 2026, localized in CET.
- **Events Grid:** Tracks multi-day items (e.g., *Kickoff day 1/2*, *TownHall 09–13*, *Vendor calls*).
- **Time Slot Resolution:** Granular 2-hour blocks from `07–09` up to `17–19`.

### B. Request Lifecycles (`[Post request]`)
- **Active Requests Panel:** 
  - **REQ-2052 `[O]`**: Catering · Dec 14 (Pending Hold)
  - **REQ-2054 `[O]`**: AV · Dec 18 (Pending Hold)
  - **REQ-2047 `[R]`**: Catering · Dec 9 
  - **REQ-2041 `[B]`**: AV · Dec 14–15 (Booked)
- **Status Legends:**
  - `////` Booked (`[B]`)
  - `::::` Pending Hold (`[O]`)
  - `(!)` Conflict flagged (e.g., Rehearsal Catering overlap `(!)`)

### C. Overlays & Provider Management
- **Provider Status Tracking:** Toggles for provider availability (e.g., *[x] BrightAV busy*, *[ ] Market avail.*) to instantly highlight booking collisions on the calendar grid.

---

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOKEN USAGE ESTIMATE — Task Workflow Documentation

- Input tokens: ~400
- Output tokens: ~450
- Total estimated tokens: ~850

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
