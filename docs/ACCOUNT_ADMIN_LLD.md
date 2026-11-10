# Account & Admin Console — Low-Level Design

Frontend integration of the account, admin and super-admin APIs
(backend reference: `ResumePilotMaker-backend/docs/API.md`).

---

## 1. Goals

| Goal | How it is met |
| --- | --- |
| Works on **web and desktop** | One platform adapter. Desktop calls go through named IPC channels; the JWT never reaches the renderer. |
| **Role-correct UI** | One permission policy (`utils/roles.js`) used by route guards, navigation and buttons. The API remains the authority. |
| **Maintainable** | Strict layering, feature folders, shared hooks and UI kit. A new admin screen = 1 nav entry + 1 route + 1 page. |
| **Usable & accessible** | Inline validation, dirty-state tracking, optimistic feedback via toasts, keyboard-complete modals, responsive down to 375 px. |
| **Lean bundle** | Account/admin screens are lazy-loaded chunks (2–14 kB each). |

---

## 2. Layered architecture

```mermaid
flowchart TB
  subgraph UI["Feature pages (src/features/*)"]
    A1[AccountPage<br/>Profile · Security · Email]
    A2[Forgot / Reset / ConfirmEmail]
    B1[AdminLayout + Overview]
    B2[Templates · Domains · Jobs · Users]
  end
  subgraph KIT["Shared UI kit (components/common)"]
    K1[form.jsx] --- K2[Modal.jsx] --- K3[feedback.jsx] --- K4[ui.jsx]
  end
  subgraph STATE["State hooks (src/hooks)"]
    H1[useApiQuery] --- H2[useApiAction] --- H3[useDebouncedValue]
  end
  subgraph POLICY["Policy (src/utils)"]
    P1[roles.js: can · PERMISSIONS] --- P2[apiError.js]
  end
  subgraph PLATFORM["Platform adapter (services/platform.js)"]
    PA[accountApi · adminApi = routeApi(web, bridgeGroup)]
  end
  subgraph WEB["Web transport (services/api.js)"]
    W[axios + Bearer interceptor]
  end
  subgraph DESK["Desktop (electron/)"]
    PRE[preload.cjs: named methods] --> MAIN[main.js: ACCOUNT_ADMIN_CHANNELS] --> SVC[accountAdminService.js<br/>validation + token store]
  end
  UI --> KIT
  UI --> STATE
  UI --> POLICY
  STATE --> PLATFORM
  PLATFORM -->|browser| WEB
  PLATFORM -->|Electron| DESK
  WEB --> API[(Express API)]
  SVC --> API
```

Dependency rule: each layer only imports from layers below it. Pages never call
axios or `window.resumePilotDesktop` directly.

---

## 3. Module map

```text
src/
├── utils/
│   ├── roles.js          ROLES, PERMISSIONS, POLICY, can(), labels/tones, initials()
│   └── apiError.js       getErrorMessage / getErrorStatus / getFieldErrors
├── hooks/
│   ├── useApiQuery.js    load + reload + stale-response guard (derived loading)
│   ├── useApiAction.js   mutations: pending, toasts, field errors, no double submit
│   └── useDebouncedValue.js
├── services/
│   ├── api.js            + accountApi, adminApi (web)
│   └── platform.js       + routeApi(), accountApi, adminApi, applyReissuedToken()
├── components/
│   ├── common/form.jsx       FormField, TextInput, TextArea, Select, Toggle, PasswordInput, ChipInput
│   ├── common/Modal.jsx      Modal (portal, focus trap, Esc, scroll lock), ConfirmDialog (type-to-confirm)
│   ├── common/feedback.jsx   Badge, Spinner, SkeletonRows, EmptyState, PageHeader, StatCard, AccessDenied
│   ├── routing/RequireAuth.jsx   auth + permission route guard
│   └── UserMenu.jsx          navbar account dropdown
└── features/
    ├── account/  AccountPage, ProfileForm, SecurityForm, EmailForm,
    │             ForgotPasswordPage, ResetPasswordPage, ConfirmEmailPage, AuthCard, SectionTitle
    └── admin/    AdminLayout, adminNav, AdminOverview,
                  TemplatesAdmin + TemplateFormModal,
                  DomainsAdmin + DomainSkillRow + SkillRowsEditor + skillRows,
                  JobsAdmin + JobFormModal, UsersAdmin, adminFormat
electron/
├── accountAdminService.js   named, validated methods + ACCOUNT_ADMIN_CHANNELS table
└── accountAdmin.test.js     10 tests (channel sync, token isolation, validation)
```

---

## 4. Routes

| Path | Guard | Component |
| --- | --- | --- |
| `/forgot-password` | public | ForgotPasswordPage |
| `/reset-password?token=` | public | ResetPasswordPage (link target of the reset mail) |
| `/confirm-email?token=` | public | ConfirmEmailPage (link target of the email-change mail) |
| `/profile?tab=profile\|security\|email` | signed in | AccountPage |
| `/admin` | `ADMIN_CONSOLE` | AdminLayout → AdminOverview |
| `/admin/templates?new=1` | `ADMIN_CONSOLE` | TemplatesAdmin |
| `/admin/domains?domain=&new=1` | `ADMIN_CONSOLE` | DomainsAdmin |
| `/admin/jobs?new=1` | `ADMIN_CONSOLE` | JobsAdmin |
| `/admin/users` | `MANAGE_USERS` | UsersAdmin |

