---
name: frontend
description: 'InnovatEPAM Portal frontend knowledge. Use for: writing React 18 components, TypeScript interfaces, TanStack Query hooks, React Hook Form + Zod schemas, Tailwind CSS styling, shadcn/ui components, Zustand auth store, axios API layer, Vite config, Vitest tests. Covers routing table, query cache keys, draft management patterns (DraftEdit, AlertDialog delete), FileDropZone props, shared exports from IdeaForm. DO NOT USE FOR: FastAPI/Python backend work (use backend skill instead).'
argument-hint: 'Describe the frontend task (e.g. "add new page", "write vitest test", "add API method")'
---

# Frontend Skill — InnovatEPAM Portal

## When to Use
- Adding a new page, component, or route
- Writing or updating an API function in `src/api/`
- Adding a TanStack Query hook or mutation
- Building a React Hook Form + Zod validated form
- Writing Vitest + Testing Library tests
- Styling with Tailwind CSS or adding shadcn/ui components
- Updating the Zustand auth store

---

## Procedure: Add a New Page

1. **Create** the component file in `src/pages/<role>/<PageName>.tsx`.
2. **Add a route** in `src/App.tsx` inside a `<ProtectedRoute allowedRoles={[...]}>` wrapper.
3. **Fetch data** with `useQuery({ queryKey: ['key', ...params], queryFn: () => api.method() })`.
4. **Mutate data** with `useMutation({ mutationFn: ..., onSuccess: () => queryClient.invalidateQueries(...) })`.
5. **Style** with Tailwind CSS utility classes — follow the patterns in existing pages (rounded-xl, border-gray-200, text-sm, etc.).
6. **Write tests** in `src/test/<Feature>.test.tsx` — mock API modules with `vi.mock('../api/...')`.

---

## Procedure: Add an API Method

1. Open the relevant file: `src/api/ideas.ts` (ideas/drafts) or `src/api/files.ts` (attachments).
2. **Add the TypeScript interface** for the payload or response shape near the top of the file.
3. **Add the function** to the exported `ideasApi` or `filesApi` object.
4. For multipart form data (file uploads), build a `FormData` object — never use `application/json` for idea mutations.
5. Return `axios.<method>(...).then(r => r.data)` — never return the raw Axios response.
6. Update the TanStack Query cache: call `queryClient.invalidateQueries({ queryKey: ['key'] })` in the relevant `useMutation` `onSuccess`.

---

## Procedure: Write a Vitest Test

1. Create or open `src/test/<Feature>.test.tsx`.
2. Mock API modules at the top: `vi.mock('../api/ideas', () => ({ ideasApi: { method: vi.fn() } }))`.
3. Wrap the component in `<QueryClientProvider>` + `<MemoryRouter>` for routing-aware components.
4. Use `waitFor(() => screen.getBy...)` for async data — all API calls are async.
5. Use `userEvent` (from `@testing-library/user-event`) for interactions, not `fireEvent`.
6. Always call `vi.clearAllMocks()` in `beforeEach`.
7. Run: `npx vitest run` — or `npm run test:coverage` for coverage report.

---

## Procedure: Add a Form with Validation

1. Define a Zod schema — use `.optional()` or `.default('')` for non-required fields.
2. Use `useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: {...} })`.
3. For draft saves: description and expected_impact are **optional**. For submit: validate them client-side before calling the API.
4. Reset dynamic fields when a parent field changes: `resetField('extra_fields', { defaultValue: {} })` inside a `useEffect` watching the parent.
5. Show errors with `{errors.field && <p className="text-xs text-red-600">{errors.field.message}</p>}`.

---

## Rules & Constraints

- All routes under a role (submitter/admin) must be wrapped in `<ProtectedRoute allowedRoles={[...]}>`
- Draft ideas have `status === "draft"` — **always filter** them out of submitted idea lists on the frontend.
- The Drafts section must appear **above** the Submitted section in `Dashboard.tsx`.
- Deletions must use `AlertDialog` for confirmation before calling the API.
- `FileDropZone` props: `files: File[]`, `onChange: (files: File[]) => void`, `maxFiles?: number` (default 5).
- Shared exports from `IdeaForm.tsx`: `CATEGORIES`, `EXTRA_FIELD_CONFIGS`, `ExtraFieldConfig` — import from there, do not duplicate.
- Invalidate `['my-ideas']` after any draft create / delete / patch.

---

## Commands

```powershell
npm run dev           # dev server (proxies /api → localhost:8000)
npm run build         # type-check + production build
npx vitest run        # run all tests
npm run test:coverage # run tests with coverage (gate ≥70%)
npm run lint          # ESLint
```
