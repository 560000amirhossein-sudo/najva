# نجوا

پیام‌رسان فارسی با گفتگوی خصوصی، گروه و کانال، ارسال فایل، تماس صوتی و تصویری.

## اجرای محلی

نیازمندی: Node.js نسخه ۱۸ یا بالاتر.

```bash
npm ci
npm start
```

سپس آدرس `http://localhost:3000` را باز کن.

## اتصال احراز هویت به Supabase

سرور از Supabase Auth استفاده می‌کند. این متغیرها را در محیط اجرا تنظیم کن:

- `SUPABASE_URL`: آدرس پروژه Supabase
- `SUPABASE_PUBLISHABLE_KEY`: کلید Publishable پروژه (یا `SUPABASE_ANON_KEY` برای سازگاری)

ثبت‌نام با ایمیل، کلمه عبور و نام کاربری انجام می‌شود. ورود تا وقتی ایمیل تأیید نشده باشد پذیرفته نمی‌شود. پس از ثبت‌نام، کد ۶ رقمی ایمیل در صفحه وارد می‌شود.

### تنظیمات ضروری ایمیل

در Supabase:
1. بخش Authentication → Sign In / Providers → Email را باز کن و تأیید ایمیل را روشن نگه دار.
2. در Authentication → Email Templates → Confirm signup، قالب را طوری تنظیم کن که کد OTP را با متغیر `{{ .Token }}` نمایش دهد؛ از `{{ .ConfirmationURL }}` استفاده نکن، چون رابط نجوا کد ۶ رقمی می‌گیرد.
3. برای ارسال به ایمیل همه کاربران، SMTP اختصاصی را در Authentication → SMTP Settings تنظیم کن. سرویس ایمیل پیش‌فرض Supabase فقط به اعضای تیم اجازه ارسال می‌دهد و محدودیت ارسال بسیار کمی دارد.

## تنظیمات اختیاری سرور

| متغیر | کاربرد | پیش‌فرض |
|---|---|---|
| `PORT` | پورت HTTP | 3000 |
| `DATA_DIR` | پوشه داده‌ها و فایل‌ها | `./data` |
| `MAX_FILE_MB` | حداکثر حجم هر فایل | 20 |
| `QUOTA_MB` | سهم فایل هر کاربر | 300 |
| `MAX_CALL` | حداکثر نفرات تماس | 8 |
| `ICE_SERVERS` | تنظیم STUN/TURN | STUN عمومی |

## نکته مهم درباره میزبانی رایگان

در حال حاضر پیام‌ها، گفتگوها و فایل‌های ارسالی در فایل‌های محلی سرور ذخیره می‌شوند. میزبانی رایگان Render دیسک دائمی ندارد؛ بنابراین برای استفاده واقعی، ذخیره‌سازی باید به دیتابیس و فضای ذخیره‌سازی پایدار منتقل شود یا از دیسک دائمی استفاده شود. تا آن زمان از این نسخه برای اطلاعات مهم استفاده نکن.

## محدودیت‌های فعلی

- پیام‌ها رمزنگاری سرتاسری ندارند.
- اعلان و زنگ تماس وقتی برنامه بسته است تضمین نمی‌شود.
- تماس گروهی از نوع اتصال مستقیم بین دستگاه‌هاست و برای جمع‌های بزرگ به سرور رسانه نیاز دارد.


## Authentication update (username-only)
New accounts use a username and password. Email is optional profile contact information and is not used for sign-in or verification. The server maps usernames to internal Supabase Auth email aliases at `@accounts.najva.invalid`. **Before deploying this change, disable email confirmations in Supabase Authentication settings** so signup returns a session immediately. Accounts without a real email cannot use email-based password recovery. Existing accounts created with the former email-based flow may need to continue signing in with their original email until migrated.
