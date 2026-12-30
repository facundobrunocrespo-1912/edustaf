# Project rules
- Keep student records separate from staff records in `public.students`, scoped by `owner_id` and RLS, because schools must not share personal data.
- Use the generated Cloud client and user-scoped TanStack Query keys for student reads and mutations; invalidate after successful writes so errors never appear as successful saves.
- Keep student form validation in `src/lib/students.ts` so the UI and tests share one contract.
- Keep teacher schedule interval matching and time validation in `src/lib/teacher-schedule.ts`; resolve internal modules by both course and code to respect course-specific times.
- Store external schedule blocks in each existing `carga_externa` JSON item; retain legacy notes and weekly hours to avoid changing or losing existing workload records.
- Reuse `TeacherScheduleGrid` in teacher editing and viewing so both display the same internal and external schedule.
