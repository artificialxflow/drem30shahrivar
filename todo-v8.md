# TODO v8 — UAT 09 + بازآزمایی 04/01

ادامه [`todo-v7.md`](todo-v7.md)

**منابع:** [`updates/04/09/REPORT.md`](updates/04/09/REPORT.md) · [`updates/04/01/REPORT.md`](updates/04/01/REPORT.md) · [`updates/04/01/1.txt`](updates/04/01/1.txt)

**زمان:** ورود و نمایش **تهران** · API: ISO با `+03:30` ([`lib/datetime/iran.ts`](lib/datetime/iran.ts))

| فاز | عنوان | کد | prod 04/01 |
|-----|--------|-----|------------|
| v8-0..v8-6 | هسته UAT 09 | ✅ | جزئی |
| v8.1 | تقویم + دراپ‌داون‌ها | ✅ | retest planning |
| v8-7 | ذخیره آزمون Modal | ✅ | ⏳ پس از deploy |
| v8-8 | UAT-01 packs | ✅ | ⏳ پس از deploy |
| v8-9 | UAT-07 زمان یکپارچه | ✅ | ⏳ پس از deploy |
| v8-10 | نقش / محیط UAT | ✅ | ⏳ |
| v8-11 | E2E دانش‌آموز آزمون جدید | ✅ سند | ⏳ اپراتور |
| v8-12 | والد + فرزند | ✅ سند | ⏳ اپراتور |
| v8-13 | بستن گزارش | ✅ | |
| v8-14 | پیوست اپراتور | ⏳ deploy شما | |

---

## بازآزمایی prod (04/01) — ۶۶/۱۰۰

| UAT | prod 04/01 | پس از کد v8-7..9 |
|-----|------|------------------|
| UAT-01 packs | ❌ | ⏳ |
| UAT-02 exams hydration | ✅ | ✅ |
| UAT-04 settings AI | ✅ | ✅ |
| UAT-05 roster/نقش | ⚠️ | سند + هشدار UI |
| UAT-06 ذخیره آزمون | ❌ | ⏳ |
| UAT-07 زمان | ⚠️ | ⏳ |
| student KPI | ✅ | ✅ |
| guard | ✅ | ✅ |

---

## v8-0 .. v8.1 (تحویل‌شده)

- [x] v8-0..v8-5 (هسته)
- [x] v8.1 IranDateTimeField، planning selects، `advisorUserId` migration

---

## v8-7 — ذخیره آزمون (P0 · FE)

- [x] Modal تأیید به‌جای `window.confirm`
- [x] `savingExam` + غیرفعال دکمه
- [x] بنر خطا/موفقیت پس از POST
- [x] `trackAction` روی failed
- [x] پاک‌سازی فرم فقط بعد از ۲۰۱

---

## v8-8 — packs (P0 · FE)

- [x] `packsLoading` / `groupsLoading`
- [x] effect گروه فقط `majorTab`
- [x] empty فقط پس از پایان load

---

## v8-9 — زمان تهران (P0 · FE)

- [x] خلاصه با `formatIsoTehranLabel`
- [x] `isDatetimeLocalEndInPast` برای ISO تهران
- [x] بدون متن UTC در UI

---

## v8-10 — نقش UAT (P1 · OPS/FE)

- [x] [`updates/04/01/UAT-ENV.md`](updates/04/01/UAT-ENV.md) — ۲ admin، student تست
- [x] هشدار users وقتی فیلتر student و نقش admin

---

## v8-11 — E2E دانش‌آموز (P1 · OPS)

- [x] راهنما: start, PATCH, PDF, submit — [`updates/04/01/UAT-STUDENT-RETEST.md`](updates/04/01/UAT-STUDENT-RETEST.md)
- [ ] اسکرین در `updates/04/01/screenshots/` (پس از deploy + UAT-06 PASS)

---

## v8-12 — والد (P2 · OPS)

- [x] راهنما فرزند متصل — [`updates/04/01/UAT-PARENT-RETEST.md`](updates/04/01/UAT-PARENT-RETEST.md)
- [ ] نمودار 360/768/1280 (نیاز دادهٔ فرزند)

---

## v8-13 — بستن

- [x] به‌روز `updates/04/01/REPORT.md`
- [x] لینک از `updates/04/09/REPORT.md`

---

## v8-14 — پیوست اپراتور

- [ ] `git push` + deploy
- [ ] `npx prisma migrate deploy` (`advisorUserId`)
- [ ] smoke API
- [ ] چک‌لیست `updates/04/01/1.txt`
- [ ] retest planning

**پس از deploy:** UAT-06 با Network `POST /api/admin/exams` → 201؛ تب ریاضی packs؛ timezone Asia/Tehran برای UAT-07.

---

## Done v8

UAT-01,02,06,07 PASS · آزمون E2E · KPI هم‌خوان · بدون #418 پایدار

**بک‌لاگ:** حسابداری combobox کاربر، تاریخ کلاس آنلاین، نقش teacher جدا

**ادامه:** [`todo-v9.md`](todo-v9.md) — UAT دور سوم (04/02) و مانیتور زنده