UI state that should survive reloads or be linkable (active tab, selected domain,
"create" modal) lives in the **URL**, not component state.

`RequireAuth` waits for the session bootstrap. Signed-out users go to `/login`
(with `state.from`, so they return to the page after login), and signed-in
users without the permission see **Access denied**.

---

## 5. Permission policy

```js
POLICY = {
  "admin.console":    [admin, super_admin],
  "templates.manage": [admin, super_admin],
  "domains.manage":   [admin, super_admin],
  "jobs.manage":      [admin, super_admin],
  "users.manage":     [super_admin],
}
can(user, permission) // the only role check used by the UI
```

Locked in the UI exactly as on the API: the super-admin row and your own row in
Users (no role change, no delete), and `super_admin` is not offered as an
assignable role.

---

## 6. Key flows

### 6.1 Password change (token rotation)

```mermaid
sequenceDiagram
  participant UI as SecurityForm
  participant P as platform.accountApi
  participant API as Express
  UI->>UI: validate (current, min 6, differs, confirm)
  UI->>P: changePassword({current_password,new_password})
  alt Web
    P->>API: PUT /api/users/me/password
    API-->>P: { token }  (all older tokens revoked)
    P-->>UI: { data.token }
    UI->>UI: applyReissuedToken(token) → localStorage
  else Desktop
    P->>Main: IPC account:change-password
    Main->>API: PUT … (Bearer from encrypted store)
    API-->>Main: { token }
    Main->>Main: store.save(token); strip token
    Main-->>UI: { success, message }
  end
```

### 6.2 Email change

`EmailForm` → `POST /users/me/email` (202, pending) → the mail link opens
`/confirm-email?token=` → `ConfirmEmailPage` confirms **once** (a ref guard
covers StrictMode) → refreshes the session user. In development without SMTP
the API's `dev_token` enables a "Confirm email now" shortcut.

### 6.3 Password reset

`/forgot-password` (always the same success message) → mail link
`/reset-password?token=` → on success the local session is cleared with
`clearSession()`, because the API revoked it, and the user is sent to `/login`.

---

## 7. State management

| Concern | Mechanism |
| --- | --- |
| Session user | `ResumeContext` (`user`, `setUser`, `getCurrentUser`, `clearSession`) |
| Server lists/details | `useApiQuery(fetcher, select)`: memoised fetcher identity = query key; `reload()`; stale responses ignored; previous data kept while refetching |
| Mutations | `useApiAction(action, { success, onSuccess })`: returns `{ ok, data }`, never throws, maps 400 `errors[]` to `fieldErrors` |
| Form drafts | local state per form/row; only **changed** fields are sent (partial PUTs) |
| Search | users: server-side + 300 ms debounce + pagination; templates/jobs: client-side over the loaded list; domains: server-side filter for jobs |

`ResumeContext.logout()` now **always** clears the local session (it used to
leave a dead token behind when the server call failed).

---

## 8. Desktop security model

- Preload exposes `account.*` and `admin.*` as **named methods**. There is no generic channel.
- `ACCOUNT_ADMIN_CHANNELS` is the single table that main registers. A unit test
  asserts that preload, the table and the service stay in sync.
- Every argument is validated in main before it becomes a URL or body: UUID/slug
  ids, token format, domain names, allow-listed query keys, a 100 KB body cap, and
  `role ∈ {user, admin}`.
- Password change: main saves the new JWT to the encrypted store and strips it
  from the response.

---

## 9. UX & accessibility checklist

- Labels bound to every control, `aria-invalid` + `aria-describedby` on errors.
- Modals: `role="dialog"`, `aria-modal`, labelled title, focus trap, Esc to close,
  focus restored to the opener, body scroll locked.
- Destructive actions: `ConfirmDialog` with type-the-email confirmation.
- Toggle = `role="switch"` with `aria-checked`. Menus = `aria-haspopup`/`aria-expanded`.
- Feedback: skeleton rows while loading, empty states with a call to action,
  toasts for results, unsaved-changes hint, password strength meter.
- Responsive: no horizontal overflow at 375 px. On phones, tables drop secondary
  columns and editable skill rows stack their controls.

---

## 10. Extending

**New admin screen:** add an entry to `features/admin/adminNav.js` (with a
`permission`), a child route under `/admin` in `App.jsx`, and the page. If it
needs a new endpoint: add it to `adminApi` in `services/api.js`, the matching
method in `electron/accountAdminService.js`, its channel in
`ACCOUNT_ADMIN_CHANNELS` and the preload wrapper. The sync test fails if one is
missing.

**New permission:** add it to `PERMISSIONS` + `POLICY` in `utils/roles.js`.

---

## 11. Verification

| Check | Result |
| --- | --- |
| `npm run lint` | clean |
| `npm run build` | OK. Admin/account code split into lazy chunks. |
| `npm run test:desktop` | 61/63. 10/10 new tests pass; the 2 failures are pre-existing Windows-path assertions in `pdf.test.js`. |
| Browser smoke (real API + MySQL) | All account, admin and super-admin flows, RBAC, mobile layout and console checks passed. See the session report. |
