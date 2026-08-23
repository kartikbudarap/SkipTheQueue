# Frontend source architecture

The frontend is organized by responsibility rather than by file type.

```text
src/
├── app/       application composition, providers, and routes
├── features/  business capabilities owned by one domain
├── shared/    reusable UI, hooks, and infrastructure
├── main.jsx   browser entry point
└── index.css  Tailwind theme and global styles
```

## Reading order

1. `main.jsx` mounts React.
2. `app/App.jsx` creates the global providers and loading/notification UI.
3. `app/routes/AppRoutes.jsx` maps URLs to public and protected screens.
4. `features/auth/hooks/useAuthSession.js` owns the logged-in session.
5. `app/providers/DashboardProvider.jsx` owns shared menu, order, analytics, and realtime data.
6. `features/` contains the user, seller, admin, checkout, auth, and landing-page workflows.
7. `shared/` contains reusable layout, feedback, storage, and HTTP infrastructure.

## Boundaries

- `app` may compose any feature or shared module.
- `features/<name>` owns its screens, components, hooks, and services.
- A feature should import another feature only when it truly uses that workflow, such as the user dashboard opening checkout.
- `shared` must not import from `features`; it stays business-agnostic and reusable.
- Network transport belongs in a service or `shared/lib`, not in a presentational component.
- `shared/lib/apiClient.js` is the only module that calls `fetch`; it adds authentication, JSON handling, timeouts, and consistent errors.
- `shared/lib/authStorage.js` is the only module that knows the session storage keys.
- Cross-dashboard server state belongs in `DashboardProvider`; temporary form and modal state stays close to the feature using it.

## Component conventions

- Dashboard files are containers: they connect data, actions, and navigation.
- `*DashboardContent` components select the active feature view.
- Feature components own localized UI behavior.
- Hooks own reusable stateful behavior such as cart persistence, authentication, or profile saving.
- Shared components receive data through props and report user actions through callbacks.

When adding a feature, create `features/<feature-name>` first. Move code into `shared` only after it is genuinely used by more than one feature or is business-agnostic infrastructure.
